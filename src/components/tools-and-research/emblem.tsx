import { useEffect, useState } from 'react'
import { emblem, type ProjectId } from '@/lib/tools-and-research'
import Image from 'next/image'

// Draw at display resolution so the grooves stay sharp at fractional DPRs.
const cache = new Map<string, Promise<string>>()
function engrave(src: string, size: number, pitch: number) {
  const key = [src, size, pitch].join(':')
  const hit = cache.get(key)
  if (hit) return hit
  const image = new window.Image()
  image.src = src
  const result = image
    .decode()
    .then(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      const scale =
        (size * 0.96) / Math.max(image.naturalWidth, image.naturalHeight)
      const w = image.naturalWidth * scale,
        h = image.naturalHeight * scale
      ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h)
      const pixels = ctx.getImageData(0, 0, size, size),
        data = pixels.data
      const stride = Math.max(3, pitch)
      const grooves = Array.from(
        { length: stride },
        (_, i) => 1 + 0.92 * Math.cos((2 * Math.PI * (i + 0.5)) / stride)
      )
      for (let x = 0; x < size; x++)
        for (let i = x * 4; i < data.length; i += size * 4) {
          if (!data[i + 3]) continue
          const lum = Math.min(
            1,
            ((0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) /
              255) *
              1.3
          )
          data[i] =
            data[i + 1] =
            data[i + 2] =
              14 + Math.min(1, lum * grooves[x % stride]) * 230
        }
      ctx.putImageData(pixels, 0, 0)
      return canvas.toDataURL()
    })
    .catch(() => src)
  if (cache.size >= 24) cache.delete(cache.keys().next().value!)
  cache.set(key, result)
  return result
}
export function useEngraved(id: ProjectId | null, width: number, pitch = 3) {
  const [result, setResult] = useState<{ src: string; url: string }>()
  const src = id ? emblem(id) : ''
  useEffect(() => {
    if (!width || !src) return
    let active = true
    const ratio = Math.min(2, devicePixelRatio || 1)
    engrave(src, Math.round(width * ratio), Math.round(pitch * ratio)).then(
      (url) => {
        if (active) setResult({ src, url })
      }
    )
    return () => {
      active = false
    }
  }, [src, width, pitch])
  return result?.src === src ? result.url : src
}
export function Emblem({ src, className }: { src: string; className: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={400}
      height={400}
      unoptimized
      draggable={false}
      loading="eager"
      className={className}
    />
  )
}
export function FloatingEmblem({
  id,
  index,
}: {
  id: ProjectId
  index: number
}) {
  const src = useEngraved(id, 74)
  return (
    <span
      aria-hidden
      className="float relative block h-[5.2em] w-[4.6em] text-[16px] transition-[transform] duration-450 ease-[cubic-bezier(.22,.75,.2,1)] perspective-[380px] group-[.hov]:[transform:translateY(-4px)_scale(1.06)] group-[.on]:[transform:translateY(-4px)_scale(1.06)] max-[901px]:text-[12px]"
      style={
        { '--delay': (-index * 1.37).toFixed(2) + 's' } as React.CSSProperties
      }
    >
      <span className="absolute top-0 left-0 size-[4.6em] transform-3d motion-safe:animate-[map-drift_6.4s_ease-in-out_var(--delay)_infinite] [&>img]:absolute [&>img]:inset-0 [&>img]:size-full">
        {[
          '[transform:translateZ(-4.5px)]',
          '[transform:translateZ(-3.4px)]',
          '[transform:translateZ(-2.3px)]',
          '[transform:translateZ(-1.1px)] [filter:grayscale(1)_brightness(.6)]!',
        ].map((style) => (
          <Emblem
            key={style}
            src={src}
            className={'[filter:grayscale(1)_brightness(.42)] ' + style}
          />
        ))}
        <Emblem
          src={src}
          className="[filter:grayscale(1)_brightness(1.12)_contrast(1.08)_drop-shadow(0_0_.7px_#0e0e0ef2)_drop-shadow(0_0_.7px_#0e0e0ecc)_drop-shadow(0_2px_3px_#0e0e0e59)] transition-[filter] duration-350 group-[.cue]:animate-[map-cue_1.8s_ease-in-out_infinite] group-[:is(.hov,.on)]:[filter:grayscale(1)_brightness(1.28)_contrast(1.08)_drop-shadow(0_0_.7px_#0e0e0ef2)_drop-shadow(0_0_.7px_#0e0e0ecc)_drop-shadow(0_0_9px_#fff9)]"
        />
        <span className="bg-[linear-gradient(105deg,transparent_38%,#ffffffd1_50%,transparent_62%)] group-[.hov]:animate-[map-glint_1.2s_cubic-bezier(.3,.6,.3,1)]" />
      </span>
      <Emblem
        src={src}
        className="absolute bottom-0 left-[20%] h-[.75em] w-3/5 opacity-34 [filter:brightness(0)_blur(2.5px)] motion-safe:animate-[map-drift-shadow_6.4s_ease-in-out_var(--delay)_infinite]"
      />
    </span>
  )
}
