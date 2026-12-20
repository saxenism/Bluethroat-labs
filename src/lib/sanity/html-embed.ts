const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const sanityCdnOrigin = 'https://cdn.sanity.io'
const filesPath = `/files/${projectId}/${dataset}/`
const htmlFilename = /^[a-z0-9_]{24,40}\.html?$/i

export const sanityHtmlEmbedPath = '/embeds/sanity-html'
export const sanityHtmlSandbox = 'allow-scripts allow-forms allow-presentation'

export function getSanityHtmlAsset(url: URL) {
  if (
    !projectId ||
    url.origin !== sanityCdnOrigin ||
    !url.pathname.startsWith(filesPath)
  ) {
    return
  }

  const filename = url.pathname.slice(filesPath.length)
  if (htmlFilename.test(filename)) return filename
}

export function getSanityHtmlSource(filename: string) {
  if (projectId && htmlFilename.test(filename)) {
    return new URL(filesPath + filename, sanityCdnOrigin)
  }
}
