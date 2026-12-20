import type { MDXComponents } from 'mdx/types'
import type { ReactNode } from 'react'
import { markdownComponents } from './markdown-components'
import { StyledCodeBlock } from './styled-code-block'
import { MermaidDiagram } from './mermaid-diagram'
import { getCodeBlockInfo } from './code-block-utils'

function StyledPre({
  children,
  allowMermaid = false,
}: {
  children?: ReactNode
  allowMermaid?: boolean
}) {
  const { code, language } = getCodeBlockInfo(children)

  if (allowMermaid && language === 'mermaid') {
    return <MermaidDiagram code={code} />
  }

  return <StyledCodeBlock code={code} language={language} />
}

/**
 * Shared MDX components for server-rendered docs and blogs. Fenced code is
 * highlighted by Shiki on the server before the page reaches the browser.
 */
export const markdownComponentsWithStyledCode: MDXComponents = {
  ...markdownComponents,
  pre: ({ children }) => <StyledPre>{children}</StyledPre>,
}

/**
 * Blog components with fenced `mermaid` blocks rendered as diagrams.
 */
export const markdownComponentsWithBlogFeatures: MDXComponents = {
  ...markdownComponentsWithStyledCode,
  pre: ({ children }) => <StyledPre allowMermaid>{children}</StyledPre>,
}
