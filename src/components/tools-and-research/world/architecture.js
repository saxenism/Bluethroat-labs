import {
  Vector3,
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  Shape,
  Vector2,
  ExtrudeGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
} from 'three'
import { transform, mergeParts } from './models'
import { inkMaterial } from './materials'
const colors = {
  stone: '#efe6cd',
  stone2: '#ddd0b0',
  roof: '#8f7b61',
  roofDark: '#5e4f3e',
  wood: '#a88a63',
  woodDark: '#6a5644',
  ink: '#3e352c',
  red: '#b4412d',
  paper: '#f3ead4',
  iron: '#5a5047',
  canvas: '#efe5cc',
  blue: '#2f56b0',
  granite: '#d9cfb8',
  granite2: '#c4b89c',
  tile: '#8a7560',
  thatch: '#a18a64',
  ele: '#8b867c',
  eleD: '#6f6a61',
  ivory: '#f6f0e0',
  gold: '#d8b24a',
}
const vector = (x, y, z) => new Vector3(x, y, z)
const box = (width, height, depth) => new BoxGeometry(width, height, depth)
const cylinder = (top, bottom, height, segments = 10) =>
  new CylinderGeometry(top, bottom, height, segments)
const cone = (radius, height, segments = 10) =>
  new ConeGeometry(radius, height, segments)
const sphere = (radius, columns = 10, rows = 8) =>
  new SphereGeometry(radius, columns, rows)
