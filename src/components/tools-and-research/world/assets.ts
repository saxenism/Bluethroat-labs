const assets = ['world', 'height', 'layers', 'outer'] as const
export const mapAssets = assets.map(
  (name) => '/tools-and-research/world/' + name + '.deflate'
)

// Stream decompression while the browser loads the renderer chunk.
export function fetchMap(signal: AbortSignal) {
  return Promise.all(
    mapAssets.map(async (url) => {
      const response = await fetch(url, { signal })
      if (!response.ok || !response.body)
        throw new Error('Missing map asset ' + url)
      return new Response(
        response.body.pipeThrough(new DecompressionStream('deflate'))
      ).arrayBuffer()
    })
  )
}
