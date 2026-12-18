import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'

type DustKind = 'ambient' | 'spark' | 'burst'
interface DustParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
  life: number
  depth: number
  phase: number
  kind: DustKind
}

/** One bounded canvas replaces hundreds of temporary particle DOM elements. */
export function useMagicParticles(canvas: Ref<HTMLCanvasElement | null>, reducedMotion: Readonly<Ref<boolean>>) {
  let context: CanvasRenderingContext2D | null = null
  let particles: DustParticle[] = []
  let frame = 0
  let width = 1
  let height = 1
  let pixelRatio = 1
  let previous = 0
  let lastPointer = 0
  let lastSpark = 0
  let mounted = false
  let mobile = false
  let lowPower = false
  let maxParticles = 180
  let ambientCount = 38

  function makeAmbient(): DustParticle {
    const depth = .2 + Math.random() * .8
    return {
      x: Math.random() * width, y: Math.random() * height,
      vx: (Math.random() - .5) * .07 * depth,
      vy: -(.035 + Math.random() * .07) * depth,
      size: .45 + depth * 1.15, age: 0, life: Infinity,
      depth, phase: Math.random() * Math.PI * 2, kind: 'ambient',
    }
  }

  function setAmbient() {
    particles = particles.filter(particle => particle.kind !== 'ambient')
    if (!reducedMotion.value) {
      particles.push(...Array.from({ length: ambientCount }, makeAmbient))
    }
  }

  function resize() {
    if (!canvas.value || !context) return
    width = window.innerWidth
    height = window.innerHeight
    pixelRatio = Math.min(window.devicePixelRatio || 1, mobile || lowPower ? 1.5 : 2)
    canvas.value.width = Math.round(width * pixelRatio)
    canvas.value.height = Math.round(height * pixelRatio)
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    for (const particle of particles) {
      if (particle.x > width) particle.x = Math.random() * width
      if (particle.y > height) particle.y = Math.random() * height
    }
  }

  function start() {
    if (!mounted || frame || document.hidden) return
    if (reducedMotion.value && particles.length === 0) return
    previous = 0
    frame = requestAnimationFrame(draw)
  }

  function add(x: number, y: number, requested: number, kind: 'spark' | 'burst') {
    if (!mounted || !Number.isFinite(x) || !Number.isFinite(y)) return
    const count = reducedMotion.value ? Math.min(requested, 8) : Math.min(requested, mobile ? 38 : 90)
    const transientCount = particles.filter(particle => particle.kind !== 'ambient').length
    const removeCount = Math.max(0, particles.length + count - maxParticles)
    if (removeCount > 0 && transientCount) {
      let removed = 0
      particles = particles.filter(particle => {
        if (particle.kind !== 'ambient' && removed < removeCount) { removed++; return false }
        return true
      })
    }
    for (let i = 0; i < count && particles.length < maxParticles; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = reducedMotion.value ? .2 : kind === 'burst' ? .4 + Math.random() * 2.1 : .1 + Math.random() * .65
      particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - .18,
        size: .7 + Math.random() * (kind === 'burst' ? 2 : 1.3), age: 0,
        life: reducedMotion.value ? 400 : kind === 'burst' ? 1100 + Math.random() * 850 : 450 + Math.random() * 500,
        phase: Math.random() * Math.PI * 2, depth: .65 + Math.random() * .35, kind,
      })
    }
    start()
  }

  function burst(x: number, y: number, count = 45) { add(x, y, count, 'burst') }

  function spark(x: number, y: number) {
    if (reducedMotion.value || performance.now() - lastSpark < 38) return
    lastSpark = performance.now()
    add(x, y, mobile ? 1 : 2, 'spark')
  }

  function pointer(event: PointerEvent) {
    if (reducedMotion.value || performance.now() - lastPointer < (mobile ? 75 : 48)) return
    lastPointer = performance.now()
    spark(event.clientX, event.clientY)
  }

  function draw(time: number) {
    frame = 0
    if (!context || document.hidden || !mounted) return
    const interval = mobile || lowPower ? 1000 / 30 : 1000 / 45
    if (previous && time - previous < interval) { frame = requestAnimationFrame(draw); return }
    const elapsed = previous ? Math.min(time - previous, 60) : 16.67
    const step = elapsed / 16.67
    previous = time
    context.clearRect(0, 0, width, height)
    particles = particles.filter(particle => particle.age < particle.life)
    for (const particle of particles) {
      particle.age += elapsed
      particle.x += particle.vx * step
      particle.y += particle.vy * step
      if (particle.kind === 'ambient') {
        particle.x += Math.sin(time * .00024 + particle.phase) * .08 * particle.depth * step
        if (particle.y < -10) particle.y = height + 10
        if (particle.x < -10) particle.x = width + 10
        if (particle.x > width + 10) particle.x = -10
      } else if (particle.kind === 'burst' && !reducedMotion.value) {
        particle.vy += .016 * step
        particle.vx *= Math.pow(.989, step)
      }
      const fade = particle.kind === 'ambient'
        ? (.12 + (.5 + Math.sin(time * .0012 + particle.phase) * .5) * .2) * particle.depth
        : Math.max(0, 1 - particle.age / particle.life) * .8
      context.globalAlpha = fade
      context.fillStyle = particle.kind === 'ambient' ? '#dbb979' : '#ffe2a0'
      context.beginPath()
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      context.fill()
      if (particle.kind !== 'ambient' && particle.size > 1.8) {
        context.globalAlpha = fade * .6
        context.fillRect(particle.x - particle.size * 2.3, particle.y - .35, particle.size * 4.6, .7)
        context.fillRect(particle.x - .35, particle.y - particle.size * 2.3, .7, particle.size * 4.6)
      }
    }
    context.globalAlpha = 1
    if (!reducedMotion.value || particles.length > 0) frame = requestAnimationFrame(draw)
  }

  function visibility() {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; previous = 0 }
    else start()
  }

  watch(reducedMotion, () => {
    if (!mounted) return
    particles = []
    context?.clearRect(0, 0, width, height)
    setAmbient()
    cancelAnimationFrame(frame)
    frame = 0
    start()
  })

  onMounted(() => {
    context = canvas.value?.getContext('2d', { alpha: true }) ?? null
    if (!context) return
    mounted = true
    mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
    lowPower = navigator.hardwareConcurrency <= 4 || (deviceMemory !== undefined && deviceMemory <= 4)
    maxParticles = mobile || lowPower ? 70 : 180
    ambientCount = mobile || lowPower ? 18 : 38
    resize()
    setAmbient()
    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('pointermove', pointer, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    start()
  })

  onBeforeUnmount(() => {
    mounted = false
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', pointer)
    document.removeEventListener('visibilitychange', visibility)
    particles = []
    context = null
  })

  return { burst, spark }
}