function gabledRoof(width, depth, height) {
  const i = new Shape([
    new Vector2(-depth / 2, 0),
    new Vector2(depth / 2, 0),
    new Vector2(0, height),
  ])
  const s = new ExtrudeGeometry(i, { depth: width, bevelEnabled: false })
  s.translate(0, 0, -width / 2)
  s.rotateY(Math.PI / 2)
  return s
}
function hipRoof(width, depth, height) {
  const i = Math.max(width - depth, 0) / 2
  const s = width / 2
  const o = depth / 2
  const r = [
    [-s, 0, o],
    [s, 0, o],
    [i, height, 0],
    [-s, 0, o],
    [i, height, 0],
    [-i, height, 0],
    [s, 0, -o],
    [-s, 0, -o],
    [-i, height, 0],
    [s, 0, -o],
    [-i, height, 0],
    [i, height, 0],
    [s, 0, o],
    [s, 0, -o],
    [i, height, 0],
    [-s, 0, -o],
    [-s, 0, o],
    [-i, height, 0],
  ]
  const a = new BufferGeometry()
  a.setAttribute('position', new Float32BufferAttribute(r.flat(), 3))
  a.computeVertexNormals()
  return a
}
const dome = (radius, height = radius, segments = 12) =>
  new SphereGeometry(radius, segments, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(
    1,
    height / radius,
    1
  )
function addFinial(parts, e, n, i, s = 1, o = colors.roofDark, r = null) {
  const a = (c) => (r ? r.clone().multiply(c) : c)
  parts.push([
    sphere(0.34 * s, 8, 6),
    o,
    a(transform(e, n + 0.3 * s, i, 0, 0, 0, 1, 0.8, 1)),
  ])
  parts.push([cone(0.16 * s, 0.55 * s, 6), o, a(transform(e, n + 0.78 * s, i))])
}
function addHouse(
  parts,
  e,
  n,
  i,
  s = 4,
  o = 3,
  r = 2.6,
  a = 2,
  c = colors.stone,
  l = colors.roof,
  u = false
) {
  const d = transform(e, 0, n, 0, i, 0)
  parts.push([
    box(s, r + 2, o),
    c,
    d.clone().multiply(transform(0, r / 2 - 1, 0)),
  ])
  parts.push([
    hipRoof(s + 1, o + 1.1, a * 0.8),
    l,
    d.clone().multiply(transform(0, r, 0)),
  ])
  parts.push([
    box(0.9, 1.5, 0.12),
    colors.ink,
    d.clone().multiply(transform(0, 0.75, o / 2 + 0.04)),
  ])
  if (u) {
    parts.push([
      box(s * 0.9, 0.45, 1.5),
      colors.stone2,
      d.clone().multiply(transform(0, 0.22, o / 2 + 0.75)),
    ])
    for (const f of [-0.42, 0, 0.42])
      parts.push([
        box(0.2, r - 0.4, 0.2),
        colors.woodDark,
        d.clone().multiply(transform(f * s, (r - 0.4) / 2 + 0.4, o / 2 + 1.25)),
      ])
    parts.push([
      box(s * 0.98, 0.14, 1.9),
      l,
      d.clone().multiply(transform(0, r - 0.05, o / 2 + 0.95, -0.22, 0, 0)),
    ])
  }
}
function addTower(
  parts,
  e,
  n,
  i,
  s,
  {
    roof: o = true,
    roofColor: r = colors.roof,
    color: a = colors.stone,
    base: c = 0,
    merlons: l = !o,
    roofH: u = i * 1.4,
  } = {}
) {
  parts.push([
    cylinder(i, i * 1.2, s + 3, 14),
    a,
    transform(e, c + (s - 3) / 2, n),
  ])
  parts.push([
    cylinder(i * 1.1, i * 1.1, 0.5, 14),
    a,
    transform(e, c + s - 0.6, n),
  ])
  parts.push([
    cylinder(i * 1.24, i * 1.24, 0.3, 14),
    colors.stone2,
    transform(e, c + s * 0.55, n),
  ])
  if (o === 'stepped') {
    for (let d = 0; d < 3; d++) {
      const f = i * (1.5 - d * 0.38)
      parts.push([
        box(f, i * 0.55, f),
        d % 2 ? a : colors.stone2,
        transform(e, c + s + i * 0.28 + d * i * 0.55, n, 0, Math.PI / 4, 0),
      ])
    }
    parts.push([
      dome(i * 0.5, i * 0.62, 8),
      r,
      transform(e, c + s + i * 1.65, n),
    ])
    addFinial(parts, e, c + s + i * 2.25, n, i * 0.45, r)
  } else if (o) {
    const d = u * 0.62
    for (let g = 0; g < 6; g++) {
      const v = (g / 6) * Math.PI * 2
      parts.push([
        box(0.28, d, 0.28),
        a,
        transform(
          e + Math.cos(v) * i * 0.72,
          c + s + d / 2,
          n + Math.sin(v) * i * 0.72
        ),
      ])
    }
    parts.push([
      cylinder(i * 1.08, i * 0.9, 0.35, 14),
      a,
      transform(e, c + s + d + 0.12, n),
    ])
    parts.push([
      dome(i * 0.82, i * 0.95, 12),
      r,
      transform(e, c + s + d + 0.25, n),
    ])
    addFinial(
      parts,
      e,
      c + s + d + 0.2 + i * 0.95,
      n,
      Math.max(0.6, i * 0.35),
      r
    )
  }
  if (l) {
    const d = Math.max(6, Math.round(i * 2.4))
    for (let f = 0; f < d; f++) {
      const g = (f / d) * Math.PI * 2
      addBlock(
        parts,
        e + Math.cos(g) * i * 1.05,
        c + s,
        n + Math.sin(g) * i * 1.05,
        -g,
        a
      )
    }
  }
  for (let d = 0; d < 3; d++) {
    const f = d * 2.1 + 0.4
    parts.push([
      box(0.18, 1.1, 0.2),
      colors.ink,
      transform(
        e + Math.cos(f) * i * 1.03,
        c + s * (0.35 + d * 0.18),
        n + Math.sin(f) * i * 1.03,
        0,
        -f,
        0
      ),
    ])
  }
}
function addBlock(parts, e, n, i, s, o = colors.stone) {
  parts.push([box(0.6, 0.55, 0.36), o, transform(e, n + 0.27, i, 0, s, 0)])
  parts.push([
    cone(0.36, 0.5, 4),
    o,
    transform(e, n + 0.79, i, 0, s + Math.PI / 4, 0),
  ])
}
function addSteps(
  parts,
  e,
  n,
  i,
  s = 1.6,
  { color: o = colors.stone, merlons: r = true, base: a = 0, baseB: c = a } = {}
) {
  const l = n[0] - e[0]
  const u = n[1] - e[1]
  const d = Math.hypot(l, u)
  const f = Math.atan2(u, l)
  const g = (e[0] + n[0]) / 2
  const v = (e[1] + n[1]) / 2
  const y = (a + c) / 2
  const m = Math.min(a, c) - 3
  const p = y + i
  parts.push([
    box(d + 0.2, p - m, s),
    o,
    transform(g, (p + m) / 2, v, 0, -f, 0),
  ])
  if (r) {
    const E = Math.floor(d / 1.25)
    for (let x = 0; x < E; x++) {
      const M = (x + 0.5) / E
      for (const R of [-1, 1]) {
        if (R < 0 && x % 2) continue
        addBlock(
          parts,
          e[0] + l * M + Math.sin(f) * R * -s * 0.42,
          p,
          e[1] + u * M + Math.cos(f) * R * s * 0.42,
          -f,
          o
        )
      }
    }
  }
}
function addTempleTower(
  parts,
  e,
  {
    w: n = 14,
    d: i = 9,
    bh: s = 9,
    tiers: o = 5,
    th: r = 3.2,
    color: a = colors.granite,
    color2: c = colors.stone,
    crown: l = colors.roofDark,
    doorway: u = true,
    finished: d = o,
  } = {}
) {
  const f = (M, R, P) => parts.push([M, R, e.clone().multiply(P)])
  f(box(n + 1.2, 0.9, i + 1.2), a, transform(0, 0.15, 0))
  f(box(n, s + 2, i), a, transform(0, s / 2 - 1, 0))
  f(box(n + 0.7, 0.5, i + 0.7), c, transform(0, s * 0.5, 0))
  f(box(n + 0.9, 0.6, i + 0.9), c, transform(0, s, 0))
  if (u)
    f(box(n * 0.26, s * 0.72, i + 0.12), colors.ink, transform(0, s * 0.36, 0))
  for (const M of [-1, 1])
    for (let R = 0; R < 6; R++) {
      const P = -n / 2 + 0.6 + R * ((n - 1.2) / 5)
      if (Math.abs(P) < n * 0.17) continue
      f(
        box(0.32, s * 0.82, 0.22),
        c,
        transform(P, s * 0.45, M * (i / 2 + 0.08))
      )
    }
  let g = s + 0.3
  let v = n
  let y = i
  for (let M = 0; M < Math.min(o, d); M++) {
    v = n * (0.9 - 0.52 * (M / o))
    y = i * (0.86 - 0.36 * (M / o))
    f(box(v, r * 0.8, y), M % 2 ? c : a, transform(0, g + r * 0.4, 0))
    f(box(v + 0.6, 0.32, y + 0.6), c, transform(0, g + r * 0.86, 0))
    const R = Math.max(2, Math.floor(v / 2.3))
    for (const P of [-1, 1])
      for (let S = 0; S < R; S++) {
        const F = -v / 2 + (S + 0.5) * (v / R)
        f(
          box(0.62, r * 0.44, 0.16),
          colors.ink,
          transform(F, g + r * 0.4, P * (y / 2 + 0.03))
        )
      }
    for (const P of [-1, 1])
      for (const S of [-1, 1]) {
        f(
          box(0.9, 0.75, 0.9),
          a,
          transform(P * (v / 2 - 0.35), g + r + 0.32, S * (y / 2 - 0.35))
        )
        f(
          dome(0.42, 0.45, 6),
          l,
          transform(P * (v / 2 - 0.35), g + r + 0.7, S * (y / 2 - 0.35))
        )
      }
    g += r
  }
  if (d < o) return { top: g }
  const m = v * 0.86
  const p = y * 0.42
  const E = new CylinderGeometry(p, p, m, 14, 1, false, 0, Math.PI)
  E.rotateZ(Math.PI / 2)
  f(E, l, transform(0, g + 0.5, 0, 0, 0, 0, 1, 1.25, 1))
  for (const M of [-1, 1])
    f(
      box(0.3, p * 1.4, y * 0.75),
      l,
      transform(M * (m / 2 + 0.1), g + 0.5 + p * 0.45, 0)
    )
  const x = Math.max(3, Math.round(m / 2.2) | 1)
  for (let M = 0; M < x; M++)
    addFinial(
      parts,
      -m / 2 + 0.5 + (M * (m - 1)) / (x - 1),
      g + 0.4 + p * 1.22,
      0,
      1.1,
      colors.gold,
      e
    )
  return { top: g + p * 1.25 + 1.4 }
}
function addShrine(
  parts,
  e,
  {
    s: n = 12,
    bh: i = 10,
    tiers: s = 9,
    th: o = 2.3,
    color: r = colors.granite,
    color2: a = colors.stone,
    crown: c = colors.roofDark,
  } = {}
) {
  const l = (f, g, v) => parts.push([f, g, e.clone().multiply(v)])
  l(box(n + 3, 1.4, n + 3), a, transform(0, 0.3, 0))
  l(box(n, i + 2, n), r, transform(0, i / 2 - 0.6, 0))
  l(box(n + 0.8, 0.55, n + 0.8), a, transform(0, i * 0.5, 0))
  l(box(n + 1, 0.6, n + 1), a, transform(0, i, 0))
  for (let f = 0; f < 4; f++) {
    const g = transform(0, 0, 0, 0, (f * Math.PI) / 2, 0)
    for (let v = 0; v < 5; v++) {
      const y = -n / 2 + 1 + v * ((n - 2) / 4)
      l(
        box(0.4, i * 0.4, 0.25),
        a,
        g.clone().multiply(transform(y, i * 0.25, n / 2 + 0.1))
      )
      l(
        box(0.4, i * 0.4, 0.25),
        a,
        g.clone().multiply(transform(y, i * 0.75, n / 2 + 0.1))
      )
      if (v % 2) {
        l(
          box(0.9, i * 0.26, 0.14),
          colors.ink,
          g.clone().multiply(transform(y, i * 0.25, n / 2 + 0.06))
        )
        l(
          box(0.9, i * 0.26, 0.14),
          colors.ink,
          g.clone().multiply(transform(y, i * 0.75, n / 2 + 0.06))
        )
      }
    }
  }
  let u = i + 0.3
  let d = n
  for (let f = 0; f < s; f++) {
    d = n * (0.94 - 0.64 * (f / s))
    l(box(d, o * 0.78, d), f % 2 ? a : r, transform(0, u + o * 0.39, 0))
    l(box(d + 0.5, 0.28, d + 0.5), a, transform(0, u + o * 0.84, 0))
    const g = Math.max(1, Math.round(d / 3.2))
    for (let v = 0; v < 4; v++) {
      const y = transform(0, 0, 0, 0, (v * Math.PI) / 2, 0)
      for (let m = 0; m <= g; m++) {
        const p = -d / 2 + 0.3 + (m * (d - 0.6)) / g
        l(
          box(0.78, 0.62, 0.78),
          r,
          y.clone().multiply(transform(p, u + o + 0.28, d / 2 - 0.35))
        )
        if (m > 0 && m < g)
          l(
            box(0.5, o * 0.38, 0.14),
            colors.ink,
            y.clone().multiply(transform(p, u + o * 0.4, d / 2 + 0.03))
          )
      }
    }
    u += o
  }
  l(cylinder(d * 0.34, d * 0.38, 1.6, 8), r, transform(0, u + 0.8, 0))
  l(
    new SphereGeometry(d * 0.62, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62),
    c,
    transform(0, u + 1.3, 0, 0, Math.PI / 8, 0, 1, 1.1, 1)
  )
  addFinial(parts, 0, u + 1.3 + d * 0.62 * 0.95, 0, 2, colors.gold, e)
  return { top: u + d * 0.68 + 3 }
}
function addPavilion(
  parts,
  e,
  {
    w: n = 12,
    d: i = 8,
    h: s = 4,
    cols: o = 6,
    rows: r = 4,
    color: a = colors.granite,
    color2: c = colors.stone2,
    crown: l = colors.roofDark,
    full: u = false,
    parapet: d = true,
  } = {}
) {
  const f = (g, v, y) => parts.push([g, v, e.clone().multiply(y)])
  f(box(n + 1.2, 1.1, i + 1.2), c, transform(0, 0.25, 0))
  for (let g = 0; g < 3; g++)
    f(
      box(n * 0.3, 0.35, 0.6),
      c,
      transform(0, 0.18 + g * 0.32, i / 2 + 0.6 + (2 - g) * 0.55 - 0.3)
    )
  for (let g = 0; g < o; g++)
    for (let v = 0; v < r; v++) {
      if (!u && g > 0 && g < o - 1 && v > 0 && v < r - 1 && (g + v) % 2)
        continue
      const y = -n / 2 + 0.5 + (g * (n - 1)) / (o - 1)
      const m = -i / 2 + 0.5 + (v * (i - 1)) / (r - 1)
      f(box(0.5, s, 0.5), a, transform(y, 0.8 + s / 2, m))
      f(box(0.8, 0.3, 0.8), c, transform(y, 0.8 + s - 0.1, m))
    }
  f(box(n + 1.4, 0.55, i + 1.4), a, transform(0, 0.8 + s + 0.25, 0))
  f(box(n + 2, 0.18, i + 2), c, transform(0, 0.8 + s + 0.05, 0, 0, 0, 0))
  if (d)
    for (const g of [-1, 1]) {
      for (let v = 0; v <= Math.round(n / 1.6); v++)
        addFinial(
          parts,
          -n / 2 + (v * n) / Math.round(n / 1.6),
          0.8 + s + 0.5,
          g * (i / 2 + 0.4),
          0.7,
          l,
          e
        )
      for (let v = 1; v < Math.round(i / 1.6); v++)
        addFinial(
          parts,
          g * (n / 2 + 0.4),
          0.8 + s + 0.5,
          -i / 2 + (v * i) / Math.round(i / 1.6),
          0.7,
          l,
          e
        )
    }
  return { top: 0.8 + s + 0.55 }
}
function addSpire(
  parts,
  e,
  {
    r: n = 1.6,
    h: i = 2.2,
    n: s = 4,
    color: o = colors.stone,
    crown: r = colors.roof,
  } = {}
) {
  const a = (c, l, u) => parts.push([c, l, e.clone().multiply(u)])
  a(box(n * 2.1, 0.3, n * 2.1), o, transform(0, 0.15, 0))
  for (let c = 0; c < s; c++) {
    const l = (c / s) * Math.PI * 2 + Math.PI / s
    a(
      box(0.22, i, 0.22),
      o,
      transform(Math.cos(l) * n * 0.8, 0.3 + i / 2, Math.sin(l) * n * 0.8)
    )
  }
  a(box(n * 2.4, 0.16, n * 2.4), o, transform(0, 0.3 + i, 0))
  a(dome(n * 0.92, n * 0.95, 10), r, transform(0, 0.38 + i, 0))
  addFinial(parts, 0, 0.3 + i + n * 0.95, 0, n * 0.45, r, e)
}
function buildModel(parts, { hatch = 1, shadow = true } = {}) {
  const i = new Mesh(
    mergeParts(parts),
    inkMaterial(null, { vertexColors: true, hatch })
  )
  i.castShadow = shadow
  i.receiveShadow = true
  return i
}
export {
  colors,
  vector,
  cylinder,
  sphere,
  cone,
  box,
  dome,
  addFinial,
  hipRoof,
  addPavilion,
  addSpire,
  buildModel,
  addTower,
  addTempleTower,
  addShrine,
  addHouse,
  addSteps,
  gabledRoof,
}
