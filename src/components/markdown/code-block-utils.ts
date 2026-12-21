import type { ReactElement, ReactNode } from 'react'

export function getCodeBlockInfo(children: ReactNode) {
  const child = children as ReactElement<{
    className?: string
    children?: ReactNode
  }>
  const className = child?.props?.className ?? ''
  const language = className.includes('language-')
    ? className.replace(/^language-/, '').split(/\s/)[0]
    : undefined
  const code = String(child?.props?.children ?? '').replace(/\n$/, '')

  return { code, language }
}
