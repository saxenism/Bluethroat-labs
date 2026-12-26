import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { FullLogo, IconLogo } from '@/assets/logos'
import { TelegramIcon } from '@/assets/icons'
import { CALENDAR_LINK, TELEGRAM_CHAT_LINK } from '@/lib/constants'

const links = [
  ['/reveries', 'Reveries'],
  ['/tools-and-research', 'Tools & Research'],
  ['/join', 'Join Us'],
]
function Telegram({ mobile = false }) {
  return (
    <a
      href={TELEGRAM_CHAT_LINK}
      target="_blank"
      rel="noopener"
      aria-label="Telegram"
      className={
        mobile
          ? 'grid w-12 place-items-center border-y hover:bg-[#292929]'
          : 'hidden items-center p-[22px] hover:bg-[#292929] lg:flex'
      }
    >
      <TelegramIcon className={mobile ? 'size-[26px]' : 'size-7'} />
    </a>
  )
}
export function MapHeader() {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const options = { capture: true, signal: controller.signal }
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          setOpen(false)
          button.current?.focus()
        }
        if (event.key !== 'Tab') event.stopImmediatePropagation()
      },
      options
    )
    window.addEventListener(
      'pointerdown',
      (event) => {
        if (!(event.target as Element).closest('header')) setOpen(false)
      },
      options
    )
    matchMedia('(min-width: 1024px)').addEventListener(
      'change',
      () => setOpen(false),
      options
    )
    return () => controller.abort()
  }, [open])
  return (
    <header className="fixed inset-x-0 top-0 z-8 h-(--nav) border-b bg-[#0a0a0a] [&_:focus-visible]:outline [&_:focus-visible]:-outline-offset-4 [&_:focus-visible]:outline-current">
      <nav
        aria-label="Site"
        className="relative mx-(--edge) flex h-full border-x"
      >
        <Link
          prefetch={false}
          href="/"
          aria-label="Bluethroat Labs home"
          className="flex h-full shrink-0 items-center border-r p-3 lg:px-6 lg:py-5"
        >
          <FullLogo className="hidden h-8 w-[198px] lg:block" />
          <IconLogo className="size-6 fill-current lg:hidden" />
        </Link>
        <div className="hidden flex-1 items-center gap-10 border-r px-8 lg:flex">
          {links.map(([href, title]) => (
            <Link
              prefetch={false}
              href={href}
              key={href}
              aria-current={href === '/tools-and-research' ? 'page' : undefined}
              aria-label={title}
              className="group flex items-center text-[18px] font-medium aria-[current=page]:font-bold"
            >
              {[...title].map((letter, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="relative inline-flex h-[1.2em] w-[1ch] items-center justify-center before:absolute before:inset-0 before:bg-[#fafafa] before:opacity-0 motion-safe:group-hover:before:animate-[map-blip_.26s_ease-in-out_var(--delay)_both]"
                  style={{ '--delay': i * 28 + 'ms' } as React.CSSProperties}
                >
                  <i className="relative z-1 text-[#fafafa]/70 not-italic transition-colors duration-200 group-hover:text-[#fafafa] group-aria-[current=page]:text-[#fafafa]">
                    {letter === ' ' ? '\u00a0' : letter}
                  </i>
                </span>
              ))}
            </Link>
          ))}
        </div>
        <a
          href={CALENDAR_LINK}
          target="_blank"
          rel="noopener"
          className="hidden items-center border-r px-8 text-[20px] font-semibold transition-colors hover:bg-[#fafafa] hover:text-[#0a0a0a] lg:flex"
        >
          Talk to Us
        </a>
        <Telegram />
        <button
          ref={button}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="map-menu"
          onClick={() => setOpen(!open)}
          className="group ml-auto flex h-full flex-col items-end justify-center gap-1 border-l px-3 hover:bg-[#292929] lg:hidden [&>span]:h-[3px] [&>span]:rounded-[3px] [&>span]:bg-current [&>span]:transition-all [&>span]:duration-300"
        >
          <span className="w-6 group-aria-expanded:translate-y-[7px] group-aria-expanded:rotate-45" />
          <span className="w-3.5 origin-right group-aria-expanded:scale-x-0 group-aria-expanded:opacity-0" />
          <span className="w-6 group-aria-expanded:-translate-y-[7px] group-aria-expanded:-rotate-45" />
        </button>
        <div
          id="map-menu"
          inert={!open}
          aria-hidden={!open}
          onClick={() => setOpen(false)}
          className="absolute -inset-x-px top-full max-h-[360px] overflow-hidden border-x border-b bg-[#0a0a0a] [transition:max-height_.35s_ease,opacity_.25s_ease] aria-hidden:max-h-0 aria-hidden:opacity-0 lg:hidden"
        >
          <div className="mb-4 flex flex-col">
            {links.map(([href, title]) => (
              <Link
                prefetch={false}
                key={href}
                href={href}
                aria-current={
                  href === '/tools-and-research' ? 'page' : undefined
                }
                className="p-4 text-[18px] font-semibold tracking-[-.05em] text-[#fafafa]/80 transition-colors hover:bg-[#292929] hover:text-[#fafafa] aria-[current=page]:text-[#fafafa]"
              >
                {title}
              </Link>
            ))}
          </div>
          <div className="flex h-12">
            <a
              href={CALENDAR_LINK}
              target="_blank"
              rel="noopener"
              className="grid flex-1 place-items-center border border-l-0 bg-[#fafafa] text-[20px] font-bold tracking-[.1em] text-[#0a0a0a] transition-colors hover:bg-[#0a0a0a] hover:text-[#fafafa]"
            >
              Talk to Us
            </a>
            <Telegram mobile />
          </div>
        </div>
      </nav>
    </header>
  )
}
