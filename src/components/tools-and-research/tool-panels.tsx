import { useLayoutEffect, useRef, useState } from 'react'
import {
  emblem,
  projects,
  projectIds,
  statusLabels,
  type ProjectId,
} from '@/lib/tools-and-research'
import { Emblem, useEngraved } from './emblem'
import { ToolDetails, sectionLabel, Why } from './tool-details'
import { ToolPlate } from './tool-plate'

type Props = {
  id: ProjectId | null
  open: boolean
  select: (id: ProjectId | null) => void
}
const panel =
  'fixed top-[calc(var(--nav)+24px)] bottom-[calc(var(--bar)+24px)] z-4 invisible translate-y-2.5 border bg-[#0a0a0a] opacity-0 [transition:opacity_.2s_ease,translate_.3s_ease,visibility_0s_linear_.3s] data-open:visible data-open:translate-y-0! data-open:opacity-100 data-open:[transition:opacity_.42s_cubic-bezier(.2,.7,.2,1),translate_.55s_cubic-bezier(.2,.7,.2,1)] [&_:focus-visible]:outline [&_:focus-visible]:-outline-offset-4 [&_:focus-visible]:outline-[#fafafa]'
type ActionProps = { id: ProjectId; compact?: boolean }
function ToolLink({ id, compact = false }: ActionProps) {
  const p = projects[id]
  const cta =
    'flex h-[calc(var(--fs)*4.2)] items-center justify-center px-4 text-center text-[length:calc(var(--fs)*1.15)]'
  return (
    <div
      className={
        compact ? 'shrink-0 border-b min-[1200px]:hidden' : 'shrink-0 border-t'
      }
    >
      {p.url ? (
        <a
          href={p.url}
          target="_blank"
          rel="noopener"
          className={
            cta +
            ' bg-[#e6e6e6] font-semibold text-[#292929] transition-colors hover:bg-[#fafafa]'
          }
        >
          {p.cta}
        </a>
      ) : (
        <span className={cta + ' bg-[#121212] font-medium text-[#737373]'}>
          {p.cta}
        </span>
      )}
    </div>
  )
}
function Pagination({
  id,
  select,
  compact = false,
}: ActionProps & Pick<Props, 'select'>) {
  const index = projectIds.indexOf(id)
  const previous =
    projectIds[(index + projectIds.length - 1) % projectIds.length]
  const next = projectIds[(index + 1) % projectIds.length]
  return (
    <div
      className={
        'grid shrink-0 grid-cols-2 border-t text-[length:calc(var(--fs)*.84)] text-[#a9a9a9] [&_button]:flex [&_button]:h-[calc(var(--fs)*3.2)] [&_button]:min-w-0 [&_button]:items-center [&_button]:gap-2 [&_button]:px-[calc(var(--fs)*.9)] [&_button]:whitespace-nowrap [&_button]:transition-colors [&_button]:hover:bg-[#292929] [&_button]:hover:text-[#fafafa] [&_kbd]:inline-grid [&_kbd]:h-[1.6em] [&_kbd]:min-w-[1.6em] [&_kbd]:place-items-center [&_kbd]:bg-[#292929] [&_kbd]:px-[.4em] [&_kbd]:[font-family:Geist_Mono,ui-monospace,SFMono-Regular,Menlo,monospace] [&_kbd]:text-[length:calc(var(--fs)*.72)] [&_kbd]:leading-none [&_kbd]:font-medium [&_kbd]:text-[#e6e6e6] ' +
        (compact ? 'min-[1200px]:hidden' : '')
      }
    >
      <button onClick={() => select(previous)}>
        <kbd>←</kbd>
        <span className="truncate">{projects[previous].name}</span>
      </button>
      <button onClick={() => select(next)} className="justify-end border-l">
        <span className="truncate">{projects[next].name}</span>
        <kbd>→</kbd>
      </button>
    </div>
  )
}

