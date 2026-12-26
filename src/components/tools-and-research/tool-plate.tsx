import { useLayoutEffect, useRef, useState } from 'react'
import { emblem, projects, type ProjectId } from '@/lib/tools-and-research'
import { Emblem, useEngraved } from './emblem'
import { createRain } from './world/rain'

function revealTitle(title: HTMLElement, delay: number) {
  const letters = Array.from(
    title.querySelectorAll<HTMLElement>('[data-letter]')
  )
  const glyphs = 'अ आ इ ई उ ऊ ए ऐ ओ औ अं अः ऋ ॠ ऌ'.split(' ')
  const start = performance.now() + delay
  const offsets = letters.map(() => Math.floor(Math.random() * glyphs.length))
  let frame = 0
  function tick(time: number) {
    letters.forEach((letter, i) => {
      const age = time - start - i * 26
      letter.style.color = age < 170 ? 'transparent' : ''
      if (age >= 0 && age < 170)
        letter.dataset.g =
          glyphs[(offsets[i] + Math.floor(age / 50)) % glyphs.length]
      else delete letter.dataset.g
    })
    if (time < start + letters.length * 26 + 170)
      frame = requestAnimationFrame(tick)
  }
  tick(performance.now())
  return () => {
    cancelAnimationFrame(frame)
    letters.forEach((l) => {
      l.style.color = ''
      delete l.dataset.g
    })
  }
}
export function ToolPlate({ id, open }: { id: ProjectId; open: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(0)
  const src = useEngraved(id, width, 4)
  const name = projects[id].name
  const wasOpen = useRef(false)
  useLayoutEffect(() => {
    const delay = wasOpen.current ? 60 : 220
    wasOpen.current = open
    if (!open) return
    const plate = ref.current!
    const token = plate.querySelector<HTMLElement>('[data-token]')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const controller = new AbortController()
    const field = createRain(plate, reduced, controller.signal)
    function build() {
      if (!plate.offsetWidth) return
      setWidth(token.offsetWidth)
      const bounds = plate.getBoundingClientRect(),
        rect = token.getBoundingClientRect()
      field.build(
        rect.left - bounds.left + rect.width / 2,
        rect.top - bounds.top + rect.height / 2
      )
    }
    build()
    window.addEventListener('resize', build, { signal: controller.signal })
    const reset = !reduced && revealTitle(plate.querySelector('h2')!, delay)
    const tilt = token.firstElementChild as HTMLElement
    if (!reduced) {
      tilt.animate(
        [
          {
            opacity: 0,
            transform:
              'rotateX(6deg) rotateY(-8deg) translateY(10px) scale(.96)',
          },
          { opacity: 1, transform: 'rotateX(6deg) rotateY(-8deg)' },
        ],
        {
          duration: 520,
          delay: delay - 20,
          easing: 'cubic-bezier(.2,.7,.2,1)',
          fill: 'backwards',
        }
      )
      token.addEventListener(
        'pointermove',
        (event) => {
          const rect = token.getBoundingClientRect()
          const x = (event.clientX - rect.left) / rect.width,
            y = (event.clientY - rect.top) / rect.height
          tilt.style.setProperty('--ry', (x - 0.5) * 36 + 'deg')
          tilt.style.setProperty('--rx', (0.5 - y) * 28 + 'deg')
          tilt.style.setProperty('--lx', x * 100 + '%')
          tilt.style.setProperty('--ly', y * 100 + '%')
        },
        { signal: controller.signal }
      )
      token.addEventListener(
        'pointerleave',
        () =>
          ['--rx', '--ry', '--lx', '--ly'].forEach((k) =>
            tilt.style.removeProperty(k)
          ),
        { signal: controller.signal }
      )
    }
    return () => {
      controller.abort()
      if (reset) reset()
    }
  }, [id, open])
  return (
    <header
      ref={ref}
      className="relative flex shrink-0 flex-col items-center gap-[clamp(16px,2.2vh,24px)] overflow-hidden border-b px-(--px) pt-[clamp(22px,3.4vh,36px)] pb-[clamp(20px,3vh,30px)]"
    >
      <canvas
        aria-hidden
        className="field pointer-events-none absolute inset-0 size-full"
      />
      <div
        data-token
        className="group relative z-1 size-[clamp(112px,19vh,200px)] animate-[map-bob_6.5s_ease-in-out_infinite] cursor-default perspective-[560px] [@media(max-height:960px)]:size-[clamp(104px,16vh,150px)]"
      >
        <div className="relative size-full [transform:rotateX(var(--rx,6deg))_rotateY(var(--ry,-8deg))] transition-[transform] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] transform-3d motion-safe:group-hover:duration-160 [&>img]:absolute [&>img]:inset-0 [&>img]:size-full">
          {[
            '-translate-z-[6px] brightness-14! drop-shadow-[0_12px_14px_#000b]',
            '-translate-z-[4.8px]',
            '-translate-z-[3.6px]',
            '-translate-z-[2.4px]',
            '-translate-z-[1.2px] brightness-50!',
          ].map((layer) => (
            <Emblem
              key={layer}
              src={src}
              className={layer + ' brightness-32'}
            />
          ))}
          <Emblem
            src={src}
            className="transition-[filter] duration-350 motion-safe:group-hover:brightness-122 motion-safe:group-hover:contrast-105"
          />
          <span
            style={{
              mask: 'url(' + emblem(id) + ') center / contain no-repeat',
            }}
            className="pointer-events-none absolute inset-0 translate-z-[.4px] bg-[radial-gradient(circle_at_var(--lx,50%)_var(--ly,40%),#fffffff2,#ffffff40_26%,transparent_52%)] opacity-0 mix-blend-screen transition-opacity duration-350 motion-safe:group-hover:opacity-75"
          />
        </div>
      </div>
      <h2
        aria-label={name}
        className="font-instrumental relative z-1 max-w-full min-w-[68%] bg-[#191919] px-[.62em] pt-[.26em] pb-[.32em] text-center text-[length:calc(var(--fs)*2.5)] leading-[1.08] tracking-[-.005em] text-balance text-[#f2f2f2] [@media(max-height:960px)]:text-[length:calc(var(--fs)*2.15)]"
      >
        <span aria-hidden>
          {name.split(' ').map((word, i) => (
            <span key={word}>
              {i > 0 && ' '}
              <span className="whitespace-nowrap">
                {[...word].map((letter, index) => (
                  <span
                    data-letter
                    key={index}
                    className="relative after:inset-x-[-.03em] after:top-[.14em] after:bottom-[.04em] after:place-items-center after:[font-family:Kohinoor_Devanagari,Noto_Sans_Devanagari,Devanagari_Sangam_MN,sans-serif] after:text-[.46em] after:leading-none after:text-[#0a0a0a] data-g:after:absolute data-g:after:grid data-g:after:bg-[#fafafa] data-g:after:content-[attr(data-g)]"
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </span>
      </h2>
    </header>
  )
}
