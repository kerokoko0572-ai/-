import handler from '../../api/rsvp'

// Keep the same validated server-side proxy on the existing Netlify host.
export default async function rsvp(request: Request): Promise<Response> {
  const raw = await request.text()
  if (raw.length > 4096) return Response.json({ ok: false, error: 'INVALID_BODY' }, { status: 400 })
  const headers: Record<string, string> = Object.fromEntries(request.headers)
  headers.host = new URL(request.url).host
  let status = 200, payload = ''
  const responseHeaders = new Headers()
  await handler({ method: request.method, headers, body: raw } as Parameters<typeof handler>[0], {
    setHeader(name: string, value: string) { responseHeaders.set(name, value) },
    set statusCode(value: number) { status = value },
    end(value: string) { payload = value },
  } as unknown as Parameters<typeof handler>[1])
  return new Response(payload, { status, headers: responseHeaders })
}