export function ToolPanels({ id, open, select }: Props) {
  const p = id && projects[id]
  const left = useRef<HTMLElement>(null),
    right = useRef<HTMLElement>(null)
  const wasOpen = useRef(false)
  const [size, setSize] = useState(44)
  const src = useEngraved(id, size)
  useLayoutEffect(() => {
    const delay = wasOpen.current ? 40 : 200
    wasOpen.current = open
    if (!open) return
    left.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: 'nearest' })
    const rightPanel = right.current!
    const mark = rightPanel.querySelector<HTMLElement>('[data-icon]')!
    setSize(mark.offsetWidth || 44)
    rightPanel.querySelector('[data-details]')!.scrollTop = 0
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animations: Animation[] = []
    function enter(element: Element, time: number) {
      animations.push(
        element.animate(
          [
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 420,
            delay: time,
            easing: 'cubic-bezier(.2,.7,.2,1)',
            fill: 'backwards',
          }
        )
      )
    }
    left
      .current!.querySelectorAll(':scope > div > :not(header)')
      .forEach((el, i) => enter(el, delay + 140 + i * 45))
    Array.from(rightPanel.querySelectorAll('header,section'))
      .slice(0, 7)
      .forEach((el, i) => enter(el, delay + 60 + i * 45))
    return () => animations.forEach((animation) => animation.cancel())
  }, [id, open])
  return (
    <>
      <aside
        ref={left}
        inert={!open}
        data-open={open || undefined}
        aria-label="Tool"
        className={
          panel +
          ' left-12 grid w-[clamp(380px,26vw,520px)] grid-cols-[calc(var(--fs)*3.4)_minmax(0,1fr)] max-[1200px]:hidden'
        }
      >
        {p && id && (
          <>
            <nav
              aria-label="All tools"
              className="flex flex-col overflow-y-auto border-r [scrollbar-width:none]"
            >
              {projectIds.map((key) => (
                <button
                  key={key}
                  title={projects[key].name}
                  aria-label={projects[key].name}
                  aria-current={id === key}
                  className="group grid aspect-square w-full shrink-0 place-items-center border-b transition-colors hover:bg-[#1a1a1a] aria-[current=true]:bg-[#333]"
                  onClick={() => select(key)}
                >
                  <Emblem
                    src={emblem(key)}
                    className="size-[66%] opacity-50 brightness-112 contrast-106 grayscale transition-all duration-300 group-hover:opacity-90 group-aria-[current=true]:scale-106 group-aria-[current=true]:opacity-100"
                  />
                </button>
              ))}
            </nav>
            <div className="flex min-h-0 min-w-0 flex-col">
              <ToolPlate id={id} open={open} />
              <section className="min-h-0 flex-auto overflow-y-auto [mask-image:linear-gradient(#000_calc(100%-28px),transparent)] px-(--px) py-[calc(var(--py)*.9)] text-center text-[#a9a9a9] [scrollbar-width:none]">
                <p className={sectionLabel}>
                  {p.why ? 'Why we built it' : 'What it is'}
                </p>
                <Why text={p.why || p.summary} left />
              </section>
              <ToolLink id={id} />
              <Pagination id={id} select={select} />
            </div>
          </>
        )}
      </aside>
      <aside
        ref={right}
        inert={!open}
        data-open={open || undefined}
        aria-label="About the tool"
        className={
          panel +
          ' right-12 flex w-[clamp(440px,36vw,860px)] flex-col data-open:delay-70! max-[1200px]:w-[min(640px,62vw)] max-[700px]:inset-x-0 max-[700px]:top-auto max-[700px]:bottom-0 max-[700px]:h-[60dvh] max-[700px]:w-auto max-[700px]:translate-y-12 max-[700px]:border-0 max-[700px]:border-t max-[700px]:pb-[env(safe-area-inset-bottom)] max-[700px]:before:absolute max-[700px]:before:top-2 max-[700px]:before:left-1/2 max-[700px]:before:-ml-[19px] max-[700px]:before:h-[3px] max-[700px]:before:w-[38px] max-[700px]:before:bg-[#3a3a3a]'
        }
      >
        {p && id && (
          <>
            <header className="relative grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-[calc(var(--fs)*1.05)] border-b py-[calc(var(--fs)*1.2)] pr-[calc(56px+var(--fs))] pl-(--px) max-[700px]:gap-3 max-[700px]:pt-[22px] max-[700px]:pr-[60px] max-[700px]:pb-4">
              <span className="grid size-[calc(var(--fs)*3.5)] place-items-center border bg-[#121212] max-[700px]:size-12">
                <span data-icon className="size-4/5">
                  <Emblem
                    className="size-full brightness-112 contrast-106 grayscale"
                    src={src}
                  />
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="font-instrumental text-[length:calc(var(--fs)*2.1)] leading-none max-[700px]:text-[26px]">
                  {p.name}
                </h3>
                <p className="mt-[.55em] text-[length:calc(var(--fs)*.84)] text-balance text-[#a9a9a9]">
                  <span>{p.kind}</span>
                  {p.status !== 'live' && (
                    <span className="whitespace-nowrap before:mr-2 before:content-['·'] max-[700px]:hidden">
                      {statusLabels[p.status]}
                    </span>
                  )}
                </p>
              </div>
              <button
                aria-label="Close"
                onClick={() => select(null)}
                className="absolute top-0 right-0 grid size-14 place-items-center border-b border-l transition-colors hover:bg-[#292929] max-[700px]:size-12"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  className="size-3.5"
                >
                  <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
                </svg>
              </button>
            </header>
            <ToolLink id={id} compact />
            <ToolDetails key={id} project={p} />
            <Pagination id={id} select={select} compact />
          </>
        )}
      </aside>
    </>
  )
}
