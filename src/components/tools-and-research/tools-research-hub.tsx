'use client'
import { useEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'
import { fetchMap, mapAssets } from './world/assets'
import {
  projectIds,
  projects,
  statusLabels,
  type ProjectId,
} from '@/lib/tools-and-research'
import { FloatingEmblem } from './emblem'
import { StickyNavbar } from '@/components/layout/sticky-navbar'
import { ToolPanels } from './tool-panels'
import { ToolTip, type ShowTip } from './tool-tip'

type Navigation = {
  select: (id: ProjectId) => void
  deselect: () => void
  hover: (
    id: ProjectId | null,
    el?: HTMLElement,
    mode?: 'label' | 'bar'
  ) => void
  zoom: (factor: number) => void
  overview: () => void
  dismiss: () => void
}
const marker =
  'group absolute top-0 left-0 flex flex-col items-center gap-0.5 px-2.5 pt-1.5 font-instrumental opacity-0 will-change-[transform,opacity] after:absolute after:bottom-0 after:left-1/2 after:w-px after:bg-[#2e2e2e] focus-visible:outline focus-visible:outline-[#2e2e2e] focus-visible:outline-offset-2'
const labelHalo =
  '[--label-halo:-1px_0_1px_white,1px_0_1px_white,0_-1px_1px_white,0_1px_1px_white,0_0_2px_white,0_0_4px_white]'
const lettering =
  labelHalo +
  ' pl-[.24em] tracking-[.24em] text-[#c23416] uppercase [-webkit-text-stroke:.028em_currentColor] max-[901px]:text-[14px] max-[901px]:max-w-[10.5em] max-[901px]:text-center max-[901px]:leading-[1.15] min-[901px]:whitespace-nowrap'
const control =
  'grid size-[46px] place-items-center bg-[#0a0a0a] text-[20px] leading-none transition-colors hover:bg-[#292929] focus-visible:outline focus-visible:-outline-offset-5 focus-visible:outline-current max-[901px]:size-[42px]'
export function ToolsResearchHub() {
  for (const url of mapAssets)
    preload(url, { as: 'fetch', crossOrigin: 'anonymous' })
  const root = useRef<HTMLElement>(null)
  const navigation = useRef<Navigation | null>(null)
  const showTip = useRef<ShowTip>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading'
  )
  const [active, setActive] = useState<ProjectId | null>(null)
  const [last, setLast] = useState<ProjectId | null>(null)
  const [touch, setTouch] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setTouch(matchMedia('(pointer: coarse)').matches)
    const panel = {
      select(id: ProjectId | null) {
        setActive(id)
        if (id) setLast(id)
      },
      showTip: (...args: Parameters<ShowTip>) => showTip.current?.(...args),
    }
    function onReady(api: Navigation) {
      navigation.current = api
      setStatus('ready')
    }
    function fail(error: unknown) {
      if (signal.aborted) return
      console.error(error)
      controller.abort()
      navigation.current = null
      setStatus('failed')
    }
    if (!signal.aborted) performance.mark('b:start')
    Promise.all([import('./world/renderer'), fetchMap(signal)])
      .then(([{ startWorld }, assets]) => {
        if (!signal.aborted)
          return startWorld(root.current!, signal, panel, onReady, fail, assets)
      })
      .catch(fail)
    return () => {
      controller.abort()
      navigation.current = null
    }
  }, [])
  function select(id: ProjectId | null) {
    if (navigation.current) {
      if (id) navigation.current.select(id)
      else navigation.current.deselect()
    } else if (status === 'failed') {
      setActive(id)
      if (id) setLast(id)
    }
  }
  const open = !!active
  return (
    <main
      ref={root}
      className="fixed inset-0 isolate overflow-hidden bg-[#e4e4e4] font-mono leading-[normal] text-[#fafafa] select-none [--bar:64px] [--edge:24px] [--fs:clamp(15px,0.25vw_+_12px,18px)] [--nav:50px] [--px:clamp(24px,2.6vw,44px)] [--py:clamp(30px,2.7vw,44px)] max-[901px]:[--bar:calc(54px+env(safe-area-inset-bottom))] max-[700px]:[--edge:0px] max-[700px]:[--px:18px] max-[700px]:[--py:26px] lg:[--nav:74px] xl:[--edge:calc((100vw-1280px)/2)] 2xl:[--edge:calc((100vw-1536px)/2)] motion-reduce:[&_*]:transition-none!"
    >
      <canvas
        tabIndex={0}
        aria-label="3D map of the Bluethroat Labs tools"
        data-ready={status === 'ready' || undefined}
        className="fixed inset-0 size-full touch-none opacity-0 transition-opacity duration-700 ease-[ease] outline-none data-ready:opacity-100"
      />
      <div className="pointer-events-none fixed inset-x-0 top-0 bottom-(--bar) overflow-hidden">
        {projectIds.map((id, index) => (
          <button
            key={id}
            data-marker={id}
            onClick={() => select(id)}
            onPointerOver={(e) =>
              navigation.current?.hover(id, e.currentTarget, 'label')
            }
            onPointerLeave={() => navigation.current?.hover(null)}
            className={marker + ' pb-3 after:h-2.5 after:opacity-55'}
          >
            <FloatingEmblem id={id} index={index} />
            <span
              className={
                lettering +
                ' text-[17px] transition-[color,text-shadow] duration-300 [--glow:.14] [text-shadow:0_0_1px_#7a1a0673,var(--label-halo),0_0_11px_rgba(255,92,28,var(--glow)),0_0_22px_rgba(255,96,32,calc(var(--glow)*.7)),0_0_40px_rgba(255,124,64,calc(var(--glow)*.4))] group-[.hov]:text-[#ea4514] group-[.hov]:[--glow:.95] group-[.on]:text-[#ea4514] group-[.on]:[--glow:.95]'
              }
            >
              {projects[id].name}
            </span>
            {projects[id].status !== 'live' && (
              <span
                className={
                  labelHalo +
                  ' text-[13px] text-[#292929] [-webkit-text-stroke:.018em_currentColor] [text-shadow:var(--label-halo)]'
                }
              >
                {statusLabels[projects[id].status]}
              </span>
            )}
          </button>
        ))}
        <div
          data-marker="bluethroat"
          className={marker + ' pb-2.5 after:h-[7px] after:opacity-45'}
        >
          <span
            className={
              lettering +
              ' text-[16px] [text-shadow:0_0_1px_#7a1a0673,var(--label-halo)]'
            }
          >
            Bluethroat Labs
          </span>
        </div>
      </div>
      <div className="bg-background text-foreground fixed inset-x-0 top-0 z-10 [&>nav]:border-x">
        <StickyNavbar />
      </div>
      <div
        inert={open || status === 'failed'}
        className="fixed top-[calc(var(--nav)+24px)] right-24 z-2 flex flex-col gap-2 transition-opacity duration-400 inert:pointer-events-none inert:opacity-0 max-[901px]:top-[calc(var(--nav)+12px)] max-[901px]:right-[calc(var(--edge)+12px)]"
      >
        <button
          aria-label="Back to the whole map"
          title="Back to the whole map"
          className={control + ' border'}
          onClick={() => navigation.current?.overview()}
        >
          <svg
            viewBox="-16 -16 32 32"
            aria-hidden
            className="size-7 overflow-visible"
          >
            <path d="M0-14 4.5 0h-9z" fill="#fafafa" />
            <path
              d="M0 14 4.5 0h-9z"
              fill="none"
              stroke="#8a8a8a"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div className="flex flex-col border">
          <button
            aria-label="Zoom in"
            className={control}
            onClick={() => navigation.current?.zoom(0.55)}
          >
            +
          </button>
          <button
            aria-label="Zoom out"
            className={control + ' border-t'}
            onClick={() => navigation.current?.zoom(1.8)}
          >
            −
          </button>
        </div>
      </div>
      <p
        data-hint
        data-hide={open || status !== 'ready' || undefined}
        className="pointer-events-none fixed bottom-[calc(var(--bar)+20px)] left-[calc(var(--edge)+24px)] z-2 max-w-[calc(100vw-2*var(--edge)-24px)] border bg-[#0a0a0a]/90 px-3 py-2 text-[12.5px] leading-[1.3] text-[#e6e6e6] transition-opacity duration-800 data-hide:opacity-0 max-[901px]:bottom-[calc(var(--bar)+12px)] max-[901px]:left-[calc(var(--edge)+12px)] max-[901px]:text-[12px]"
      >
        {touch
          ? 'Drag to move · pinch to zoom · two fingers to turn'
          : 'Drag to move · scroll to zoom · right-drag to turn'}
      </p>
      <nav
        aria-label="Tools"
        data-open={open || undefined}
        className="fixed inset-x-0 bottom-0 z-2 h-(--bar) border-t bg-[#0a0a0a] max-[901px]:pb-[env(safe-area-inset-bottom)] max-[700px]:data-open:invisible"
      >
        <ol className="mx-(--edge) flex h-full overflow-x-auto border-x [scrollbar-width:none] max-[700px]:border-x-0">
          {projectIds.map((id) => (
            <li key={id} className="flex flex-auto not-first:border-l">
              <button
                data-id={id}
                onClick={() => select(id)}
                onPointerOver={(e) =>
                  navigation.current?.hover(id, e.currentTarget, 'bar')
                }
                onPointerLeave={() => navigation.current?.hover(null)}
                className="flex-1 px-6 text-[16px] font-medium whitespace-nowrap text-[#fafafa]/70 transition-colors hover:bg-[#1a1a1a] hover:text-[#fafafa] focus-visible:outline focus-visible:-outline-offset-5 focus-visible:outline-[#fafafa] aria-[current=true]:bg-[#292929]! aria-[current=true]:font-bold aria-[current=true]:text-[#fafafa] max-[1381px]:px-[18px] max-[1381px]:text-[15px] max-[1200px]:px-3.5 max-[1200px]:text-[14px] max-[901px]:px-4 [&.hov]:bg-[#1a1a1a] [&.hov]:text-[#fafafa]"
              >
                {projects[id].name}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <ToolPanels id={last} open={open} select={select} />
      <ToolTip ref={showTip} />
      <div
        hidden
        role="status"
        data-onboarding
        className="fixed top-0 left-0 z-4 grid w-max max-w-[min(400px,calc(100vw-24px))] grid-cols-[1fr_auto] items-end gap-x-4 border border-[#3a3a3a] bg-[#0a0a0a] p-4 pl-[18px] opacity-0 shadow-[0_14px_36px_#0000004d] transition-opacity duration-350 before:absolute before:size-[11px] before:rotate-45 before:border-[#3a3a3a] before:bg-[#0a0a0a] data-[side=b]:before:top-[-6.5px] data-[side=b]:before:left-(--px) data-[side=b]:before:-ml-1.5 data-[side=b]:before:border-t data-[side=b]:before:border-l data-[side=l]:before:top-(--py) data-[side=l]:before:right-[-6.5px] data-[side=l]:before:-mt-1.5 data-[side=l]:before:border-t data-[side=l]:before:border-r data-[side=r]:before:top-(--py) data-[side=r]:before:left-[-6.5px] data-[side=r]:before:-mt-1.5 data-[side=r]:before:border-b data-[side=r]:before:border-l [&.on]:opacity-100"
      >
        <p className="font-instrumental col-span-full text-[22px] leading-[1.15]">
          {touch ? 'Tap' : 'Click'} a sigil to open its tool.
        </p>
        <p className="mt-2 text-[12.5px] leading-[1.4] text-[#a9a9a9]">
          Drag to move · {touch ? 'pinch' : 'scroll'} to zoom
        </p>
        <button
          className="border border-[#fafafa] bg-[#fafafa] px-3 py-2 text-[13px] font-semibold text-[#0a0a0a] transition-colors hover:bg-[#0a0a0a] hover:text-[#fafafa]"
          onClick={() => navigation.current?.dismiss()}
        >
          Got it
        </button>
      </div>
      {status === 'failed' && (
        <p className="pointer-events-none fixed inset-0 grid place-items-center text-[15px] text-[#2e2e2e]">
          The map couldn&apos;t open in this browser.
        </p>
      )}
    </main>
  )
}
