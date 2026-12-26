const glyphFont =
  '"Kohinoor Devanagari", "Noto Sans Devanagari", "Devanagari Sangam MN", sans-serif'
const glyphs =
  'अ आ इ ई उ ऊ ऋ ए ऐ ओ औ क ख ग घ च छ ज झ ट ठ ड ढ त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ ० १ २ ३ ४ ५ ६ ७ ८ ९'.split(
    ' '
  )
export function createRain(plate, reduced, signal) {
  const canvas = plate.querySelector('canvas.field')
  const context = canvas.getContext('2d')
  let width = 0
  let height = 0
  let scale = 1
  let backdrop = null
  let drops = []
  let frame = 0
  let until = 0
  let last = 0
  const randomGlyph = () => glyphs[(Math.random() * glyphs.length) | 0]
  const cell = 15
  function build(centerX, centerY) {
    const rect = plate.getBoundingClientRect()
    scale = Math.min(2, devicePixelRatio || 1)
    width = Math.max(1, Math.round(rect.width * scale))
    height = Math.max(1, Math.round(rect.height * scale))
    canvas.width = width
    canvas.height = height
    const pixels = new ImageData(width, height)
    const data = pixels.data
    const pitch = Math.max(5, Math.round(5 * scale))
    const grooves = Array.from({ length: pitch }, (V, K) =>
      Math.cos((2 * Math.PI * (K + 0.5)) / pitch)
    )
    const cx = centerX * scale
    const cy = centerY * scale
    const radiusX = width * 0.42
    const radiusY = height * 0.55
    const falloff = new Float32Array(width)
    const light = new Float32Array(width)
    for (let V = 0; V < width; V++) {
      const K = (V - cx) / radiusX
      falloff[V] = Math.exp(-K * K * 1.4)
      light[V] = 1 + 0.95 * grooves[V % pitch]
    }
    for (let V = 0; V < height; V++) {
      const K = (V - cy) / radiusY
      const et = 0.15 * Math.exp(-K * K * 1.4)
      for (let nt = 0, J = V * width * 4; nt < width; nt++, J += 4) {
        const st = 8 + Math.max(0, (0.05 + et * falloff[nt]) * light[nt]) * 235
        data[J] = data[J + 1] = data[J + 2] = st
        data[J + 3] = 255
      }
    }
    const background = document.createElement('canvas')
    background.width = width
    background.height = height
    background.getContext('2d').putImageData(pixels, 0, 0)
    backdrop = background
    paint()
  }
  const newDrop = (E) => {
    const x = 2 + ((Math.random() * 3) | 0)
    const M = Math.ceil(width / (cell * scale))
    return {
      col: (Math.random() * M) | 0,
      y: E
        ? -Math.random() * (height / (cell * scale)) * 0.6
        : -x - Math.random() * 6,
      len: x,
      v: 0.14 + Math.random() * 0.41,
      b: 1 - Math.random() * 0.6,
      g: Array.from({ length: x }, randomGlyph),
    }
  }
  function paint() {
    context.clearRect(0, 0, width, height)
    if (backdrop) context.drawImage(backdrop, 0, 0)
    if (!drops.length) return
    const size = cell * scale
    context.font = `${size}px ${glyphFont}`
    context.textBaseline = 'top'
    context.textAlign = 'left'
    for (const x of drops) {
      const M = Math.floor(x.y)
      for (let R = 0; R < x.len; R++) {
        const P = 0.62 * x.b * Math.pow(0.62, R)
        if (P < 0.02) break
        context.fillStyle = `rgba(250,250,250,${P.toFixed(3)})`
        context.fillText(x.g[R], x.col * size, (M - R) * size)
      }
    }
  }
  function tick(time) {
    frame = 0
    const delta = Math.min(3, (time - last) / 33)
    last = time
    const rows = height / (cell * scale)
    for (let R = drops.length - 1; R >= 0; R--) {
      const P = drops[R]
      P.y += P.v * delta
      for (let S = 0; S < P.len; S++)
        if (Math.random() < (S ? 0.3 : 0.6) * delta * 0.5)
          P.g[S] = randomGlyph()
      if (P.y - P.len > rows)
        if (time < until) drops[R] = newDrop(false)
        else drops.splice(R, 1)
    }
    paint()
    if (drops.length) frame = requestAnimationFrame(tick)
  }
  if (!reduced)
    plate.addEventListener(
      'pointerenter',
      (E) => {
        if (E.target.closest?.('[data-token]')) return
        const x = performance.now()
        if (x < until) return
        until = x + 850
        const M = Math.round((width / (cell * scale)) * 0.55)
        for (let R = 0; R < M; R++) drops.push(newDrop(true))
        last = x
        if (!frame) frame = requestAnimationFrame(tick)
      },
      { signal }
    )
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), {
    once: true,
  })
  return {
    build,
    stop() {
      drops = []
      until = 0
      paint()
    },
  }
}
