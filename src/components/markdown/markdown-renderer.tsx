import * as runtime from 'react/jsx-runtime'
import { evaluate } from '@mdx-js/mdx'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import {
  markdownComponentsWithBlogFeatures,
  markdownComponentsWithStyledCode,
} from './markdown-components-with-styled-code'
import { iframeComponents, iframeRehypePlugins } from './markdown-iframe'
import { cn } from '@/lib/utils'
import type { MDXComponents } from 'mdx/types'

interface MarkdownRendererProps {
  content: string
  className?: string
  /** Override or extend default components. */
  components?: MDXComponents
  /** Enable anchor slugs on headings (default: false). */
  withSlug?: boolean
  allowIframes?: boolean
  allowMath?: boolean
  allowMermaid?: boolean
}

/**
 * Async RSC that evaluates MDX on the server — no client JS, no flash of empty content.
 * Content from Sanity strings is compiled at request time.
 */
export async function MarkdownRenderer({
  content,
  className = '',
  components,
  withSlug = false,
  allowIframes = false,
  allowMath = false,
  allowMermaid = false,
}: MarkdownRendererProps) {
  if (!content?.trim()) return null

  const { default: MDXContent } = await evaluate(content, {
    ...(runtime as Parameters<typeof evaluate>[1]),
    remarkPlugins: [remarkGfm, ...(allowMath ? [remarkMath] : [])],
    rehypePlugins: [
      ...(withSlug ? [rehypeSlug] : []),
      ...(allowIframes ? iframeRehypePlugins : [rehypeSanitize]),
      ...(allowMath ? [rehypeKatex] : []),
    ],
    remarkRehypeOptions: {
      // No prefix here so only rehype-sanitize adds "user-content-" once to ids.
      // Hash links stay as #fn-1; we scroll to user-content-fn-1 via client script
      // (see rehype-sanitize readme: Example: headings (DOM clobbering)).
      clobberPrefix: '',
    },
  })

  const mergedComponents: MDXComponents = {
    ...(allowMermaid
      ? markdownComponentsWithBlogFeatures
      : markdownComponentsWithStyledCode),
    ...(allowIframes ? iframeComponents : {}),
    ...components,
  }

  return (
    <div
      className={cn(
        'wrap-break-word',
        allowMath &&
          '[&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden',
        className
      )}
    >
      <MDXContent components={mergedComponents} />
    </div>
  )
}
