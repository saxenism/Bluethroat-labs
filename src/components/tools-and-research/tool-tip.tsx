import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from 'react'
import {
  emblem,
  projects,
  statusLabels,
  type ProjectId,
} from '@/lib/tools-and-research'
import { Emblem } from './emblem'
type Anchor =
  | { mode: 'point'; x: number; y: number }
  | { mode: 'bar' | 'label'; el: HTMLElement }
export type ShowTip = (
  project: { id: ProjectId } | null,
  anchor?: Anchor
) => void
function position(card: HTMLElement, anchor: Anchor) {
  const w = card.offsetWidth,
    h = card.offsetHeight
  let x, y
  if (anchor.mode === 'point') {
    x = anchor.x + 22
    y = anchor.y + 20
    if (x + w > innerWidth - 12) x = anchor.x - w - 22
    if (y + h > innerHeight - 80) y = anchor.y - h - 20
  } else {
    const box = anchor.el.getBoundingClientRect()
    if (anchor.mode === 'bar') {
      x = box.left + box.width / 2 - w / 2
      y = box.top - h - 16
    } else {
      x = box.right + 8
      y = box.top + box.height / 2 - h / 2
      if (x + w > innerWidth - 12) x = box.left - w - 8
    }
  }
  x = Math.min(Math.max(x, 12), innerWidth - w - 12)
  y = Math.min(Math.max(y, innerWidth >= 1024 ? 84 : 60), innerHeight - h - 12)
  card.style.transform =
    'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'
}
export function ToolTip({ ref }: { ref: Ref<ShowTip> }) {
  const tip = useRef<HTMLDivElement>(null)
  const [id, setId] = useState<ProjectId>('bluemask')
  const p = projects[id]
  const anchor = useRef<Anchor | null>(null)
  const timer = useRef(0)
  useImperativeHandle(
    ref,
    () => (project, next) => {
      if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
      const card = tip.current!
      if (!project || !next) {
        clearTimeout(timer.current)
        timer.current = window.setTimeout(
          () => card.removeAttribute('data-visible'),
          90
        )
        delete card.dataset.target
        return
      }
      anchor.current = next
      if (card.dataset.target === project.id) {
        if (card.hasAttribute('data-visible')) position(card, next)
        return
      }
      clearTimeout(timer.current)
      card.dataset.target = project.id
      const targetId = project.id
      function reveal() {
        if (!anchor.current) return
        setId(targetId)
        position(card, anchor.current)
        card.setAttribute('data-visible', '')
      }
      if (card.hasAttribute('data-visible')) reveal()
      else timer.current = window.setTimeout(reveal, 150)
    },
    []
  )
  useLayoutEffect(() => {
    if (anchor.current) position(tip.current!, anchor.current)
  }, [id])
  useLayoutEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div
      ref={tip}
      role="tooltip"
      aria-hidden
      className="group pointer-events-none fixed top-0 left-0 z-5 w-[clamp(340px,24vw,440px)] opacity-0 transition-opacity duration-200 will-change-[transform,opacity] data-visible:opacity-100"
    >
      <div className="translate-y-1.5 border bg-[#0a0a0a] shadow-[0_18px_40px_#0005] transition-transform duration-350 ease-[cubic-bezier(.22,.75,.2,1)] group-data-visible:translate-y-0">
        <div className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3.5 border-b p-3.5">
          <span className="grid size-[52px] place-items-center border bg-[#121212]">
            <Emblem
              src={emblem(id)}
              className="size-4/5 brightness-112 contrast-106 grayscale"
            />
          </span>
          <span>
            <b className="font-instrumental block text-[length:calc(var(--fs)*1.65)] leading-none font-normal">
              {p.name}
            </b>
            <span className="mt-1.5 block text-[13px] leading-[1.3] text-[#a9a9a9]">
              {p.kind}
            </span>
          </span>
          <span className="self-start border bg-[#1a1a1a] px-[7px] py-[5px] text-[11px] leading-none font-semibold tracking-[.04em] uppercase">
            {statusLabels[p.status]}
          </span>
        </div>
        <p className="px-4 pt-3.5 text-[11.5px] font-semibold tracking-[.04em] text-[#737373] uppercase">
          {p.why ? 'Why we built it' : 'What it is'}
        </p>
        <p className="px-4 pt-2 text-[14px] leading-[1.6] text-[#e6e6e6]">
          {p.why || p.summary || p.tagline}
        </p>
        <p className="flex items-center justify-end gap-2 px-4 py-3.5 text-[12px] text-[#737373]">
          <kbd className="inline-grid h-[22px] place-items-center bg-[#292929] px-[7px] text-[11.5px] leading-none font-medium text-[#e6e6e6]">
            Click
          </kbd>
          to explore
        </p>
      </div>
    </div>
  )
}
