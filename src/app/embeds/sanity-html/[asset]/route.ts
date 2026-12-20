import { getSanityHtmlSource } from '@/lib/sanity/html-embed'
import { defaultTreeAdapter, html, parse, serialize } from 'parse5'

function withAssetBase(markup: string, source: URL) {
  const document = parse(markup)
  const root = document.childNodes
    .filter(defaultTreeAdapter.isElementNode)
    .find((node) => node.tagName === 'html')
  const head = root?.childNodes
    .filter(defaultTreeAdapter.isElementNode)
    .find((node) => node.tagName === 'head')
  if (!head) return markup

  const existingHref = head.childNodes
    .filter(defaultTreeAdapter.isElementNode)
    .filter((node) => node.tagName === 'base')
    .flatMap((node) => node.attrs)
    .find((attribute) => attribute.name === 'href')

  if (existingHref) {
    existingHref.value = URL.canParse(existingHref.value, source)
      ? new URL(existingHref.value, source).href
      : source.href
  } else {
    const base = defaultTreeAdapter.createElement('base', html.NS.HTML, [
      { name: 'href', value: source.href },
    ])
    const firstChild = head.childNodes[0]
    if (firstChild) defaultTreeAdapter.insertBefore(head, base, firstChild)
    else defaultTreeAdapter.appendChild(head, base)
  }

  return serialize(document)
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ asset: string }> }
) {
  const { asset } = await params
  const source = getSanityHtmlSource(asset)
  if (!source) return new Response('HTML embed not found.', { status: 404 })

  try {
    const upstream = await fetch(source, {
      cache: 'force-cache',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    const contentType = upstream.headers.get('content-type') ?? ''
    if (upstream.status === 404) {
      return new Response('HTML embed not found.', { status: 404 })
    }
    if (upstream.ok && /^text\/html(?:;|$)/i.test(contentType)) {
      const markup = withAssetBase(await upstream.text(), source)
      return new Response(markup, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        },
      })
    }
  } catch {
    return new Response('HTML embed is unavailable.', { status: 502 })
  }

  return new Response('HTML embed is unavailable.', { status: 502 })
}
