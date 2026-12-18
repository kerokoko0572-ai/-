import { nextTick, onBeforeUnmount, onMounted, reactive, ref, type Ref } from 'vue'
import { gsap } from 'gsap'

interface WordGeometry {
  left: number
  right: number
  text: string
  personal: boolean
}

export interface InkLine {
  x: number
  y: number
  width: number
  height: number
  baseline: number
  direction: 'rtl' | 'ltr'
  progress: number
  glow: number
  words: WordGeometry[]
}

interface WritingOptions {
  content: Ref<HTMLElement | null>
  reducedMotion: () => boolean
  onComplete: () => void
  onWriting?: (point: { x: number; y: number; personal: boolean }) => void
}

/** Measures fully shaped text. Ranges inspect words; they never alter the DOM. */
function measureLines(content: HTMLElement): InkLine[] {
  const origin = content.getBoundingClientRect()
  const result: InkLine[] = []
  content.querySelectorAll<HTMLElement>('[data-ink-block]').forEach((block) => {
    const blockLines: InkLine[] = []
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    let node: Node | null
    while ((node = walker.nextNode())) {
      const value = node.textContent || ''
      const words = value.matchAll(/\S+/gu)
      for (const word of words) {
        const range = document.createRange()
        range.setStart(node, word.index!)
        range.setEnd(node, word.index! + word[0].length)
        const personal = !!node.parentElement?.closest('[data-visitor-name]')
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.width < 0.2 || rect.height < 0.2) continue
          const y = rect.top - origin.top
          const middle = y + rect.height / 2
          let line = blockLines.find((candidate) => Math.abs(candidate.y + candidate.height / 2 - middle) < 8)
          if (!line) {
            line = {
              x: rect.left - origin.left,
              y,
              width: rect.width,
              height: rect.height,
              baseline: y + rect.height * 0.77,
              direction: block.dataset.inkDirection === 'ltr' ? 'ltr' : 'rtl',
              progress: 0,
              glow: 1,
              words: [],
            }
            blockLines.push(line)
          }
          const left = rect.left - origin.left
          const right = rect.right - origin.left
          const end = Math.max(line.x + line.width, right)
          line.x = Math.min(line.x, left)
          line.width = end - line.x
          const bottom = Math.max(line.y + line.height, y + rect.height)
          line.y = Math.min(line.y, y)
          line.height = bottom - line.y
          line.baseline = line.y + line.height * 0.77
          line.words.push({ left, right, text: word[0], personal })
        }
      }
    }
    blockLines.sort((a, b) => a.y - b.y)
    blockLines.forEach((line) => {
      line.words.sort((a, b) => line.direction === 'rtl' ? b.right - a.right : a.left - b.left)
      // Cover Arabic ascenders and diacritics without touching an adjacent line.
      line.y -= 3
      line.height += 6
    })
    result.push(...blockLines)
  })
  return result
}

