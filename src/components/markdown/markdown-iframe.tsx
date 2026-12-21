import type { CompileOptions } from '@mdx-js/mdx'
import type { Parent, Root } from 'hast'
import type { MDXComponents } from 'mdx/types'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import {
  getSanityHtmlAsset,
  sanityHtmlEmbedPath,
  sanityHtmlSandbox,
} from '@/lib/sanity/html-embed'
import { cn } from '@/lib/utils'

const iframeAttributes = ['src', 'title', 'width', 'height']

function readDimension(value: unknown) {
  const dimension = /^\d+$/.test(String(value)) ? Number(value) : NaN
  return Number.isSafeInteger(dimension) ? dimension : undefined
}

// Convert iframe JSX into HTML nodes so it goes through the existing sanitizer.
function convertIframes(parent: Parent) {
  for (const [index, node] of parent.children.entries()) {
    if (
      (node.type === 'mdxJsxFlowElement' ||
        node.type === 'mdxJsxTextElement') &&
      node.name === 'iframe'
    ) {
      const properties: Record<string, string | number> = {}
      for (const attribute of node.attributes) {
        if (
          attribute.type !== 'mdxJsxAttribute' ||
          !iframeAttributes.includes(attribute.name)
        ) {
          continue
        }
        if (typeof attribute.value === 'string') {
          properties[attribute.name] = attribute.value
        } else if (attribute.name === 'width' || attribute.name === 'height') {
          const dimension = readDimension(attribute.value?.value)
          if (dimension !== undefined) properties[attribute.name] = dimension
        }
      }
      parent.children[index] = {
        type: 'element',
        tagName: 'iframe',
        properties,
        children: [],
      }
    } else if ('children' in node) {
      convertIframes(node)
    }
  }
}

function rehypeIframes() {
  return (tree: Root) => convertIframes(tree)
}

export const iframeRehypePlugins: NonNullable<CompileOptions['rehypePlugins']> =
  [
    rehypeIframes,
    [
      rehypeSanitize,
      {
        ...defaultSchema,
        tagNames: [...(defaultSchema.tagNames ?? []), 'iframe'],
        attributes: { ...defaultSchema.attributes, iframe: iframeAttributes },
      },
    ],
  ]

export const iframeComponents: MDXComponents = {
  iframe: ({ src, title, width, height }) => {
    let url: URL
    try {
      url = new URL(src ?? '')
    } catch {
      return null
    }
    if (url.protocol !== 'https:') return null

    const sanityAsset = getSanityHtmlAsset(url)
    const frameSrc = sanityAsset
      ? `${sanityHtmlEmbedPath}/${sanityAsset}${url.search}${url.hash}`
      : url.href
    const frameWidth =
      typeof width === 'string' && /^\d+(?:\.\d+)?%$/.test(width)
        ? width
        : readDimension(width)
    const frameHeight = readDimension(height)

    return (
      <iframe
        src={frameSrc}
        title={title?.trim() || 'Embedded content'}
        width={frameWidth}
        height={frameHeight}
        className={cn(
          'my-6 block max-w-full',
          frameWidth === undefined && 'w-full',
          frameHeight === undefined && 'aspect-video'
        )}
        loading="lazy"
        sandbox={
          sanityAsset
            ? sanityHtmlSandbox
            : 'allow-forms allow-presentation allow-same-origin allow-scripts'
        }
        allowFullScreen
      />
    )
  },
}
