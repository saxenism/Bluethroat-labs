'use client'

import { memo, useEffect, useId, useState } from 'react'
import { cn } from '@/lib/utils'

const lightThemeVariables = {
  background: 'transparent',
  primaryColor: '#F4F4F4',
  primaryTextColor: '#111111',
  primaryBorderColor: '#666666',
  lineColor: '#454545',
  secondaryColor: '#EBEBEB',
  tertiaryColor: '#FAFAFA',
  textColor: '#111111',
  mainBkg: '#F4F4F4',
  nodeBorder: '#666666',
  clusterBkg: '#F4F4F4',
  clusterBorder: '#A9A9A9',
  edgeLabelBackground: '#FBFBFB',
  fontSize: '14px',
}

const darkThemeVariables = {
  background: 'transparent',
  primaryColor: '#1F1F1F',
  primaryTextColor: '#E5E5E5',
  primaryBorderColor: '#A9A9A9',
  lineColor: '#CACACA',
  secondaryColor: '#292929',
  tertiaryColor: '#161616',
  textColor: '#E5E5E5',
  mainBkg: '#1F1F1F',
  nodeBorder: '#A9A9A9',
  clusterBkg: '#1A1A1A',
  clusterBorder: '#2E2E2E',
  edgeLabelBackground: '#0C0C0C',
  fontSize: '14px',
}

export const MermaidDiagram = memo(function MermaidDiagram({
  code,
  className,
}: {
  code: string
  className?: string
}) {
  const reactId = useId()
  const renderId = `mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [isDark, setIsDark] = useState<boolean | null>(null)
  const [svg, setSvg] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const syncTheme = () => setIsDark(root.classList.contains('dark'))
    syncTheme()
    const observer = new MutationObserver(syncTheme)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (isDark === null) return

    let cancelled = false
    const renderDiagram = async () => {
      try {
        const { default: mermaid } = await import('mermaid')
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          fontFamily: 'var(--font-geist-mono), ui-monospace, monospace',
          themeVariables: isDark ? darkThemeVariables : lightThemeVariables,
        })
        const result = await mermaid.render(renderId, code)
        if (!cancelled) {
          setSvg(result.svg)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setSvg('')
          setError(err instanceof Error ? err.message : String(err))
        }
      }
    }

    void renderDiagram()
    return () => {
      cancelled = true
    }
  }, [code, isDark, renderId])

  return (
    <figure
      className={cn(
        'border-border bg-background my-10 overflow-hidden rounded-sm border',
        className
      )}
    >
      {svg ? (
        <div
          className="overflow-x-auto p-6 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : error ? (
        <div className="p-6">
          <p className="text-sm text-red-500 dark:text-red-400">
            Unable to render Mermaid diagram: {error}
          </p>
          <pre className="mt-4 overflow-x-auto rounded bg-[#1F1F1F] p-4 font-mono text-sm text-[#CACACA]">
            <code>{code}</code>
          </pre>
        </div>
      ) : (
        <p className="my-0 p-6 text-sm text-[#7D7D7D] dark:text-[#A9A9A9]">
          Rendering diagram…
        </p>
      )}
    </figure>
  )
})