export function useWritingAnimation(options: WritingOptions) {
  const lines = ref<InkLine[]>([])
  const completed = ref(false)
  const ready = ref(false)
  const wand = reactive({ x: 0, y: 0, rotation: -8, opacity: 0, personal: false })
  const underline = ref(0)
  let timeline: gsap.core.Timeline | undefined
  let observer: ResizeObserver | undefined
  let resizeTimer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let skipPending = false
  let notified = false
  let lastParticle = 0
  let lastWidth = 0

  function notifyComplete() {
    completed.value = true
    wand.opacity = 0
    underline.value = 1
    lines.value.forEach((line) => { line.progress = 1; line.glow = 0 })
    if (!notified && !disposed) {
      notified = true
      options.onComplete()
    }
  }

  function updateTip(line: InkLine, personal: boolean) {
    wand.x = line.direction === 'rtl'
      ? line.x + line.width * (1 - line.progress)
      : line.x + line.width * line.progress
    wand.y = line.baseline
    wand.personal = personal
    wand.rotation = Math.sin(line.progress * Math.PI * 4) * 3 - 6
    const now = performance.now()
    if (options.onWriting && now - lastParticle > 45 && options.content.value) {
      lastParticle = now
      const bounds = options.content.value.getBoundingClientRect()
      options.onWriting({ x: bounds.left + wand.x, y: bounds.top + wand.y, personal })
    }
  }

  function constructTimeline(resumeProgress = 0) {
    const content = options.content.value
    if (!content || disposed) return
    timeline?.kill()
    lines.value = measureLines(content)
    ready.value = true
    if (completed.value || skipPending || options.reducedMotion()) {
      notifyComplete()
      return
    }

    const totalWeight = lines.value.reduce((sum, line) => sum + line.words.reduce(
      (weight, word) => weight + Math.max(7, word.right - word.left) * (word.personal ? 2.1 : 1), 0), 0)
    const punctuationPauses = lines.value.reduce((sum, line) => sum + line.words.filter(
      (word) => /[،.!؟؛:]$/u.test(word.text)).length * 0.025, 0)
    // Reserve travel, lifts, punctuation and the personal-name pause before
    // dividing the remaining duration by measured ink distance.
    const overhead = lines.value.length * 0.175 + 0.3 + 0.29 + 0.16 + punctuationPauses + 0.65
    const writingBudget = Math.max(7, 16.8 - overhead)
    wand.x = content.clientWidth + 24
    wand.y = -45
    wand.opacity = 0
    timeline = gsap.timeline({ paused: true, onComplete: notifyComplete })
    let cursor = 0.3
    timeline.to(wand, { opacity: 1, duration: 0.4 }, 0)
    let previousPersonal = false
    lines.value.forEach((line, index) => {
      const beginning = line.direction === 'rtl' ? line.x + line.width : line.x
      timeline!.to(wand, {
        x: beginning,
        y: line.baseline - 7,
        rotation: -11,
        duration: index === 0 ? 0.4 : 0.11,
        ease: 'sine.inOut',
      }, cursor)
      cursor += index === 0 ? 0.4 : 0.11
      line.words.forEach((word) => {
        if (word.personal && !previousPersonal) {
          cursor += 0.16
          timeline!.call(() => { wand.personal = true }, [], cursor)
        }
        const boundary = line.direction === 'rtl' ? word.left : word.right
        const target = line.direction === 'rtl'
          ? (line.x + line.width - boundary) / line.width
          : (boundary - line.x) / line.width
        const weight = Math.max(7, word.right - word.left) * (word.personal ? 2.1 : 1)
        const duration = writingBudget * weight / Math.max(1, totalWeight)
        timeline!.to(line, {
          progress: Math.min(1, target),
          duration,
          ease: 'none',
          onUpdate: () => updateTip(line, word.personal),
        }, cursor)
        cursor += duration
        if (word.personal) {
          timeline!.to(underline, { value: 1, duration: 0.65, ease: 'power1.inOut' }, cursor)
        }
        if (/[،.!؟؛:]$/u.test(word.text)) cursor += 0.025
        previousPersonal = word.personal
      })
      timeline!.to(line, { progress: 1, duration: 0.025, onUpdate: () => updateTip(line, false) }, cursor)
      timeline!.to(line, { glow: 0, duration: 0.42, ease: 'sine.out' }, cursor + 0.025)
      cursor += 0.065
    })
    timeline.to(wand, { x: '+=42', y: '-=35', rotation: -22, opacity: 0, duration: 0.55, ease: 'power2.in' }, cursor + 0.1)
    timeline.totalProgress(resumeProgress, true)
    timeline.play()
  }

  function skip() {
    skipPending = true
    timeline?.kill()
    if (ready.value) notifyComplete()
  }

  onMounted(async () => {
    await document.fonts.ready.catch(() => undefined)
    await nextTick()
    if (disposed) return
    constructTimeline()
    const content = options.content.value
    if (content) {
      lastWidth = content.getBoundingClientRect().width
      observer = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0
        if (Math.abs(width - lastWidth) < 1) return
        lastWidth = width
        clearTimeout(resizeTimer)
        resizeTimer = setTimeout(() => {
          const progress = timeline?.totalProgress() || 0
          constructTimeline(progress)
        }, 120)
      })
      observer.observe(content)
    }
  })

  onBeforeUnmount(() => {
    disposed = true
    timeline?.kill()
    observer?.disconnect()
    clearTimeout(resizeTimer)
  })

  return { lines, wand, underline, completed, ready, skip }
}
