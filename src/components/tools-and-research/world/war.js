import {
  Vector3,
  MathUtils,
  CylinderGeometry,
  Quaternion,
  Matrix4,
  TorusGeometry,
  InstancedMesh,
  InstancedBufferAttribute,
  Color,
  Mesh,
  Euler,
  SphereGeometry,
} from 'three'
import {
  groundHeight,
  worldX,
  worldZ,
  world,
  seededRandom,
  insidePolygon,
  sampleHeight,
  slope,
  sampleLayer,
  shoreDistance,
  mapX,
  mapY,
} from './world'
import { cylinder, sphere, box, colors, cone, hipRoof } from './architecture'
import { transform, simplifyParts, mergeParts, nearSite, sites } from './models'
import { elephant, cattle, Herd } from './actors'
import { inkMaterial } from './materials'
import { polygonGeometry } from './overlays'
const tau = Math.PI * 2
const vector = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const landHeight = (t, e) => Math.max(groundHeight(t, e), 0)
const groundPoint = (t, e, n = 0) =>
  vector(worldX(t), landHeight(t, e) + n, worldZ(e))
const tan = '#a08870'
const linen = '#efe6cd'
const ivory = '#f3ead8'
const umber = '#4a4035'
const wood = '#8c7a5e'
const sand = '#e3d8bd'
const canvasTan = '#bfae8c'
const leather = '#8d7458'
const bark = '#6a5644'
const straw = '#a18a64'
const darkWood = '#5a5047'
const lerp = MathUtils.lerp
const clamp = MathUtils.clamp
const smoothstep = MathUtils.smoothstep
const range = (t, e) => {
  let n = (e - t) % tau
  if (n > Math.PI) n -= tau
  if (n < -Math.PI) n += tau
  return n
}
function beam(t, e, n, i, s, o, r = [0, 0, 0, 0], a = 6) {
  const c = vector(n[0] - e[0], n[1] - e[1], n[2] - e[2])
  const l = c.length()
  const u = new CylinderGeometry(s, i, l, a, 1)
  const d = new Quaternion().setFromUnitVectors(vector(0, 1, 0), c.normalize())
  t.push([
    u,
    o,
    new Matrix4().compose(
      vector((e[0] + n[0]) / 2, (e[1] + n[1]) / 2, (e[2] + n[2]) / 2),
      d,
      vector(1, 1, 1)
    ),
    r,
  ])
}
function addPart(t, e, n, i, s = 1, o = ivory, r = true) {
  t.push([
    cylinder(0.18 * s, 0.26 * s, 0.75 * s, 7),
    o,
    transform(e, n + 0.38 * s, i),
    [0, 0, 0, 0],
  ])
  t.push([
    sphere(0.17 * s, 8, 6),
    tan,
    transform(e, n + 0.9 * s, i),
    [0, 0, 0, 0],
  ])
  if (r)
    t.push([
      sphere(0.22 * s, 8, 6),
      linen,
      transform(e, n + 1.05 * s, i, 0, 0, 0, 1, 0.6, 1),
      [0, 0, 0, 0],
    ])
  else
    t.push([
      sphere(0.18 * s, 8, 6),
      umber,
      transform(e - 0.03 * s, n + 0.97 * s, i, 0, 0, 0, 1, 0.7, 1),
      [0, 0, 0, 0],
    ])
  for (const a of [-1, 1])
    t.push([
      box(0.15 * s, 0.75 * s, 0.15 * s),
      o,
      transform(e + 0.1 * s, n - 0.1 * s, i + a * 0.45 * s, a * 0.55, 0, 0),
      [0, 0, 0, 0],
    ])
}
function scaledParts(t, e, n, i, s = 1) {
  const o = transform(e, n, i, 0, 0, 0, s)
  return t.map(([r, a, c, l]) => [
    r,
    a,
    o.clone().multiply(c),
    l && l[3] > 0 ? [l[0], l[1] * s + e, l[2] * s + n, l[3]] : l,
  ])
}
const recolor = (t, e) => t.map(([n, i, s, o]) => [n, e[i] ?? i, s, o])
const isTusk = ([t, e]) => t.type === 'ConeGeometry' && e === colors.ivory
function addRider(t, e = colors.paper) {
  addPart(t, 1.72, 4.42, 0, 1, e)
  beam(t, [1.95, 4.7, 0.25], [2.55, 5.25, 0.32], 0.03, 0.03, colors.woodDark)
}
function addHarness(t) {
  t.push([
    new TorusGeometry(1.12, 0.07, 4, 16),
    wood,
    transform(1.62, 3.32, 0, 0, Math.PI / 2, 0, 1, 1.08, 1.02),
    [0, 0, 0, 0],
  ])
}
function warAnimal({ kind: t = 'cow' } = {}) {
  const e = elephant({ kind: 'plain' })
  if (t === 'cow')
    return simplifyParts(
      e.filter((s) => !isTusk(s)),
      0.55
    )
  const n = e.filter((s) => !isTusk(s))
  const i = (s = 2.3, o = 0.16) => {
    for (const r of [-1, 1])
      n.push([
        cone(o, s, 6),
        colors.ivory,
        transform(
          3.3 + (s - 1.5) * 0.3,
          2.28,
          r * 0.44,
          r * -0.16,
          0,
          -Math.PI / 2 - 0.1
        ),
        [0, 0, 0, 0],
      ])
  }
  if (t === 'tusker') {
    i(2.5, 0.17)
    return simplifyParts(n, 0.6)
  }
  if (t === 'drag') {
    i(1.6, 0.13)
    n.push([
      new TorusGeometry(1.5, 0.1, 4, 18),
      bark,
      transform(1.15, 2.95, 0, 0, Math.PI / 2, 0, 1, 1.02, 1),
      [0, 0, 0, 0],
    ])
    n.push([
      box(1.5, 0.16, 2),
      '#d9ccad',
      transform(0.05, 4.32, 0),
      [0, 0, 0, 0],
    ])
    for (const s of [-1, 1])
      n.push([
        box(1.5, 0.9, 0.06),
        '#d9ccad',
        transform(0.05, 3.95, s * 1.12, s * 0.42, 0, 0),
        [0, 0, 0, 0],
      ])
    for (const s of [-1, 1]) {
      beam(n, [1.15, 2.6, s * 1.5], [-1.2, 2.3, s * 1.48], 0.06, 0.06, bark)
      beam(
        n,
        [-1.2, 2.3, s * 1.48],
        [-3.5, 1.05, s * 1.05],
        0.05,
        0.05,
        darkWood
      )
    }
    n.push([box(0.16, 0.16, 2.3), bark, transform(-3.55, 1.05, 0)])
    addHarness(n)
    addRider(n)
    return simplifyParts(n, 0.7)
  }
  if (t === 'armour' || t === 'ram') {
    const s = t === 'ram'
    i(s ? 1.3 : 1.8, 0.15)
    if (s) {
      n.push([
        sphere(1, 10, 8),
        '#d9ccad',
        transform(2.75, 3.55, 0, 0, 0, -0.25, 0.62, 1, 0.95),
        [0, 0, 0, 0],
      ])
      for (const o of [-1, 1])
        beam(n, [2.6, 4.4, o * 0.75], [1.5, 2.6, o * 1.2], 0.06, 0.06, bark)
    }
    for (const o of [-1, 1]) {
      n.push([
        box(2.7, 1.9, 0.08),
        colors.red,
        transform(0, 3.35, o * 1.47),
        [0, 0, 0, 0],
      ])
      n.push([
        box(2.75, 0.2, 0.1),
        colors.gold,
        transform(0, 2.45, o * 1.5),
        [0, 0, 0, 0],
      ])
      for (let r = 0; r < 6; r++)
        n.push([
          box(0.08, 1.7, 0.1),
          '#7c2f22',
          transform(-1.1 + r * 0.44, 3.4, o * 1.5),
          [0, 0, 0, 0],
        ])
      if (!s)
        n.push([
          cone(0.08, 1.1, 4),
          darkWood,
          transform(4.55, 2.08, o * 0.5, o * -0.16, 0, -Math.PI / 2 - 0.1),
          [0, 0, 0, 0],
        ])
    }
    if (!s)
      n.push([
        box(0.14, 1.5, 1),
        darkWood,
        transform(3.2, 3.6, 0, 0, 0, 0.3),
        [0, 0, 0, 0],
      ])
    for (let o = 0; o < 4; o++)
      n.push([
        sphere(0.1, 5, 4),
        colors.gold,
        transform(3.3 + o * 0.02, 3 + o * 0.32, 0.52),
        [0, 0, 0, 0],
      ])
    n.push([
      new TorusGeometry(0.42, 0.07, 4, 12),
      darkWood,
      transform(3.35, 2.6, 0, 0, Math.PI / 2, -0.4),
      [0, 3, 3.2, 2],
    ])
    n.push([box(2.1, 0.4, 2), colors.woodDark, transform(-0.2, 4.5, 0)])
    addRider(n, colors.paper)
    addPart(n, -0.55, 4.72, 0, 1, '#d9ccad')
    beam(n, [-0.3, 4.4, 0.45], [0.6, 8, 0.55], 0.035, 0.035, colors.woodDark)
    n.push([
      cone(0.09, 0.35, 4),
      darkWood,
      transform(0.64, 8.15, 0.55, 0, 0, -0.24),
    ])
    n.push([
      cylinder(0.45, 0.45, 0.08, 10),
      colors.red,
      transform(-0.5, 5.1, -0.45, Math.PI / 2, 0, 0),
    ])
    return simplifyParts(n, 0.7)
  }
  if (t === 'koonkie') {
    i(1.4, 0.12)
    addHarness(n)
    addRider(n, '#d9ccad')
    for (const s of [-1, 1])
      n.push([
        new TorusGeometry(0.45, 0.07, 4, 12),
        wood,
        transform(-0.2, 3.3, s * 1.45, 0, 0, 0),
        [0, 0, 0, 0],
      ])
    beam(n, [1, 2.9, 1.45], [0.6, 0.6, 1.55], 0.04, 0.04, darkWood)
    return simplifyParts(n, 0.7)
  }
  if (t === 'kids') {
    addHarness(n)
    n.push([
      box(2.4, 0.35, 2.2),
      '#e6dcc4',
      transform(-0.25, 4.32, 0),
      [0, 0, 0, 0],
    ])
    for (const s of [-1, 1])
      n.push([
        box(2.4, 0.9, 0.06),
        colors.red,
        transform(-0.25, 3.95, s * 1.12, s * 0.35, 0, 0),
        [0, 0, 0, 0],
      ])
    beam(n, [0.9, 2.6, 1.42], [0.9, 2.6, -1.42], 0.05, 0.05, wood)
    for (const [s, o, r] of [
      [0.5, 0.25, ivory],
      [-0.25, -0.2, '#d9ccad'],
      [-1, 0.2, colors.red],
    ])
      addPart(n, s, 4.5, o, 0.62, r, false)
    addRider(n)
    return simplifyParts(n, 0.7)
  }
  if (t === 'cane') {
    addHarness(n)
    for (const s of [-1, 1]) {
      for (let o = 0; o < 7; o++) {
        const r = s * (0.55 + (o % 3) * 0.17)
        const a = 4.25 + Math.floor(o / 3) * 0.17 + (o % 2) * 0.05
        beam(
          n,
          [1.3, a + 0.1, r],
          [-2.5, a - 0.25, r * 1.06],
          0.07,
          0.065,
          o % 2 ? '#b9ad8a' : '#a69a78',
          [0, 0, 0, 0],
          5
        )
      }
      n.push([
        cone(0.45, 1.3, 5),
        '#9d9476',
        transform(-3.1, 3.95, s * 0.7, 0, 0, Math.PI / 2 + 0.3, 1, 1, 0.5),
        [0, 0, 0, 0],
      ])
    }
    for (const s of [0.6, -1.3])
      n.push([
        new TorusGeometry(1, 0.05, 4, 14),
        wood,
        transform(s, 3.6, 0, 0, Math.PI / 2, 0, 1, 1.05, 1.05),
        [0, 0, 0, 0],
      ])
    addRider(n)
    return simplifyParts(n, 0.7)
  }
  return simplifyParts(e, 0.6)
}
function horse({ kind: t = 'white' } = {}) {
  const e = []
  const n = (o, r, a, c = [0, 0, 0, 0]) => e.push([o, r, a, c])
  const i = t === 'rider' ? '#8a7560' : '#e8e2d4'
  n(sphere(1, 12, 8), i, transform(0, 1.52, 0, 0, 0, 0, 0.95, 0.42, 0.36))
  n(sphere(0.42, 10, 8), i, transform(0.62, 1.55, 0, 0, 0, 0, 1, 1.05, 0.86))
  n(sphere(0.42, 10, 8), i, transform(-0.62, 1.58, 0, 0, 0, 0, 1, 1, 0.9))
  beam(e, [0.72, 1.62, 0], [1.12, 2.38, 0], 0.24, 0.15, i, [0, 0, 0, 0], 8)
  n(box(0.66, 0.25, 0.23), i, transform(1.36, 2.24, 0, 0, 0, -1))
  n(sphere(0.14, 6, 4), i, transform(1.56, 1.98, 0))
  for (const o of [-1, 1])
    n(cone(0.05, 0.2, 4), i, transform(1.13, 2.6, o * 0.08))
  beam(e, [0.68, 1.86, 0], [1.08, 2.56, 0], 0.05, 0.05, '#3e352c')
  for (const [o, r, a] of [
    [0.58, 0.16, 1],
    [0.58, -0.16, -1],
    [-0.6, 0.16, -1],
    [-0.6, -0.16, 1],
  ]) {
    n(cylinder(0.085, 0.06, 1.3, 6), i, transform(o, 0.72, r), [a, o, 1.35, 1])
    n(cylinder(0.075, 0.085, 0.12, 6), '#3e352c', transform(o, 0.06, r), [
      a,
      o,
      1.35,
      1,
    ])
  }
  n(
    cylinder(0.045, 0.09, 1, 5),
    '#3e352c',
    transform(-1.08, 1.45, 0, 0, 0, -0.55),
    [0, -0.92, 1.78, 4]
  )
  if (t === 'rider') {
    n(box(0.95, 0.06, 0.9), colors.red, transform(-0.05, 1.95, 0))
    for (const o of [-1, 1])
      n(box(0.9, 0.55, 0.05), colors.red, transform(-0.05, 1.7, o * 0.45))
    n(cylinder(0.18, 0.24, 0.72, 7), '#d9ccad', transform(-0.08, 2.35, 0))
    n(sphere(0.16, 8, 6), tan, transform(-0.05, 2.86, 0))
    n(sphere(0.21, 8, 6), linen, transform(-0.05, 3, 0, 0, 0, 0, 1, 0.6, 1))
    for (const o of [-1, 1])
      n(
        box(0.14, 0.7, 0.14),
        '#d9ccad',
        transform(0.05, 1.82, o * 0.36, o * 0.25, 0, 0)
      )
    beam(e, [-0.6, 1.9, 0.3], [2.4, 3.2, 0.35], 0.03, 0.03, colors.woodDark)
    n(cone(0.07, 0.3, 4), darkWood, transform(2.5, 3.25, 0.35, 0, 0, -1.16))
    n(
      cylinder(0.34, 0.34, 0.06, 10),
      colors.paper,
      transform(-0.05, 2.3, -0.32, Math.PI / 2, 0, 0)
    )
  }
  return e
}
const coatColors = { '#9c968b': '#5f5850', '#4a4339': '#2f2a24' }
function bull({ kind: t = 'jalli' } = {}) {
  const e = recolor(cattle({ kind: 'grey' }), coatColors)
  const n = (i, s, o, r = [0, 0, 0, 0]) => e.push([i, s, o, r])
  n(box(0.18, 0.2, 0.5), colors.red, transform(1.2, 1.86, 0))
  n(box(0.07, 0.45, 0.24), colors.red, transform(1.2, 1.6, 0.18, 0.3, 0, 0))
  if (t === 'jalli') {
    n(
      cylinder(0.2, 0.25, 0.8, 7),
      ivory,
      transform(0.3, 1.95, 0.22, 0.55, 0, -0.9)
    )
    n(sphere(0.17, 8, 6), tan, transform(0.72, 2.2, 0.3))
    n(sphere(0.19, 8, 6), umber, transform(0.7, 2.3, 0.3, 0, 0, 0, 1, 0.7, 1))
    for (const i of [-1, 1])
      n(
        box(0.6, 0.12, 0.12),
        tan,
        transform(0.6, 1.95, i * 0.18 + 0.05, 0, i * 0.6, -0.2)
      )
    n(
      box(0.14, 0.9, 0.16),
      '#d9ccad',
      transform(-0.15, 1.55, 0.45, 0.5, 0, 0.7)
    )
    n(
      box(0.14, 0.9, 0.16),
      '#d9ccad',
      transform(-0.05, 1.45, 0.25, 0.9, 0, 0.3)
    )
  }
  return e
}
function rider() {
  const t = []
  for (const e of [-1, 1])
    t.push(...scaledParts(cattle({ kind: 'bullock' }), 2.15, 0, e * 0.46, 0.9))
  t.push([
    box(1.5, 0.1, 1.1),
    colors.wood,
    transform(-0.2, 1.05, 0),
    [0, 0, 0, 0],
  ])
  for (const e of [-1, 1]) {
    t.push([
      new TorusGeometry(0.72, 0.07, 4, 16),
      colors.woodDark,
      transform(-0.3, 0.74, e * 0.68),
      [0, 0, 0, 0],
    ])
    for (let n = 0; n < 4; n++)
      t.push([
        box(0.05, 1.44, 0.05),
        colors.woodDark,
        transform(-0.3, 0.74, e * 0.68, 0, 0, (n * Math.PI) / 4),
        [0, 0, 0, 0],
      ])
  }
  beam(t, [0.4, 1, 0], [3.3, 1.42, 0], 0.06, 0.05, colors.woodDark)
  t.push([
    box(0.12, 0.12, 1.4),
    colors.woodDark,
    transform(3.25, 1.45, 0),
    [0, 0, 0, 0],
  ])
  t.push([
    cylinder(0.18, 0.25, 0.6, 7),
    colors.paper,
    transform(0.15, 1.45, 0, 0, 0, -0.5),
    [0, 0, 0, 0],
  ])
  t.push([sphere(0.16, 8, 6), tan, transform(0.38, 1.82, 0), [0, 0, 0, 0]])
  t.push([
    sphere(0.2, 8, 6),
    colors.red,
    transform(0.38, 1.95, 0, 0, 0, 0, 1, 0.6, 1),
    [0, 0, 0, 0],
  ])
  beam(t, [0.35, 1.5, 0.3], [-0.2, 3, 0.5], 0.025, 0.02, colors.woodDark)
  return t
}
class Rods {
  constructor(t, e = 64) {
    const n = new CylinderGeometry(0.5, 0.5, 1, 6, 1)
    n.translate(0, 0.5, 0)
    this.im = new InstancedMesh(n, inkMaterial(null, { hatch: 0.5 }), e)
    this.im.instanceColor = new InstancedBufferAttribute(
      new Float32Array(e * 3).fill(1),
      3
    )
    this.im.count = 0
    this.im.castShadow = false
    this.im.frustumCulled = false
    t.add(this.im)
    this.m4 = new Matrix4()
    this.q = new Quaternion()
    this.d = vector()
    this.s = vector()
    this.up = vector(0, 1, 0)
  }
  add(t = colors.woodDark) {
    const e = this.im.count++
    this.im.setColorAt(e, new Color(t))
    this.im.instanceColor.needsUpdate = true
    return e
  }
  set(t, e, n, i) {
    this.d.subVectors(n, e)
    const s = this.d.length()
    this.q.setFromUnitVectors(this.up, this.d.divideScalar(s || 1))
    this.im.setMatrixAt(t, this.m4.compose(e, this.q, this.s.set(i, s, i)))
  }
  disc(t, e, n, i) {
    this.q.identity()
    this.im.setMatrixAt(
      t,
      this.m4.compose(e, this.q, this.s.set(n * 2, i, n * 2))
    )
  }
  hide(t) {
    this.im.setMatrixAt(t, this.m4.makeScale(0, 0, 0))
  }
  flush() {
    this.im.instanceMatrix.needsUpdate = true
  }
}
class Formation {
  constructor(t) {
    this.pts = t
    this.L = [0]
    for (let e = 1; e < t.length; e++)
      this.L.push(
        this.L[e - 1] + Math.hypot(t[e][0] - t[e - 1][0], t[e][1] - t[e - 1][1])
      )
    this.total = this.L[this.L.length - 1]
  }
  at(t) {
    const { pts: e, L: n } = this
    t = clamp(t, 0, this.total)
    let i = 1
    while (i < n.length - 1 && n[i] < t) i++
    const s = (t - n[i - 1]) / (n[i] - n[i - 1] || 1)
    return [
      e[i - 1][0] + (e[i][0] - e[i - 1][0]) * s,
      e[i - 1][1] + (e[i][1] - e[i - 1][1]) * s,
      Math.atan2(e[i][1] - e[i - 1][1], e[i][0] - e[i - 1][0]),
    ]
  }
}
function laneRoute(t, e, n, i = 2) {
  const s = new Formation(world.lanes[t])
  const o = []
  for (let r = e; r <= Math.min(n, s.total); r += i) {
    const [a, c] = s.at(r)
    o.push([a, c])
  }
  return new Formation(o)
}
function spatialLookup(t, e = 16) {
  const n = new Map()
  for (const [i, s] of t) {
    const o = Math.floor(i / e) + ',' + Math.floor(s / e)
    if (!n.has(o)) n.set(o, [])
    n.get(o).push([i, s])
  }
  return (i, s, o) => {
    const r = Math.floor(i / e)
    const a = Math.floor(s / e)
    const c = Math.ceil(o / e)
    for (let l = -c; l <= c; l++)
      for (let u = -c; u <= c; u++) {
        const d = n.get(r + l + ',' + (a + u))
        if (!d) continue
        for (const [f, g] of d)
          if ((f - i) ** 2 + (g - s) ** 2 < o * o) return true
      }
    return false
  }
}
function roadPoints(t, e = 3) {
  const n = []
  for (const i of t)
    for (let s = 1; s < i.length; s++) {
      const [o, r] = i[s - 1]
      const [a, c] = i[s]
      const l = Math.max(1, Math.ceil(Math.hypot(a - o, c - r) / e))
      for (let u = 0; u < l; u++)
        n.push([o + ((a - o) * u) / l, r + ((c - r) * u) / l])
    }
  return n
}
function scatter(t, e, n, i, s = 1, o = 28, r = 0) {
  const a = seededRandom(s)
  const c = []
  for (let l = 0; l < o; l++) {
    const u = (l / o) * tau
    const d = 1 + (a() - 0.5) * 0.12 + Math.sin(u * 3 + s) * 0.04
    const f = Math.cos(u) * n * d
    const g = Math.sin(u) * i * d
    c.push([
      t + f * Math.cos(r) - g * Math.sin(r),
      e + f * Math.sin(r) + g * Math.cos(r),
    ])
  }
  return c
}
let staticParts = []
function groundPolygon(t, e, n, i = 0.34) {
  const s = polygonGeometry(e, { maxEdge: 2.6, lift: i })
  s.deleteAttribute('aEdge')
  const o = s.index.array
  for (let r = 0; r < o.length; r += 3) {
    const a = o[r]
    o[r] = o[r + 2]
    o[r + 2] = a
  }
  staticParts.push([s, n, null, i])
}
function flushParts(t) {
  if (!staticParts.length) return
  const e = inkMaterial(null, { vertexColors: true, hatch: 0.9 })
  const n = e.clone()
  n.onBeforeCompile = e.onBeforeCompile
  n.userData = { ...e.userData }
  n.polygonOffset = true
  n.polygonOffsetFactor = -3
  n.polygonOffsetUnits = -10
  n.customProgramCacheKey = e.customProgramCacheKey
  const i = new Mesh(mergeParts(staticParts.map(([s, o, r]) => [s, o, r])), n)
  i.receiveShadow = true
  i.renderOrder = 1
  t.add(i)
  staticParts = []
}
let staticMeshes = []
function appendParts(t, e) {
  for (const [n, i, s] of e) staticMeshes.push([n, i, s])
}
function flushMeshes(t) {
  const e = new Mesh(
    mergeParts(staticMeshes),
    inkMaterial(null, { vertexColors: true, hatch: 1 })
  )
  e.castShadow = true
  e.receiveShadow = true
  t.add(e)
  staticMeshes = []
}
const localTransform =
  (t, e) =>
  (n, i, s = 0, o = 0, r = 0, a = 0, c = 1, l = c, u = c) =>
    transform(
      worldX(t + n),
      landHeight(t + n, e + i) + s,
      worldZ(e + i),
      r,
      o,
      a,
      c,
      l,
      u
    )
class Walker {
  constructor(
    t,
    e,
    n,
    i,
    s,
    { rateK: o = 1.75, turn: r = 1.4, len: a = 2.6 } = {}
  ) {
    Object.assign(this, {
      herd: t,
      it: e,
      x: n,
      y: i,
      a: s,
      rateK: o,
      turn: r,
      len: a,
      v: 0,
      r0: -1,
    })
  }
  goTo(t, e, n, i, s = 0.3, o = true) {
    const r = e - this.x
    const a = n - this.y
    const c = Math.hypot(r, a)
    const l = c > s ? Math.min(i, c * 0.8) : 0
    this.v = lerp(this.v, l, 1 - Math.exp(-t * 2.5))
    if (c > Math.max(0.8, s * 2) && o)
      this.a += clamp(
        range(this.a, Math.atan2(a, r)),
        -this.turn * t,
        this.turn * t
      )
    const u = c > 2 ? 1 : 0
    this.x += (Math.cos(this.a) * u + (1 - u) * (r / (c || 1))) * this.v * t
    this.y += (Math.sin(this.a) * u + (1 - u) * (a / (c || 1))) * this.v * t
    return c
  }
  faceTo(t, e) {
    this.a += clamp(range(this.a, e), -this.turn * t, this.turn * t)
  }
  write(t = 0) {
    const e = this.it
    const n = Math.cos(this.a)
    const i = Math.sin(this.a)
    const s = this.len * e.scale
    const o = landHeight(this.x + n * s, this.y + i * s)
    const r = landHeight(this.x - n * s, this.y - i * s)
    e.p.set(
      worldX(this.x),
      ((o + r) / 2) * 0.5 + landHeight(this.x, this.y) * 0.5,
      worldZ(this.y)
    )
    e.rot = -this.a
    e.pitch = Math.atan2(o - r, 2 * s) * 0.85 + t
    const a = Math.round(this.v * this.rateK * 4) / 4
    if (a !== this.r0) {
      this.herd.rate(e, a)
      this.r0 = a
    }
    this.herd.write(e)
  }
}
function herds(context) {
  const { E: e, anim: n, clear: i } = context
  const s = seededRandom(4242)
  const o = world.lakes?.[0]
  const r = (g, v) => o && insidePolygon(g, v, o.poly)
  const a = (g, v, y) => {
    if (!o) return false
    for (const [m, p] of o.poly)
      if ((m - g) ** 2 + (p - v) ** 2 < y * y) return true
    return false
  }
  const c = (g, v, y) => {
    const m = sampleHeight(g, v)
    if (m < 0.9 || m > 30 || slope(g, v) > 0.32) return false
    if (nearSite(g, v, 5) || i(g, v)) return false
    if (r(g, v)) return false
    if (y === 'shore') return a(g, v, 7) && !a(g, v, 2.2)
    const p = (sampleLayer(1, g, v) - 128) / 4
    return p > -8 && p < 0.2
  }
  const l = [
    { cx: 1420, cy: 330, R: 32, cows: 4, calves: 1 },
    { cx: 1560, cy: 650, R: 36, cows: 5, calves: 2 },
    { cx: 800, cy: 386, R: 32, cows: 3, calves: 1 },
    { cx: 1172, cy: 338, R: 24, cows: 3, calves: 1, rule: 'shore' },
    { cx: 1000, cy: 766, R: 26, cows: 3, calves: 1 },
    { cx: 1660, cy: 822, R: 30, cows: 4, calves: 1 },
    { cx: 1662, cy: 302, R: 30, cows: 4, calves: 1 },
    { cx: 702, cy: 424, R: 28, cows: 3, calves: 1 },
    { cx: 1530, cy: 262, R: 28, tusker: true },
  ]
  const u = [
    [0, 0],
    [-4.5, 3],
    [-4, -3.2],
    [-9, 0.5],
    [-8.5, 4.6],
    [-8.8, -4.2],
  ]
  const d = []
  for (const g of l) {
    const v = []
    for (let M = -g.R; M <= g.R; M += 2.5)
      for (let R = -g.R; R <= g.R; R += 2.5) {
        if (M * M + R * R > g.R * g.R) continue
        const P = g.cx + M
        const S = g.cy + R
        if (c(P, S, g.rule)) v.push([P, S])
      }
    if (v.length < 6) {
      console.warn('herd skipped', g.cx, g.cy, v.length)
      continue
    }
    const y = (M, R, P, S) => {
      const F = Math.ceil(Math.hypot(P - M, S - R) / 2.5)
      for (let T = 1; T < F; T++) {
        const b = M + ((P - M) * T) / F
        const k = R + ((S - R) * T) / F
        if (
          sampleHeight(b, k) < 0.7 ||
          nearSite(b, k, 2) ||
          i(b, k, 9) ||
          r(b, k)
        )
          return false
      }
      return true
    }
    const [m, p] = v[Math.floor(s() * v.length)]
    const E = {
      S: g,
      cand: v,
      segOk: y,
      lead: { x: m, y: p, a: s() * tau },
      state: 'graze',
      t: s() * 20,
      dur: 10 + s() * 20,
      tx: m,
      ty: p,
      members: [],
    }
    const x = g.tusker ? 1 : g.cows
    for (let M = 0; M < x; M++) {
      const [R, P] = u[M]
      const S = e.add({
        p: vector(),
        kind: g.tusker ? 'tusker' : 'cow',
        scale: g.tusker ? 1.06 : 0.86 + s() * 0.1,
        phase: s() * 9,
      })
      const F = new Walker(e, S, m + R, p + P, E.lead.a, { len: 2.6 })
      F.slot = [R, P]
      F.jit = [0, 0]
      F.jt = s() * 8
      E.members.push(F)
    }
    for (let M = 0; M < (g.calves || 0); M++) {
      const R =
        E.members[1 + (M % Math.max(1, E.members.length - 1))] ?? E.members[0]
      const P = e.add({
        p: vector(),
        kind: 'cow',
        scale: 0.42 + s() * 0.08,
        phase: s() * 9,
      })
      const S = new Walker(e, P, R.x, R.y, R.a, {
        rateK: 3.4,
        turn: 2.4,
        len: 2.6,
      })
      S.mom = R
      S.side = M % 2 ? -1 : 1
      S.jit = [0, 0]
      S.jt = 0
      E.members.push(S)
    }
    d.push(E)
  }
  n.push((g, v) => {
    for (const y of d) {
      const m = y.lead
      y.t += g
      if (y.state === 'graze' && y.t > y.dur) {
        for (let M = 0; M < 12; M++) {
          const [R, P] = y.cand[Math.floor(s() * y.cand.length)]
          const S = Math.hypot(R - m.x, P - m.y)
          if (S > 10 && S < 45 && y.segOk(m.x, m.y, R, P)) {
            y.tx = R
            y.ty = P
            y.state = 'walk'
            y.t = 0
            break
          }
        }
        if (y.state === 'graze') {
          y.t = 0
          y.dur = 6
        }
      }
      if (y.state === 'walk') {
        const M = y.tx - m.x
        const R = y.ty - m.y
        const P = Math.hypot(M, R)
        m.a += clamp(range(m.a, Math.atan2(R, M)), -0.5 * g, 0.5 * g)
        const S = Math.min(1.15, P * 0.3)
        m.x +=
          Math.cos(m.a) * S * g * (P > 3 ? 1 : 0) + (P <= 3 ? M * g * 0.4 : 0)
        m.y +=
          Math.sin(m.a) * S * g * (P > 3 ? 1 : 0) + (P <= 3 ? R * g * 0.4 : 0)
        if (P < 1.2) {
          y.state = 'graze'
          y.t = 0
          y.dur = 18 + s() * 30
        }
      }
      const p = Math.cos(m.a)
      const E = Math.sin(m.a)
      const x = y.state === 'walk'
      for (const M of y.members) {
        M.jt -= g
        if (M.jt < 0) {
          M.jt = 5 + s() * 9
          M.jit = x ? [0, 0] : [(s() - 0.5) * 4, (s() - 0.5) * 4]
        }
        let R
        let P
        if (M.mom) {
          const S = M.mom
          const F = Math.cos(S.a)
          const T = Math.sin(S.a)
          R = S.x + F * (0.4 + M.jit[0] * 0.2) - T * 2.1 * M.side
          P = S.y + T * (0.4 + M.jit[0] * 0.2) + F * 2.1 * M.side
          if (M.goTo(g, R, P, 2.6, 0.25, true) < 0.6 && S.v < 0.1)
            M.faceTo(g, S.a + Math.sin(v * 0.2 + M.side) * 0.6)
        } else {
          const [S, F] = M.slot
          R = m.x + p * (S + M.jit[0]) - E * (F + M.jit[1])
          P = m.y + E * (S + M.jit[0]) + p * (F + M.jit[1])
          const T = M.goTo(g, R, P, x ? 1.6 : 0.6, 0.35, true)
          if (!x && T < 0.5) M.faceTo(g * 0.3, m.a + M.jit[1] * 0.25)
          for (const b of y.members)
            if (b !== M && !b.mom) {
              const k = M.x - b.x
              const _ = M.y - b.y
              const D = Math.hypot(k, _)
              if (D < 4.4 && D > 0.01) {
                M.x += (k / D) * (4.4 - D) * Math.min(1, g * 3)
                M.y += (_ / D) * (4.4 - D) * Math.min(1, g * 3)
              }
            }
        }
        M.write()
      }
    }
  })
  return d
}
function addFence(t, e, n, i, s, o = [4, 3, 2], r = 7, a = 0.42) {
  o.forEach((c, l) => {
    for (let u = 0; u < c; u++) {
      const d = (u - (c - 1) / 2) * a * 2.05
      const f = e(n, i, a + l * a * 1.75, s).multiply(
        transform(0, 0, d, 0, 0, Math.PI / 2)
      )
      t.push([
        cylinder(
          a * (0.9 + ((u * 7 + l * 3) % 4) * 0.05),
          a,
          r - ((u + l) % 3) * 0.4,
          8
        ),
        (u + l) % 2 ? leather : '#9a8164',
        f,
      ])
      t.push([
        cylinder(a * 0.75, a * 0.75, r - ((u + l) % 3) * 0.4 + 0.02, 8),
        '#d8c7a4',
        f.clone().multiply(transform(0, 0, 0, 0, 0, 0, 1, 1, 1)),
      ])
    }
  })
}
function addPosts(t, e, n, i, s, o, r, a = 2.8) {
  for (const [c, l] of [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 1],
    [0, 1],
    [1, 1],
  ])
    t.push([
      box(0.22, a, 0.22),
      colors.woodDark,
      e(n, i, a / 2, s).multiply(
        transform(c * (o / 2 - 0.2), 0, l * (r / 2 - 0.2))
      ),
    ])
  t.push([hipRoof(o + 1.4, r + 1.4, 2.1), straw, e(n, i, a - 0.05, s)])
}
function banner(t, e, n, i, s, o, r = 7, a = 0, c = colors.red) {
  t.push([
    cylinder(0.08, 0.11, r, 5),
    colors.woodDark,
    transform(worldX(n + s), landHeight(n + s, i + o) + r / 2, worldZ(i + o)),
  ])
  e?.add(
    vector(worldX(n + s), landHeight(n + s, i + o) + r - 0.1, worldZ(i + o)),
    a,
    2.2,
    c
  )
}
function addPerson(t, e, n, i, s = ivory, o = {}) {
  return t.P?.add({
    p: groundPoint(e, n),
    rot: Math.PI / 2 - i,
    tunic: s,
    ...o,
  })
}
function movePerson(t, e, n, i, s, o = 0, r = 0) {
  if (!e) return
  e.p.set(worldX(n), landHeight(n, i) + o, worldZ(i))
  e.rot = Math.PI / 2 - s
  e.bob = r
  t.P.write(e)
}
function timberCamp(context) {
  const [e, n] = sites.timberCamp
  const i = localTransform(e, n)
  const s = []
  groundPolygon(s, scatter(e, n, 19, 16, 3), sand)
  groundPolygon(s, scatter(e - 6, n - 3, 4.4, 1.3, 8, 12), '#2f2a24', 0.4)
  addFence(s, i, 6, -6, 0)
  addFence(s, i, 11, 5, Math.PI / 2, [5, 4, 3, 2], 8)
  addFence(s, i, -2, 9, 0.2, [3, 2], 6)
  addPosts(s, i, -10, 8, 0.1, 8, 5)
  s.push([box(4.5, 0.6, 0.8), colors.woodDark, i(-10, 7, 0.3, 0.1)])
  for (let b = 0; b < 4; b++)
    s.push([
      new TorusGeometry(0.35, 0.06, 4, 10),
      darkWood,
      i(-11.5 + b * 1, 6.4, 0.9, 0.1),
    ])
  for (let b = 0; b < 7; b++)
    s.push([
      cone(1.4, 0.7, 6),
      b % 2 ? '#9d9476' : '#b2a985',
      i(
        -1 + (b % 4) * 1.3 - 4,
        13 + Math.floor(b / 4) * 1.1,
        0.25,
        b,
        0,
        0,
        1,
        0.45,
        1
      ),
    ])
  for (const b of [-2.6, 2.6])
    for (const k of [-1, 1])
      s.push([
        box(0.18, 2.9, 0.18),
        colors.woodDark,
        i(-6 + b, -3, 1.2, 0, k * 0.35, 0),
      ])
  s.push([
    cylinder(0.48, 0.5, 9, 9),
    leather,
    i(-6, -3, 2.45, 0, 0, Math.PI / 2),
  ])
  s.push([
    cylinder(0.36, 0.36, 9.02, 9),
    '#d8c7a4',
    i(-6, -3, 2.45, 0, 0, Math.PI / 2),
  ])
  for (let b = 0; b < 4; b++)
    s.push([
      box(1.6 + b * 0.3, 0.06, 0.4),
      '#d8c7a4',
      i(-1 + b * 0.4, -11 + b * 0.5, 0.06 + b * 0.05, b),
    ])
  s.push([cylinder(0.3, 0.35, 2.2, 8), bark, i(-14, 0, 1)])
  s.push([box(3.2, 0.8, 1.2), colors.granite2, i(-14, 5, 0.3, 0.4)])
  s.push([box(2.8, 0.1, 0.8), '#4a4339', i(-14, 5, 0.66, 0.4)])
  appendParts(context.scene, s)
  const o = context.E.add({
    p: groundPoint(e - 16.5, n - 0.5),
    rot: -0.3,
    kind: 'koonkie',
    scale: 0.92,
    phase: 3,
  })
  const r = new Formation([
    [1426, 350],
    [1421, 375],
    [1414, 402],
    [1409, 428],
    [1413, 444],
    [1424, 452],
    [1437, 455],
  ])
  const a = context.E.add({ p: vector(), kind: 'drag', scale: 0.92 })
  const c = new Walker(context.E, a, ...r.at(0), { len: 2.6 })
  const l = context.logs.add()
  const u = context.logs.add()
  const d = context.logs.add()
  const f = context.logs.add()
  const g = addPerson(context, 0, 0, 0, '#d9ccad')
  const v = context.fx?.emitter(vector(), {
    kind: 0,
    size: 1.4,
    rate: 3,
    life: 2.2,
    rise: 0.5,
    spread: 0.8,
    drift: vector(0, 0, 0),
    on: () => (y.st === 'drag' ? 1 : 0),
  })
  const y = { st: 'wait', t: 4, s: 0, free: false, fx: 0, fy: 0, fa: 0 }
  const m = context.E.add({ p: vector(), kind: 'koonkie', scale: 0.95 })
  const p = [e + 1.5, n + 1.5]
  const E = [e + 2, n - 6.2]
  const x = new Walker(context.E, m, p[0], p[1], Math.PI, { len: 2.6 })
  const M = { st: 'idle', t: 0, has: false }
  const R = addPerson(context, e - 6.2, n - 3, 0, colors.paper)
  const P = addPerson(context, e - 7, n - 3, 0, '#7a6a57')
  const S = context.rods.add(darkWood)
  const F = vector()
  const T = vector()
  context.anim.push((b, k) => {
    y.t -= b
    if (y.st === 'wait' && y.t <= 0) y.st = 'drag'
    if (y.st === 'drag') {
      y.s += b * 1.05
      if (y.s >= r.total) {
        y.s = r.total
        y.st = 'unhitch'
        y.t = 6
      }
    } else if (y.st === 'unhitch' && y.t <= 0) {
      const [nt, J, st] = r.at(r.total - 5.8)
      y.free = true
      y.fx = nt
      y.fy = J
      y.fa = st
      y.st = 'back'
      context.logs.hide(l)
      context.logs.put(u, nt, J, st)
    } else if (y.st === 'back') {
      y.s -= b * 1.15
      if (y.s <= 0) {
        y.s = 0
        y.st = 'wait'
        y.t = 10
      }
    }
    const [_, D, C] = r.at(y.s)
    const L = y.st === 'back' ? C + Math.PI : C
    c.x = _
    c.y = D
    c.a += range(c.a, L) * Math.min(1, b * 2)
    c.v = y.st === 'drag' ? 1.05 : y.st === 'back' ? 1.15 : 0
    c.write()
    movePerson(
      context,
      g,
      _ - Math.sin(C) * 2.6,
      D + Math.cos(C) * 2.6,
      y.st === 'back' ? C + Math.PI : C,
      0,
      c.v > 0 ? Math.abs(Math.sin(k * 6)) * 0.1 : 0
    )
    if (y.st === 'drag' || y.st === 'unhitch') {
      const [nt, J, st] = r.at(Math.max(0, y.s - 5.8))
      context.logs.put(l, nt, J, st)
      v?.p.copy(groundPoint(nt - Math.cos(st) * 3, J - Math.sin(st) * 3, 0.4))
    }
    M.t += b
    if (M.st === 'idle') {
      x.goTo(b, p[0], p[1], 1, 0.4)
      if (x.v < 0.05) x.faceTo(b, Math.PI)
      if (y.free && M.t > 3) {
        M.st = 'fetch'
        M.t = 0
      }
    } else if (M.st === 'fetch') {
      const nt = y.fx - Math.sin(y.fa) * 4.6
      const J = y.fy + Math.cos(y.fa) * 4.6
      if (x.goTo(b, nt, J, 1.1, 0.4) < 0.6) {
        x.faceTo(b, y.fa - Math.PI / 2)
        if (Math.abs(range(x.a, y.fa - Math.PI / 2)) < 0.08) {
          M.st = 'lift'
          M.t = 0
          context.logs.hide(u)
        }
      }
    } else if (M.st === 'lift') {
      x.v = 0
      if (M.t > 2.5) {
        M.st = 'carry'
        M.t = 0
        y.free = false
        M.has = true
      }
    } else if (M.st === 'carry') {
      if (x.goTo(b, E[0], E[1] + 4.6, 0.9, 0.4) < 0.6) {
        x.faceTo(b, -Math.PI / 2)
        if (Math.abs(range(x.a, -Math.PI / 2)) < 0.08) {
          M.st = 'set'
          M.t = 0
        }
      }
    } else if (M.st === 'set') {
      x.v = 0
      if (M.t > 2.2) {
        M.st = 'idle'
        M.t = 0
        M.has = false
        context.logs.put(f, e + 6, n - 6, 0, 2.62)
      }
    }
    x.write()
    const V = Math.cos(x.a)
    const K = Math.sin(x.a)
    if (M.st === 'lift' || M.st === 'carry' || M.st === 'set') {
      const nt = M.st === 'lift' ? smoothstep(M.t, 0.3, 2.3) : 1
      const J = x.x + V * 3.55 * 0.95
      const st = x.y + K * 3.55 * 0.95
      if (M.st === 'set') {
        const pt = smoothstep(M.t, 0.2, 2)
        context.logs.put(
          d,
          lerp(J, e + 6, pt),
          lerp(st, n - 6, pt),
          0,
          lerp(2.25, 2.62, pt) + Math.sin(pt * Math.PI) * 0.4
        )
      } else
        context.logs.put(
          d,
          M.st === 'lift' ? lerp(y.fx, J, nt) : J,
          M.st === 'lift' ? lerp(y.fy, st, nt) : st,
          x.a + Math.PI / 2,
          lerp(0.45, 2.25, nt)
        )
    } else context.logs.hide(d)
    const et = Math.sin(k * 2.4)
    movePerson(
      context,
      R,
      e - 6.2,
      n - 3,
      Math.PI,
      2.9 - landHeight(e - 6.2, n - 3) + landHeight(e - 6, n - 3),
      Math.max(0, et) * 0.16
    )
    movePerson(context, P, e - 7, n - 3, 0, -0.75, Math.max(0, -et) * 0.14)
    F.copy(groundPoint(e - 6.6, n - 3, 0.55 + et * 0.4))
    T.copy(F).add(vector(0, 3.4, 0))
    context.rods.set(S, F, T, 0.16)
  })
  return { drag: a, carry: m, rest: o, D: y, T: M, cw: x, dw: c }
}
class Logs {
  constructor(t, e = 8) {
    const n = mergeParts([
      [
        cylinder(0.45, 0.42, 6.4, 9),
        leather,
        transform(0, 0, 0, 0, 0, Math.PI / 2),
      ],
      [
        cylinder(0.34, 0.34, 6.42, 9),
        '#d8c7a4',
        transform(0, 0, 0, 0, 0, Math.PI / 2),
      ],
      [box(2.4, 0.07, 0.07), darkWood, transform(4.2, 0.1, 0)],
    ])
    this.im = new InstancedMesh(
      n,
      inkMaterial(null, { vertexColors: true, hatch: 0.9 }),
      e
    )
    this.im.count = 0
    this.im.castShadow = true
    this.im.frustumCulled = false
    t.add(this.im)
    this.m4 = new Matrix4()
    this.q = new Quaternion()
    this.e = new Euler()
  }
  add() {
    const t = this.im.count++
    this.hide(t)
    return t
  }
  put(t, e, n, i, s = 0.45) {
    const o = Math.cos(i)
    const r = Math.sin(i)
    const a = landHeight(e - o * 3, n - r * 3)
    const c = landHeight(e + o * 3, n + r * 3)
    this.e.set(0, -i, Math.atan2(c - a, 6), 'YZX')
    this.im.setMatrixAt(
      t,
      this.m4.compose(
        vector(worldX(e), (a + c) / 2 + s, worldZ(n)),
        this.q.setFromEuler(this.e),
        vector(1, 1, 1)
      )
    )
    this.im.instanceMatrix.needsUpdate = true
  }
  hide(t) {
    this.im.setMatrixAt(t, this.m4.makeScale(0, 0, 0))
    this.im.instanceMatrix.needsUpdate = true
  }
}
function kheddah(context) {
  const [e, n] = sites.kheddah
  const i = localTransform(e, n)
  const s = []
  groundPolygon(s, scatter(e, n, 19, 17, 5), '#ddd2b6')
  groundPolygon(s, scatter(e + 2, n, 11.4, 11.4, 6, 30), '#cdbf9f', 0.4)
  const a = (x, M, R, P, S, F, T = 0.36) => {
    const b = Math.max(1, Math.round(Math.hypot(R - x, P - M) / S))
    for (let k = 0; k <= b; k++) {
      const _ = x + ((R - x) * k) / b
      const D = M + ((P - M) * k) / b
      const C = F * (0.92 + ((k * 37) % 10) * 0.016)
      s.push([
        cylinder(T * 0.85, T, C, 7),
        k % 3 ? leather : '#9a8164',
        i(_, D, C / 2 - 0.4, k * 1.3, 0, (((k * 13) % 7) - 3) * 0.008),
      ])
    }
  }
  const c = Math.PI
  const l = 0.19
  for (let x = 0; x < 72; x++) {
    const M = (x / 72) * tau
    if (Math.abs(range(M, c)) < l) continue
    const R = 2 + Math.cos(M) * 12
    const P = Math.sin(M) * 12
    const S = 5.4 + ((x * 7) % 5) * 0.14
    s.push([
      cylinder(0.33, 0.38, S, 7),
      x % 3 ? leather : '#9a8164',
      i(R, P, S / 2 - 0.4, x),
    ])
  }
  for (const x of [1.4, 3.4])
    for (let M = 0; M < 32; M++) {
      const R = (M / 32) * tau
      const P = ((M + 1) / 32) * tau
      if (Math.abs(range((R + P) / 2, c)) < l + 0.05) continue
      const S = 2 + Math.cos(R) * 12.42
      const F = Math.sin(R) * 12.42
      const T = 2 + Math.cos(P) * 12.42
      const b = Math.sin(P) * 12.42
      const k = Math.hypot(T - S, b - F)
      s.push([
        box(k + 0.15, 0.26, 0.26),
        bark,
        i((S + T) / 2, (F + b) / 2, x, -Math.atan2(b - F, T - S)),
      ])
    }
  const u = -10
  const d = 2.2
  for (const x of [-1, 1])
    s.push([cylinder(0.45, 0.5, 8.5, 8), bark, i(u, x * d, 3.8)])
  s.push([box(0.6, 0.6, d * 2 + 1.6), bark, i(u, 0, 8.1)])
  for (let x = 0; x < 5; x++)
    s.push([
      cylinder(0.22, 0.22, 3.4, 6),
      leather,
      i(u - 0.15, -1.7 + x * 0.85, 6),
    ])
  s.push([box(0.3, 0.3, d * 2), bark, i(u - 0.15, 0, 4.4)])
  beam(
    s,
    [worldX(e + u), landHeight(e + u, n) + 8.3, worldZ(n)],
    [worldX(e + u - 0.2), landHeight(e + u, n) + 7.3, worldZ(n)],
    0.05,
    0.05,
    wood
  )
  for (const x of [-1, 1])
    a(u - 0.6, x * (d + 0.4), -18.5, x * 10, 1.5, 3.8, 0.3)
  for (const [x, M] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    s.push([
      cylinder(0.14, 0.17, 7.2, 6),
      colors.woodDark,
      i(-11 + x * 1.2, -12 + M * 1.2, 3.4, 0, x * 0.04, M * 0.04),
    ])
  s.push([box(3.2, 0.25, 3.2), colors.wood, i(-11, -12, 6.2)])
  s.push([hipRoof(4.2, 4.2, 1.6), straw, i(-11, -12, 8.2)])
  for (const [x, M] of [
    [-1, -1],
    [1, 1],
  ])
    s.push([
      box(0.12, 2, 0.12),
      colors.woodDark,
      i(-11 + x * 1.4, -12 + M * 1.4, 7.2),
    ])
  for (let x = 0; x < 7; x++)
    s.push([
      box(0.12, 0.12, 0.9),
      colors.woodDark,
      i(-12.4, -12, 0.6 + x * 0.85, 0, 0, 0),
    ])
  s.push([cylinder(0.5, 0.3, 0.6, 8), darkWood, i(-15, 8, 0.6)])
  s.push([cylinder(0.08, 0.1, 1, 5), darkWood, i(-15, 8, 0)])
  appendParts(context.scene, s)
  context.puffs?.emitter(groundPoint(e - 15, n + 8, 1.1), {
    kind: 1,
    size: 0.9,
    rate: 7,
    life: 0.9,
    rise: 1.6,
    spread: 0.25,
    drift: vector(0, 0, 0),
  })
  context.puffs?.emitter(groundPoint(e - 15, n + 8, 2), {
    kind: 0,
    size: 1.6,
    rate: 0.9,
    life: 5,
    rise: 1.2,
    spread: 0.3,
  })
  const f = seededRandom(77)
  const g = []
  for (let x = 0; x < 5; x++) {
    const M = x === 0 ? 'tusker' : 'cow'
    const R = x === 4 ? 0.46 : x === 0 ? 1 : 0.85 + f() * 0.08
    const P = f() * tau
    const S = f() * 5
    const F = context.E.add({ p: vector(), kind: M, scale: R, phase: f() * 9 })
    const T = new Walker(
      context.E,
      F,
      e + 2 + Math.cos(P) * S,
      n + Math.sin(P) * S,
      f() * tau,
      { turn: x === 4 ? 2.4 : 1, rateK: x === 4 ? 3.4 : 1.9 }
    )
    T.tx = T.x
    T.ty = T.y
    T.t = f() * 6
    T.calf = x === 4
    g.push(T)
  }
  context.E.add({
    p: groundPoint(e + u - 6, n + 3.5),
    rot: -0.15,
    kind: 'koonkie',
    scale: 0.92,
    phase: 1,
  })
  context.E.add({
    p: groundPoint(e + u - 5.5, n - 4),
    rot: 0.25,
    kind: 'koonkie',
    scale: 0.92,
    phase: 5,
  })
  const m = context.E.add({ p: vector(), kind: 'koonkie', scale: 0.92 })
  const p = new Walker(context.E, m, e + 2 + 12 + 3.6, n, Math.PI / 2, {
    turn: 0.8,
  })
  for (let x = 0; x < 7; x++) {
    const M = x % 2 ? 1 : -1
    const R = 0.25 + (x >> 1) * 0.22
    const P = lerp(u - 0.6, -18.5, R)
    const S = M * lerp(d + 0.4, 10, R) + M * 1.3
    addPerson(
      context,
      e + P,
      n + S,
      Math.atan2(-S, 2 - P),
      [ivory, '#d9ccad', '#7a6a57'][x % 3],
      { spear: x % 3 === 0 }
    )
  }
  const E = [
    addPerson(context, e - 17, n + 1.5, 0, colors.red),
    addPerson(context, e - 17.2, n - 1.2, 0, ivory),
  ]
  for (const x of [-1, 1])
    context.P?.add({
      p: groundPoint(e - 11 + x * 0.6, n - 12, 6.35),
      rot: Math.PI / 2 - (-0.4 + x * 0.3),
      tunic: ivory,
      scale: 0.92,
    })
  context.anim.push((x, M) => {
    for (const b of g) {
      b.t -= x
      if (b.t < 0) {
        b.t = 3 + f() * 7
        const L = f() * tau
        const V = (b.calf ? 2 : 3) + f() * 7.4
        b.tx = e + 2 + Math.cos(L) * V
        b.ty = n + Math.sin(L) * V
      }
      if (b.calf) {
        const L = g[1]
        b.tx = L.x + Math.cos(L.a + 1.6) * 2
        b.ty = L.y + Math.sin(L.a + 1.6) * 2
      }
      for (const L of g)
        if (L !== b) {
          const V = b.x - L.x
          const K = b.y - L.y
          const et = Math.hypot(V, K)
          const nt = b.calf || L.calf ? 2.2 : 4.2
          if (et < nt && et > 0.01) {
            b.x += (V / et) * (nt - et) * x * 2
            b.y += (K / et) * (nt - et) * x * 2
          }
        }
      const k = b.x - e - 2
      const _ = b.y - n
      const D = Math.hypot(k, _)
      const C = 12 - 3.6 * b.it.scale
      if (D > C) {
        b.x = e + 2 + (k / D) * C
        b.y = n + (_ / D) * C
      }
      b.goTo(x, b.tx, b.ty, b.calf ? 2 : 1.4, 0.5)
      b.write()
    }
    const R = Math.sin(M * 0.045) * 1.25
    const P = 16.2
    const S = e + 2 + Math.cos(R) * P
    const F = n + Math.sin(R) * P
    const T = Math.cos(M * 0.045) >= 0 ? 1 : -1
    p.x = S
    p.y = F
    p.a += range(p.a, R + (Math.PI / 2) * T) * Math.min(1, x * 1.5)
    p.v = Math.abs(Math.cos(M * 0.045)) * 0.045 * 1.25 * P
    p.write()
    E.forEach((b, k) => {
      if (!b) return
      b.bob = Math.abs(Math.sin(M * 7 + k * 1.3)) * 0.12
      context.P.write(b)
    })
  })
  return { wild: g }
}
function school(context) {
  const [e, n] = sites.eleSchool
  const i = localTransform(e, n)
  const s = []
  groundPolygon(s, scatter(e, n, 20, 18, 9), sand)
  const o = 9
  const r = -2
  const a = 2.6
  for (const S of [-1, 1]) {
    s.push([cylinder(0.5, 0.55, 7.6, 8), bark, i(o, r + S * a, 3.4)])
    for (let F = 0; F < 6; F++)
      s.push([
        cylinder(0.34, 0.36, 5.4, 7),
        F % 2 ? leather : '#9a8164',
        i(o, r + S * (a + 0.75 + F * 0.7), 2.3, F),
      ])
    s.push([box(0.4, 0.4, 4.6), bark, i(o - 0.42, r + S * (a + 2.5), 3.9)])
    beam(
      s,
      [
        worldX(e + o + 0.3),
        landHeight(e + o, n + r) + 4.5,
        worldZ(n + r + S * (a + 1)),
      ],
      [
        worldX(e + o + 3.2),
        landHeight(e + o + 3, n + r) - 0.2,
        worldZ(n + r + S * (a + 1.2)),
      ],
      0.18,
      0.2,
      bark
    )
  }
  s.push([box(0.8, 0.8, a * 2 + 2.2), bark, i(o, r, 7.4)])
  for (let S = 0; S < 5; S++)
    s.push([
      cylinder(0.4, 0.42, 9, 8),
      S % 2 ? leather : '#9a8164',
      i(-4, 11, 0.4 + S * 0.78, 0, 0, Math.PI / 2),
    ])
  for (const S of [-1, 1])
    for (const F of [-1, 1])
      s.push([
        cylinder(0.2, 0.24, 4.6, 6),
        bark,
        i(-4 + S * 3.6, 11 + F * 0.62, 2),
      ])
  s.push([cylinder(0.7, 0.55, 1, 12), '#8a6a4c', i(13, -9, 0.6)])
  s.push([cylinder(0.72, 0.72, 0.06, 12), '#e6dcc4', i(13, -9, 1.12)])
  s.push([box(4.4, 1.3, 3.4), colors.wood, i(14, 10, 0.4)])
  for (const [S, F] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    s.push([
      cylinder(0.08, 0.08, 2.6, 5),
      colors.woodDark,
      i(14 + S * 2, 10 + F * 1.5, 2.3),
    ])
  s.push([box(4.6, 0.16, 3.6), colors.red, i(14, 10, 3.6)])
  for (const S of [-1, 1])
    s.push([box(4.6, 0.5, 0.06), colors.red, i(14, 10 + S * 1.8, 3.35)])
  banner(s, context.flags, e, n, 16.5, 12, 7, 0.4)
  appendParts(context.scene, s)
  const c = context.gate
  const l = (S, F) => {
    const T = groundPoint(e + o, n + r + S * a, 0.1 + (S > 0 ? 6 : 0))
    c.q.setFromEuler(new Euler(S > 0 ? Math.PI : 0, S * F, 0, 'YXZ'))
    c.im.setMatrixAt(S < 0 ? 0 : 1, c.m4.compose(T, c.q, vector(1, 1, 1)))
    c.im.instanceMatrix.needsUpdate = true
  }
  const u = [-12, -6.5, -1, 4.5].map((S, F) =>
    context.E.add({
      p: groundPoint(e + S, n - 13),
      rot: -Math.PI / 2,
      kind: 'armour',
      scale: 0.9,
      phase: F * 2.1,
    })
  )
  const d = context.E.add({
    p: groundPoint(e - 4, n + 7.7),
    rot: -Math.PI / 2,
    kind: 'koonkie',
    scale: 0.92,
  })
  const f = new Walker(context.E, d, e - 4, n + 7.7, Math.PI / 2)
  const g = context.E.add({ p: vector(), kind: 'ram', scale: 0.95 })
  const v = new Walker(context.E, g, e - 9, n + r, 0, { turn: 1 })
  const y = o - 0.3 - 3.5625
  const m = [
    [e + 2, n + r - 5],
    [e - 6, n + r - 6],
    [e - 11, n + r - 1.5],
    [e - 9, n + r],
  ]
  const p = { st: 'charge', t: 0, wp: 0, hit: 0 }
  context.fx?.emitter(groundPoint(e + o - 0.8, n + r, 0.6), {
    kind: 0,
    size: 2.6,
    rate: 40,
    life: 2.2,
    rise: 0.9,
    spread: 3,
    drift: vector(-1.2, 0, 0),
    on: () => (p.hit > 0 ? 1 : 0),
  })
  const x = addPerson(context, e - 8, n - 9, -Math.PI / 2, colors.paper)
  const M = context.rods.add(colors.woodDark)
  const R = addPerson(context, e + 12.8, n - 10.4, Math.PI / 2, colors.red)
  const P = []
  for (let S = 0; S < 6; S++)
    P.push(
      addPerson(
        context,
        e + 15.5 + (S % 2) * 1.1,
        n - 4 + S * 1.5,
        Math.PI,
        [ivory, '#d9ccad'][S % 2],
        { spear: true, shield: [colors.red, colors.paper][S % 2] }
      )
    )
  for (const S of [-1, 1])
    context.P?.add({
      p: groundPoint(e + 14 + S * 0.9, n + 10, 1.05),
      rot: Math.PI / 2 - Math.PI * 0.85,
      tunic: S < 0 ? colors.paper : colors.red,
    })
  context.anim.push((S, F) => {
    p.t += S
    p.hit -= S
    let T = 0
    if (p.st === 'charge') {
      v.faceTo(S, 0)
      const C = smoothstep(p.t, 0, 2.2)
      v.v = lerp(0.6, 4.6, C)
      v.x += v.v * S
      v.y = lerp(v.y, n + r, S * 2)
      if (v.x >= e + y) {
        v.x = e + y
        p.st = 'hit'
        p.t = 0
        p.hit = 0.35
      }
    } else if (p.st === 'hit') {
      v.v = 0
      if (p.t > 3.2) {
        p.st = 'loop'
        p.t = 0
        p.wp = 0
      }
    } else if (p.st === 'loop') {
      const [C, L] = m[p.wp]
      if (v.goTo(S, C, L, 1.3, 0.5) < 1.2) {
        p.wp++
        if (p.wp >= m.length) {
          p.st = 'ready'
          p.t = 0
        }
      }
    } else if (p.st === 'ready') {
      v.goTo(S, e - 9, n + r, 0.5, 0.2)
      v.faceTo(S, 0)
      if (p.t > 4 && Math.abs(range(v.a, 0)) < 0.05) {
        p.st = 'charge'
        p.t = 0
      }
    }
    const b = p.st === 'hit' ? p.t : 9
    const k =
      b < 1.2
        ? -Math.sin(Math.min(1, b / 0.25) * Math.PI * 0.5) *
          0.07 *
          (1 - smoothstep(b, 0.3, 1.2))
        : 0
    T =
      b < 2
        ? Math.sin(b * 9) * Math.exp(-b * 2.6) * 0.16 + (b < 0.12 ? b : 0)
        : 0
    v.write(k)
    l(-1, -Math.abs(T))
    l(1, -Math.abs(T))
    f.v = 0
    f.write(-0.04 - Math.max(0, Math.sin(F * 0.9)) * 0.06)
    const _ = -13 + (Math.sin(F * 0.12) * 0.5 + 0.5) * 18
    const D = Math.cos(F * 0.12) >= 0 ? 0 : Math.PI
    movePerson(
      context,
      x,
      e + _,
      n - 8.6,
      D,
      0,
      Math.abs(Math.cos(F * 0.12)) > 0.05 ? Math.abs(Math.sin(F * 6)) * 0.1 : 0
    )
    if (x)
      context.rods.set(
        M,
        x.p.clone().add(vector(0, 1, 0.3)),
        x.p.clone().add(vector(Math.cos(D) * -0.8, 3.6, 0.4)),
        0.05
      )
    if (R) {
      R.bob =
        p.st === 'charge'
          ? Math.abs(Math.sin(F * 10)) * 0.14
          : Math.abs(Math.sin(F * 3)) * 0.06
      context.P.write(R)
    }
  })
  return { ram: g, line: u, R: p }
}
function gateModel(t) {
  const e = []
  e.push([box(0.4, 5.6, 2.55), colors.woodDark, transform(0, 3, 1.28)])
  for (let s = 0; s < 4; s++)
    e.push([
      box(0.46, 0.22, 2.55),
      darkWood,
      transform(-0.02, 0.95 + s * 1.35, 1.28),
    ])
  for (let s = 0; s < 3; s++)
    for (let o = 0; o < 4; o++)
      e.push([
        cone(0.13, 0.7, 5),
        darkWood,
        transform(-0.55, 1.2 + o * 1.2, 0.45 + s * 0.8, 0, 0, Math.PI / 2),
      ])
  const n = mergeParts(e)
  const i = new InstancedMesh(
    n,
    inkMaterial(null, { vertexColors: true, hatch: 0.9 }),
    2
  )
  i.castShadow = true
  i.frustumCulled = false
  t.add(i)
  return { im: i, m4: new Matrix4(), q: new Quaternion() }
}
function cantonment(context) {
  const [e, n] = sites.cantonment
  const i = localTransform(e, n)
  const s = []
  groundPolygon(s, scatter(e, n, 22, 20, 11), sand)
  {
    s.push([box(13.6, 0.5, 5.6), colors.granite, i(-4, -13, 0.05)])
    s.push([box(13, 4.7, 0.45), colors.stone, i(-4, -15.3, 1)])
    for (const M of [-1, 1])
      s.push([box(0.45, 4.7, 5), colors.stone, i(-4 + M * 6.3, -13, 1)])
    for (let M = 1; M < 4; M++)
      s.push([
        box(0.32, 3.2, 0.32),
        colors.woodDark,
        i(-10.5 + (M * 13) / 4, -10.7, 1.6),
      ])
    s.push([hipRoof(14.4, 6.6, 2), colors.tile, i(-4, -13, 3.2)])
    s.push([box(14.45, 0.14, 6.65), colors.ink, i(-4, -13, 3.22)])
    for (const M of [-3.5, 2.5]) {
      s.push([box(4.2, 0.12, 0.12), colors.woodDark, i(-4 + M, -14, 1.7)])
      for (const R of [-1, 1])
        s.push([
          box(0.12, 1.8, 0.12),
          colors.woodDark,
          i(-4 + M + R * 2, -14, 0.9),
        ])
      for (let R = 0; R < 12; R++) {
        s.push([
          cylinder(0.035, 0.035, 3.3, 4),
          colors.woodDark,
          i(-4 + M - 1.8 + R * 0.33, -13.75, 1.62, 0, 0.18, 0),
        ])
        s.push([
          cone(0.07, 0.3, 4),
          darkWood,
          i(-4 + M - 1.8 + R * 0.33, -13.45, 3.34, 0, 0.18, 0),
        ])
      }
    }
    for (let M = 0; M < 8; M++)
      s.push([
        cylinder(0.42, 0.42, 0.08, 10),
        M % 2 ? colors.red : colors.paper,
        i(-9 + M * 1.4, -15.02, 2.5, 0, Math.PI / 2, 0),
      ])
    for (let M = 0; M < 5; M++)
      s.push([
        cylinder(0.42, 0.42, 0.08, 10),
        M % 2 ? colors.paper : '#d9ccad',
        i(0.5999999999999996, -11.8, 0.3 + M * 0.1, 0.05, 0, 0),
      ])
  }
  {
    s.push([box(4.6, 1.4, 4.6), colors.granite, i(-17, 0, 0.4)])
    s.push([box(4.9, 0.2, 4.9), colors.granite2, i(-17, 0, 1.1)])
    for (let p = 0; p < 3; p++)
      s.push([
        box(0.55, 0.45 * (p + 1), 2.2),
        colors.granite2,
        i(-19.6 - (2 - p) * 0.55, 0, (0.45 * (p + 1)) / 2 - 0.1),
      ])
    s.push([
      new SphereGeometry(1.25, 14, 6, 0, tau, Math.PI / 2, Math.PI / 2),
      '#6a5644',
      i(-17, 0, 2.75),
    ])
    s.push([cylinder(1.27, 1.27, 0.08, 14), '#e6dcc4', i(-17, 0, 2.78)])
    s.push([
      new TorusGeometry(1.25, 0.06, 4, 18),
      colors.ink,
      i(-17, 0, 2.72, 0, Math.PI / 2, 0),
    ])
    for (let p = 0; p < 4; p++)
      s.push([
        box(0.12, 1.4, 0.12),
        colors.woodDark,
        i(
          -17 + Math.cos(p * 1.57 + 0.78) * 0.9,
          0 + Math.sin(p * 1.57 + 0.78) * 0.9,
          1.9
        ),
      ])
    banner(s, context.flags, e, n, -17.5, -3.2, 8, Math.PI)
    banner(s, context.flags, e, n, -17.5, 3.2, 8, Math.PI)
  }
  groundPolygon(s, scatter(e + 12, n - 10, 3.4, 3.4, 21, 20), '#a8946f', 0.42)
  s.push([
    new TorusGeometry(3.7, 0.38, 4, 24),
    canvasTan,
    i(12, -10, 0.3, 0, Math.PI / 2, 0, 1, 1, 0.7),
  ])
  {
    groundPolygon(
      s,
      [
        [e + 6 - 4.5, n + 4 - 3],
        [e + 6 + 4.5, n + 4 - 3],
        [e + 6 + 4.5, n + 4 + 3],
        [e + 6 - 4.5, n + 4 + 3],
      ],
      '#cbbd9c',
      0.4
    )
    s.push([box(10, 1, 0.6), canvasTan, i(6, 0.7, 0.3)])
    s.push([box(10, 1, 0.6), canvasTan, i(6, 7.3, 0.3)])
    s.push([box(0.6, 1, 7.2), canvasTan, i(1.2, 4, 0.3)])
    for (const x of [-1, 1])
      s.push([box(0.6, 1, 1.8), canvasTan, i(10.8, 4 + x * 2.1, 0.3)])
    s.push([hipRoof(11.2, 8.2, 1.6), straw, i(6, 4, 3.8)])
    for (const [x, M] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      s.push([
        box(0.22, 3.6, 0.22),
        colors.woodDark,
        i(6 + x * 4.8, 4 + M * 3.3, 2.1),
      ])
  }
  {
    addPosts(s, i, -1, 15.2, 0, 16, 4.2, 3)
    s.push([box(16, 0.16, 0.16), colors.woodDark, i(-1, 12.4, 1.25)])
    for (let p = 0; p < 5; p++)
      s.push([box(0.16, 1.3, 0.16), colors.woodDark, i(-9 + p * 4, 12.4, 0.6)])
    s.push([box(7, 0.6, 0.9), colors.granite2, i(-4, 18.2, 0.25)])
    for (let p = 0; p < 5; p++)
      s.push([
        cone(0.9, 0.9, 6),
        '#b2a985',
        i(
          5 + (p % 3) * 1.1,
          18.2 + Math.floor(p / 3) * 1,
          0.3,
          p,
          0,
          0,
          1,
          0.6,
          1
        ),
      ])
  }
  for (const [y, m] of [
    [16, 8],
    [18, 13],
  ]) {
    s.push([
      cone(2, 2.6, 10),
      y === 16 ? '#e6dcc4' : colors.paper,
      i(y, m, 1.25),
    ])
    s.push([box(0.12, 1.3, 0.75), colors.ink, i(y - 1.55, m, 0.6, 0, 0, -0.62)])
  }
  for (let y = 0; y < 6; y++)
    s.push([box(0.9, 0.12, 0.12), bark, i(10, 12, 0.15, y * 0.52)])
  banner(s, context.flags, e, n, 19, -13, 7, 0.2)
  banner(s, context.flags, e, n, -13, 17, 7, 0.2, colors.paper)
  appendParts(context.scene, s)
  context.puffs?.emitter(groundPoint(e + 10, n + 12, 0.4), {
    kind: 1,
    size: 0.8,
    rate: 6,
    life: 0.8,
    rise: 1.4,
    spread: 0.3,
    drift: vector(0, 0, 0),
  })
  context.puffs?.emitter(groundPoint(e + 10, n + 12, 1.4), {
    kind: 0,
    size: 1.8,
    rate: 0.8,
    life: 6,
    rise: 1.3,
    spread: 0.3,
  })
  const o = seededRandom(3131)
  const r = []
  for (let y = 0; y < 6; y++)
    r.push(
      context.Hs.add({
        p: groundPoint(e - 8.2 + y * 2.6 + (o() - 0.5) * 0.3, n + 14.6),
        rot: Math.PI / 2 + (o() - 0.5) * 0.15,
        kind: 'white',
        scale: 1,
        phase: o() * 9,
      })
    )
  const a = [
    addPerson(context, e - 5.4, n + 16.2, -Math.PI / 2, '#7a6a57'),
    addPerson(context, e + 2.4, n + 16.4, -Math.PI / 2, ivory),
  ]
  const c = [
    addPerson(context, e + 12, n - 10, 0, '#a08870'),
    addPerson(context, e + 12.6, n - 10, Math.PI, '#a08870'),
  ]
  for (let y = 0; y < 6; y++) {
    const m = (y / 6) * tau + 0.3
    context.P?.add({
      p: groundPoint(
        e + 12 + Math.cos(m) * 4.6,
        n - 10 + Math.sin(m) * 4.6,
        -0.35
      ),
      rot: Math.PI / 2 - (m + Math.PI),
      tunic: [ivory, '#d9ccad', '#7a6a57'][y % 3],
      scale: 0.85,
    })
  }
  const l = []
  for (let y = 0; y < 2; y++) {
    const m = addPerson(context, 0, 0, 0, colors.paper, { shield: colors.red })
    const p = addPerson(context, 0, 0, 0, '#d9ccad', { shield: colors.paper })
    l.push({
      a: m,
      b: p,
      sa: context.rods.add(darkWood),
      sb: context.rods.add(darkWood),
      u: 4 + y * 3.6,
      v: 2.2 + y * 3.2,
      ph: y * 1.7,
    })
  }
  const u = []
  for (let y = 0; y < 2; y++)
    u.push({
      a: addPerson(context, 0, 0, 0, ivory),
      b: addPerson(context, 0, 0, 0, colors.red),
      sa: context.rods.add(colors.woodDark),
      sb: context.rods.add(colors.woodDark),
      u: -9 + y * 5,
      v: 3 + y * 2.5,
      ph: y * 2.3,
    })
  const d = context.P?.add({
    p: groundPoint(e - 17, n - 1.6, 1.2),
    rot: Math.PI / 2,
    tunic: colors.red,
  })
  addPerson(context, e - 1, n - 9.6, -Math.PI / 2, ivory, {
    spear: true,
    shield: colors.red,
  })
  addPerson(context, e - 5, n - 9.2, Math.PI * 0.4, '#d9ccad', { spear: true })
  addPerson(context, e + 14.6, n + 9.6, Math.PI, '#7a6a57')
  const f = vector()
  const g = vector()
  const v = vector()
  context.anim.push((y, m) => {
    a.forEach((x, M) => {
      if (x) {
        x.bob = Math.abs(Math.sin(m * 4 + M)) * 0.1
        context.P.write(x)
      }
    })
    const p = m * 0.35 + Math.sin(m * 1.3) * 0.5
    const E = 0.32 + Math.abs(Math.sin(m * 2.1)) * 0.06
    movePerson(
      context,
      c[0],
      e + 12 + Math.cos(p) * E,
      n - 10 + Math.sin(p) * E,
      p + Math.PI,
      0.05,
      Math.abs(Math.sin(m * 3.1)) * 0.05
    )
    movePerson(
      context,
      c[1],
      e + 12 - Math.cos(p) * E,
      n - 10 - Math.sin(p) * E,
      p,
      0.05,
      Math.abs(Math.sin(m * 2.7)) * 0.05
    )
    for (const x of l) {
      const M = m * 1.4 + x.ph
      const R = Math.sin(M) * 1.4
      const P = 1.7 + Math.sin(M * 2.3) * 0.25
      const S = e + x.u + R - P / 2
      const F = e + x.u + R + P / 2
      const T = n + x.v
      movePerson(context, x.a, S, T, 0, 0, Math.abs(Math.sin(M * 3)) * 0.12)
      movePerson(
        context,
        x.b,
        F,
        T,
        Math.PI,
        0,
        Math.abs(Math.cos(M * 3)) * 0.12
      )
      for (const [b, k, _] of [
        [x.a, x.sa, 1],
        [x.b, x.sb, -1],
      ]) {
        if (!b) continue
        const D = Math.sin(M * 3 + (_ > 0 ? 0 : 1.6))
        f.copy(b.p).add(vector(0.15 * _, 1.25, 0.32))
        g.copy(f).add(vector(_ * (0.6 + D * 0.3), 0.55 + D * 0.4, 0.1))
        context.rods.set(k, f, g, 0.06)
      }
    }
    for (const x of u) {
      const M = m * 0.9 + x.ph
      const R = M
      const P = e + x.u + Math.cos(R) * 1.25
      const S = n + x.v + Math.sin(R) * 1.25
      const F = e + x.u - Math.cos(R) * 1.25
      const T = n + x.v - Math.sin(R) * 1.25
      movePerson(
        context,
        x.a,
        P,
        S,
        R + Math.PI,
        0,
        Math.abs(Math.sin(m * 5 + x.ph)) * 0.1
      )
      movePerson(
        context,
        x.b,
        F,
        T,
        R,
        0,
        Math.abs(Math.sin(m * 5 + x.ph + 1)) * 0.1
      )
      for (const [b, k, _] of [
        [x.a, x.sa, 0],
        [x.b, x.sb, 1],
      ]) {
        if (!b) continue
        const D = _ ? R : R + Math.PI
        const C = m * 7 + _ * 1.3 + x.ph
        v.set(Math.cos(D), 0, Math.sin(D))
        const L = b.p
          .clone()
          .add(vector(0, 1.25, 0))
          .addScaledVector(v, 0.45)
        const V = vector(
          -Math.sin(D) * Math.cos(C),
          Math.sin(C),
          Math.cos(D) * Math.cos(C)
        ).multiplyScalar(1.35)
        context.rods.set(k, f.copy(L).sub(V), g.copy(L).add(V), 0.07)
      }
    }
    if (d) {
      d.bob = Math.abs(Math.sin(m * 6.3)) * 0.12
      context.P.write(d)
    }
  })
  return { horses: r }
}
function drillModel(t, e, n, i, s) {
  const r = []
  const a = [
    [n - s, i - s, 0],
    [-(n - s), i - s, Math.PI / 2],
    [-(n - s), -(i - s), Math.PI],
    [n - s, -(i - s), Math.PI * 1.5],
  ]
  for (const [c, l, u] of a)
    for (let d = 0; d <= 8; d++) {
      const f = u + (d / 8) * (Math.PI / 2)
      r.push([t + c + Math.cos(f) * s, e + l + Math.sin(f) * s])
    }
  r.push(r[0])
  return new Formation(r)
}
function drill(context) {
  const [e, n] = sites.drillField
  const i = localTransform(e, n)
  const s = []
  groundPolygon(s, scatter(e, n, 21, 20, 17), '#e9e0c9')
  for (let m = 0; m < 28; m++) {
    const p = (m / 28) * tau
    s.push([
      box(0.5, 0.4, 0.5),
      colors.stone,
      i(Math.cos(p) * 20, Math.sin(p) * 19, 0.15, p),
    ])
  }
  const o = [4.5, 7, 9.5, 12]
  for (const m of o) {
    for (let p = 0; p < 3; p++) {
      const E = (p / 3) * tau
      s.push([
        box(0.1, 2, 0.1),
        colors.woodDark,
        i(
          m + Math.cos(E) * 0.5,
          9.4 + Math.sin(E) * 0.5,
          0.9,
          0,
          Math.sin(E) * 0.2,
          -Math.cos(E) * 0.2
        ),
      ])
    }
    s.push([
      cylinder(0.85, 0.85, 0.5, 12),
      straw,
      i(m, 9, 1.6, 0, Math.PI / 2, 0),
    ])
    s.push([
      cylinder(0.6, 0.6, 0.52, 12),
      colors.paper,
      i(m, 9, 1.6, 0, Math.PI / 2, 0),
    ])
    s.push([
      cylinder(0.2, 0.2, 0.54, 10),
      colors.red,
      i(m, 9, 1.6, 0, Math.PI / 2, 0),
    ])
  }
  banner(s, context.flags, e, n, -7, -6, 8, 0)
  appendParts(context.scene, s)
  const a = drillModel(e - 7, n, 6.5, 10, 4)
  const c = []
  for (let m = 0; m < 3; m++) {
    const p = []
    for (let E = 0; E < 4; E++)
      for (let x = 0; x < 4; x++)
        p.push({
          rk: E,
          f: x,
          it: addPerson(
            context,
            e,
            n,
            0,
            E === 0 && x === 0 ? colors.red : (E + x) % 2 ? ivory : '#d9ccad',
            {
              spear: true,
              shield: [colors.red, colors.paper, '#d9ccad'][(E + m) % 3],
            }
          ),
        })
    c.push({ s: (m / 3) * a.total, men: p })
  }
  const l = context.Hs.add({
    p: groundPoint(e - 7, n),
    rot: 0,
    kind: 'rider',
    scale: 1,
  })
  const u = addPerson(context, e - 4.6, n + 1.4, Math.PI, colors.red)
  const d = o.map((m, p) => ({
    it: addPerson(
      context,
      e + m,
      n - 10.5,
      Math.PI / 2,
      p % 2 ? ivory : '#d9ccad'
    ),
    b0: context.rods.add(colors.woodDark),
    b1: context.rods.add(colors.woodDark),
    ar: context.rods.add(colors.ink),
    u: m,
    ph: p * 1.13,
  }))
  const f = [0, 1, 2].map((m) => ({
    it: context.Hs.add({
      p: vector(),
      kind: 'rider',
      scale: 1,
      rate: 9,
      phase: m * 2,
    }),
    a: (m / 3) * tau,
  }))
  const g = f.map(() =>
    context.fx?.emitter(vector(), {
      kind: 0,
      size: 1.3,
      rate: 3.5,
      life: 1.8,
      rise: 0.4,
      spread: 0.6,
      drift: vector(0, 0, 0),
    })
  )
  const v = vector()
  const y = vector()
  context.anim.push((m, p) => {
    for (const M of c) {
      M.s = (M.s + m * 1.9) % a.total
      for (const R of M.men) {
        let P = M.s - R.rk * 1.7
        if (P < 0) P += a.total
        const [S, F, T] = a.at(P)
        const b = (R.f - 1.5) * 1.3
        movePerson(
          context,
          R.it,
          S - Math.sin(T) * b,
          F + Math.cos(T) * b,
          T,
          0,
          Math.abs(Math.sin(p * 7.6 + (R.f % 2) * 0.4)) * 0.12
        )
      }
    }
    const [E, x] = a.at(c[0].s)
    l.rot = -Math.atan2(x - n, E - (e - 7))
    context.Hs.write(l)
    if (u) {
      u.bob = Math.abs(Math.sin(p * 7.6)) * 0.14
      context.P.write(u)
    }
    for (const M of d) {
      if (!M.it) continue
      const P = M.it.p.clone().add(vector(0.05, 1.3, 0.45))
      context.rods.set(
        M.b0,
        v.copy(P).add(vector(0, 0, -0.18)),
        y.copy(P).add(vector(0, 0.85, 0)),
        0.06
      )
      context.rods.set(
        M.b1,
        v.copy(P).add(vector(0, 0, -0.18)),
        y.copy(P).add(vector(0, -0.85, 0)),
        0.06
      )
      const S = (p + M.ph) % 4
      const F = clamp((S - 0.6) / 0.75, 0, 1)
      const T = P.clone()
      const b = groundPoint(e + M.u, n + 8.75, 1.6)
      const k = T.clone().lerp(b, F)
      k.y += Math.sin(F * Math.PI) * 1.2
      const _ = b.clone().sub(T).normalize()
      _.y += Math.cos(F * Math.PI) * 0.35
      _.normalize()
      if (S < 0.6) {
        v.copy(P).add(vector(0, 0, -0.5))
        context.rods.set(M.ar, v, y.copy(v).add(vector(0, 0, 1)), 0.035)
      } else
        context.rods.set(
          M.ar,
          v.copy(k).addScaledVector(_, -0.6),
          y.copy(k).addScaledVector(_, 0.4),
          0.035
        )
      M.it.bob = S < 0.6 ? 0.04 : 0
      context.P.write(M.it)
    }
    f.forEach((M, R) => {
      M.a += m * 0.32
      const P = e + Math.cos(M.a) * 18
      const S = n + Math.sin(M.a) * 16.5
      M.it.p.copy(groundPoint(P, S))
      M.it.rot = -(M.a + Math.PI / 2 + 0.06)
      M.it.bob = Math.abs(Math.sin(p * 4.5 + R)) * 0.25
      context.Hs.write(M.it)
      g[R]?.p.copy(
        groundPoint(
          P - Math.cos(M.a + Math.PI / 2) * 1.2,
          S - Math.sin(M.a + Math.PI / 2) * 1.2,
          0.3
        )
      )
    })
  })
  return { squads: c, riders: f }
}
function ring(context) {
  const [e, n] = sites.bullRing
  const i = localTransform(e, n)
  const s = []
  const o = e - 3
  const r = n + 3
  groundPolygon(s, scatter(e, n, 20, 19, 23), sand)
  groundPolygon(s, scatter(o, r, 8.7, 6.9, 24, 32), '#efe7d4', 0.42)
  const l = (C, L = 1) => [
    o - e + Math.cos(C) * 9 * L,
    r - n + Math.sin(C) * 7.2 * L,
  ]
  const u = 44
  for (let C = 0; C < u; C++) {
    const L = (C / u) * tau
    const V = ((C + 1) / u) * tau
    const K = (L + V) / 2
    if (Math.abs(range(K, Math.PI)) < 0.2 || Math.abs(range(K, 0)) < 0.17)
      continue
    const [et, nt] = l(L, 1.28)
    const [J, st] = l(V, 1.28)
    const pt = Math.hypot(J - et, st - nt)
    s.push([
      box(pt + 0.2, 1.3, 2.6),
      canvasTan,
      i((et + J) / 2, (nt + st) / 2, 0.25, -Math.atan2(st - nt, J - et)),
    ])
    const [B, W] = l(L, 1.02)
    const [Y, z] = l(V, 1.02)
    s.push([box(0.16, 2, 0.16), colors.woodDark, i(B, W, 0.9)])
    for (const G of [0.8, 1.6])
      s.push([
        box(Math.hypot(Y - B, z - W) + 0.1, 0.12, 0.12),
        colors.wood,
        i((B + Y) / 2, (W + z) / 2, G, -Math.atan2(z - W, Y - B)),
      ])
  }
  {
    const [C, L] = l(Math.PI, 1.2)
    for (const V of [-1, 1])
      s.push([box(0.8, 3.4, 0.8), colors.granite, i(C, L + V * 1.4, 1.5)])
    s.push([box(1.4, 0.5, 3.6), colors.granite2, i(C, L, 3.3)])
    s.push([hipRoof(2.4, 4.4, 1.3), colors.tile, i(C, L, 3.55)])
    for (const V of [-1, 1]) {
      for (let K = 0; K < 5; K++)
        s.push([
          box(0.16, 2, 0.16),
          colors.woodDark,
          i(C - 1.5 - K * 1.5, L + V * 1.1, 0.9),
        ])
      for (const K of [0.7, 1.5])
        s.push([box(6.6, 0.12, 0.12), colors.wood, i(C - 4.5, L + V * 1.1, K)])
    }
  }
  const d = [6, -15]
  const f = [15, -10]
  const g = [2.5, -11.5]
  const v = 5.6
  for (const [C, L] of [d, f]) {
    s.push([
      cylinder(0.1, 0.14, v + 0.6, 6),
      colors.woodDark,
      i(C, L, (v + 0.6) / 2),
    ])
    for (const V of [-1, 1])
      beam(
        s,
        [worldX(e + C), landHeight(e + C, n + L) + v, worldZ(n + L)],
        [
          worldX(e + C + V * 1.2),
          landHeight(e + C, n + L) - 0.1,
          worldZ(n + L - V * 0.3 + (C === d[0] ? -1.6 : 1.6)),
        ],
        0.03,
        0.03,
        wood
      )
  }
  beam(
    s,
    [worldX(e + d[0]), landHeight(e + d[0], n + d[1]) + v, worldZ(n + d[1])],
    [worldX(e + f[0]), landHeight(e + f[0], n + f[1]) + v, worldZ(n + f[1])],
    0.035,
    0.035,
    wood
  )
  s.push([cylinder(0.08, 0.12, 6.6, 6), colors.woodDark, i(g[0], g[1], 3.3)])
  s.push([cylinder(0.45, 0.45, 0.08, 10), colors.wood, i(g[0], g[1], 6.62)])
  for (const [C, L] of [
    [9, -8],
    [12, -13.5],
  ])
    s.push([cylinder(0.36, 0.3, 0.6, 10), '#8a6a4c', i(C, L, 0.3)])
  appendParts(context.scene, s)
  const y = seededRandom(888)
  for (let C = 0; C < 40; C++) {
    const L = (C / 40) * tau + (y() - 0.5) * 0.08
    if (Math.abs(range(L, Math.PI)) < 0.3 || Math.abs(range(L, 0)) < 0.24)
      continue
    const [V, K] = l(L, 1.28 + (y() - 0.5) * 0.12)
    context.P?.add({
      p: groundPoint(e + V, n + K, 0.9),
      rot: Math.PI / 2 - (L + Math.PI),
      tunic: [ivory, '#d9ccad', '#7a6a57', colors.red, colors.paper][
        Math.floor(y() * 5)
      ],
      scale: y() < 0.2 ? 0.72 : 0.95,
    })
  }
  const [m, p] = l(Math.PI, 1.2)
  const E = []
  for (const C of [0, 1]) {
    const L = transform(
      worldX(e + m - 3.2 - C * 3.6),
      landHeight(e + m - 3.2 - C * 3.6, n + p),
      worldZ(n + p),
      0,
      0,
      0,
      1.2
    )
    for (const [V, K, et] of bull({ kind: 'jbull' }))
      E.push([V, K, L.clone().multiply(et)])
    addPerson(
      context,
      e + m - 3.6 - C * 3.6,
      n + p + 2,
      -Math.PI / 2,
      '#7a6a57'
    )
  }
  appendParts(context.scene, E)
  const x = context.B.add({ p: vector(), kind: 'jalli', scale: 1.25 })
  const M = new Walker(context.B, x, o, r, 0, { rateK: 2.4, turn: 2.2, len: 1 })
  let R = 0
  const P = context.fx?.emitter(vector(), {
    kind: 0,
    size: 1.6,
    rate: 9,
    life: 1.6,
    rise: 0.6,
    spread: 1,
    drift: vector(0, 0, 0),
    on: () => (M.v > 2 ? 1 : 0),
  })
  const S = []
  for (let C = 0; C < 8; C++) {
    const L = (C / 8) * tau + 0.3
    const V = o + Math.cos(L) * 9 * 0.72
    const K = r + Math.sin(L) * 7.2 * 0.72
    S.push({
      it: addPerson(
        context,
        V,
        K,
        L + Math.PI,
        [ivory, '#d9ccad', colors.paper][C % 3]
      ),
      x: V,
      y: K,
      hx: V,
      hy: K,
      a: L + Math.PI,
      v: 0,
    })
  }
  const F = addPerson(context, e + d[0], n + d[1], 0, colors.red, {
    scale: 0.8,
  })
  const T = context.rods.add(colors.woodDark)
  const b = context.P?.add({
    p: groundPoint(e + g[0], n + g[1], 6.66),
    rot: 0,
    tunic: ivory,
    scale: 0.7,
  })
  const k = [
    addPerson(context, e + 9, n - 8.8, -2.2, '#7a6a57'),
    addPerson(context, e + 12, n - 12.6, -2.6, colors.paper),
  ]
  for (let C = 0; C < 7; C++)
    addPerson(
      context,
      e + 6 + C * 1.3,
      n - 5.5 - (C % 2) * 1.2,
      -Math.PI / 2 - 0.4,
      [ivory, '#d9ccad', '#7a6a57'][C % 3],
      { scale: C % 3 === 2 ? 0.72 : 0.95 }
    )
  const _ = vector()
  const D = vector()
  context.anim.push((C, L) => {
    const V = L % 22
    const K = V < 15
    R += C * (K ? 0.95 : 0.35)
    const et = 1 + Math.sin(R * 2.3) * 0.12
    const nt = o + Math.cos(R + 0.5) * 9 * 0.66 * et
    const J = r + Math.sin(R + 0.5) * 7.2 * 0.62 * et
    M.goTo(C, nt, J, K ? 6.8 : 2.4, 0.1)
    const st = M.x - o
    const pt = M.y - r
    const B = Math.hypot(st / 7.4, pt / 5.6)
    if (B > 1) {
      M.x = o + st / B
      M.y = r + pt / B
    }
    M.write(K ? Math.sin(L * 9) * 0.05 : 0)
    if (P) P.p.copy(groundPoint(M.x, M.y, 0.3))
    for (const ft of S) {
      if (!ft.it) continue
      const rt = ft.x - M.x
      const O = ft.y - M.y
      const I = Math.hypot(rt, O)
      let { hx: ct, hy: Q } = ft
      let lt = 1.2
      if (I < 6) {
        ct = ft.x + (rt / I) * 4
        Q = ft.y + (O / I) * 4
        lt = 5.2
      }
      const dt = ct - ft.x
      const gt = Q - ft.y
      const yt = Math.hypot(dt, gt)
      ft.v = lerp(ft.v, yt > 0.3 ? lt : 0, 1 - Math.exp(-C * 6))
      if (yt > 0.01) {
        ft.x += (dt / yt) * ft.v * C
        ft.y += (gt / yt) * ft.v * C
      }
      const Et = ft.x - o
      const q = ft.y - r
      const N = Math.hypot(Et / 8.1, q / 6.3)
      if (N > 1) {
        ft.x = o + Et / N
        ft.y = r + q / N
      }
      const it = I < 6 ? Math.atan2(O, rt) : Math.atan2(M.y - ft.y, M.x - ft.x)
      ft.a += range(ft.a, it) * Math.min(1, C * 6)
      movePerson(
        context,
        ft.it,
        ft.x,
        ft.y,
        ft.a,
        0,
        ft.v > 0.6 ? Math.abs(Math.sin(L * 11 + ft.hx)) * 0.16 : 0
      )
    }
    const W = 0.5 - 0.5 * Math.cos(L * 0.32)
    const Y = Math.sin(L * 0.32) >= 0 ? 1 : -1
    const z = lerp(d[0], f[0], W)
    const G = lerp(d[1], f[1], W)
    const ht = Math.atan2(f[1] - d[1], f[0] - d[0]) + (Y > 0 ? 0 : Math.PI)
    const at =
      lerp(landHeight(e + d[0], n + d[1]), landHeight(e + f[0], n + f[1]), W) +
      v
    if (F) {
      F.p.set(worldX(e + z), at + 0.03, worldZ(n + G))
      F.rot = Math.PI / 2 - ht
      F.bob = Math.abs(Math.sin(L * 3)) * 0.05
      context.P.write(F)
      const ft = Math.sin(L * 1.7) * 0.25
      const rt = -Math.sin(ht)
      const O = Math.cos(ht)
      const I = F.p.clone().add(vector(0, 1.15, 0))
      context.rods.set(
        T,
        _.copy(I).add(vector(-rt * 1.9, -ft * 1.9, -O * 1.9)),
        D.copy(I).add(vector(rt * 1.9, ft * 1.9, O * 1.9)),
        0.07
      )
    }
    if (b) {
      b.rot = L * 1.2
      context.P.write(b)
    }
    k.forEach((ft, rt) => {
      if (ft) {
        ft.bob = Math.abs(Math.sin(L * 6 + rt * 1.4)) * 0.12
        context.P.write(ft)
      }
    })
  })
  return { bull: M, men: S }
}
function race(context) {
  const e = laneRoute(24, 36, 200)
  const n = [-1.15, 1.15].map((o, r) => {
    const a = context.R.add({
      p: vector(),
      kind: 'rekla',
      scale: 1,
      phase: r * 2,
    })
    const [c, l, u] = e.at(0)
    const d = new Walker(
      context.R,
      a,
      c - Math.sin(u) * o,
      l + Math.cos(u) * o,
      u,
      { rateK: 2.4, turn: 1.6, len: 2.2 }
    )
    return {
      w: d,
      side: o,
      dust: context.fx?.emitter(vector(), {
        kind: 0,
        size: 2,
        rate: 10,
        life: 2.2,
        rise: 0.6,
        spread: 1.4,
        drift: vector(0, 0, 0),
        on: () => (d.v > 3 ? 1 : 0),
      }),
    }
  })
  const i = seededRandom(24)
  for (const [o, r] of [
    [0, 8],
    [e.total, 14],
    [e.total * 0.5, 6],
  ]) {
    const [a, c, l] = e.at(o)
    for (let u = 0; u < r; u++) {
      const d = u % 2 ? 1 : -1
      const f = (Math.floor(u / 2) - r / 4) * 1.5
      const g = 2.6 + i() * 1.2
      const v = a + Math.cos(l) * f - Math.sin(l) * g * d
      const y = c + Math.sin(l) * f + Math.cos(l) * g * d
      addPerson(
        context,
        v,
        y,
        l + (d > 0 ? -Math.PI / 2 : Math.PI / 2),
        [ivory, '#d9ccad', '#7a6a57', colors.paper][u % 4],
        { scale: i() < 0.2 ? 0.72 : 0.95 }
      )
    }
  }
  {
    const [o, r, a] = e.at(e.total - 2)
    const c = []
    banner(
      c,
      context.flags,
      o - Math.sin(a) * 3.4,
      r + Math.cos(a) * 3.4,
      0,
      0,
      5,
      -a,
      colors.red
    )
    banner(
      c,
      context.flags,
      o + Math.sin(a) * 3.4,
      r - Math.cos(a) * 3.4,
      0,
      0,
      5,
      -a,
      colors.red
    )
    appendParts(context.scene, c)
  }
  const s = { st: 'race', t: 0, s: 0 }
  context.anim.push((o) => {
    s.t += o
    if (s.st === 'race') {
      s.s += o * 8.5
      if (s.s >= e.total) {
        s.s = e.total
        s.st = 'rest'
        s.t = 0
      }
    } else if (s.st === 'rest' && s.t > 7) {
      s.st = 'back'
      s.t = 0
    } else if (s.st === 'back') {
      s.s -= o * 2.2
      if (s.s <= 0) {
        s.s = 0
        s.st = 'wait'
        s.t = 0
      }
    } else if (s.st === 'wait' && s.t > 8) {
      s.st = 'turn'
      s.t = 0
    } else if (s.st === 'turn' && s.t > 5) {
      s.st = 'race'
      s.t = 0
    }
    n.forEach((a, c) => {
      const l =
        s.st === 'race'
          ? Math.sin(s.t * 0.35 + c * Math.PI) * 3.5 + (c ? 1.2 : 0)
          : 0
      const u = s.st === 'race' ? 5 : s.st === 'back' ? -3 : 0
      const [d, f, g] = e.at(clamp(s.s + l + u, 0, e.total))
      const v = d - Math.sin(g) * a.side
      const y = f + Math.cos(g) * a.side
      const m = a.w
      if (s.st === 'rest' || s.st === 'wait') m.goTo(o, v, y, 0.8, 0.6, false)
      else if (s.st === 'turn') {
        m.v = 0
        m.faceTo(o, g)
      } else m.goTo(o, v, y, s.st === 'race' ? 9.5 : 2.4, 0.3)
      m.write()
      a.dust?.p.copy(
        groundPoint(m.x - Math.cos(m.a) * 1.5, m.y - Math.sin(m.a) * 1.5, 0.3)
      )
    })
  })
  return { carts: n, S: s }
}
function lanes(context) {
  const e = []
  for (const [n, i, s, o, r, a] of [
    [16, 30, 175, 'cane', 1, 0],
    [18, 105, 228, 'kids', 0.9, 40],
  ]) {
    const c = laneRoute(n, i, s)
    const l = context.E.add({ p: vector(), kind: o, scale: 0.92 })
    const [u, d, f] = c.at(0)
    const g = new Walker(context.E, l, u, d, f, { turn: 0.7 })
    const v = addPerson(context, u, d, f, '#7a6a57')
    const y = { s: a % c.total, dir: 1, pause: 0 }
    e.push({ w: g, S: y })
    context.anim.push((m, p) => {
      if (y.pause > 0) y.pause -= m
      else {
        y.s += y.dir * r * m
        if (y.s > c.total || y.s < 0) {
          y.s = clamp(y.s, 0, c.total)
          y.dir *= -1
          y.pause = 6
        }
      }
      const [E, x] = c.at(y.s + y.dir * 4)
      g.goTo(m, E, x, y.pause > 0 ? 0 : r * 1.1, 2)
      g.write()
      const M = Math.cos(g.a)
      const R = Math.sin(g.a)
      movePerson(
        context,
        v,
        g.x + M * 5.2 - R * 0.9,
        g.y + R * 5.2 + M * 0.9,
        g.a,
        0,
        g.v > 0.2 ? Math.abs(Math.sin(p * 6)) * 0.1 : 0
      )
    })
  }
  return e
}
function shoreModel() {
  const t = []
  t.push([
    new SphereGeometry(1, 16, 6, 0, tau, Math.PI / 2, Math.PI / 2),
    '#7d6a52',
    transform(0, 0.7, 0, 0, 0, 0, 3.6, 0.75, 0.95),
  ])
  t.push([
    new SphereGeometry(1, 16, 6, 0, tau, Math.PI / 2, Math.PI / 2),
    '#5e4f3e',
    transform(0, 0.7, 0, 0, 0, 0, -3.5, 0.7, 0.88),
  ])
  t.push([
    new TorusGeometry(1, 0.06, 4, 24),
    '#4a4035',
    transform(0, 0.7, 0, Math.PI / 2, 0, 0, 3.6, 0.95, 1),
  ])
  for (const e of [-1.4, 0, 1.4])
    t.push([box(0.22, 0.08, 1.6), colors.wood, transform(e, 0.55, 0)])
  t.push([cone(0.18, 0.9, 5), '#7d6a52', transform(3.6, 1.05, 0, 0, 0, -1.2)])
  for (const e of [-1, 1])
    t.push([
      cylinder(0.04, 0.04, 3.6, 4),
      colors.woodDark,
      transform(0.4 * e, 0.85, 0.5 * e, Math.PI / 2 - 0.3 * e, 0, 0.1),
    ])
  return t
}
function mastModel() {
  const t = []
  t.push([
    cylinder(0.13, 0.18, 15, 7),
    colors.woodDark,
    transform(3, 0, 0, 0, 0, Math.PI / 2),
  ])
  t.push([
    cylinder(0.09, 0.12, 8, 6),
    colors.wood,
    transform(6.5, 0.9, 0, 0, 0, Math.PI / 2 - 0.12),
  ])
  const e = [10.4, 0, 0]
  const n = 4.8
  const i = 3.5
  const s = [
    [e[0] - i, -n, -i],
    [e[0] + i, -n, -i],
    [e[0] + i, -n, i],
    [e[0] - i, -n, i],
  ]
  for (const o of s) beam(t, [e[0], e[1] + 0.1, 0], o, 0.05, 0.07, colors.wood)
  for (let o = 0; o <= 6; o++) {
    const r = -i + (o * 2 * i) / 6
    const a = 0.4 * (1 - (r / i) ** 2)
    t.push([box(2 * i, 0.07, 0.07), '#3e352c', transform(e[0], -n - a, r)])
    t.push([box(0.07, 0.07, 2 * i), '#3e352c', transform(e[0] + r, -n - a, 0)])
  }
  for (const o of [-0.5, -0.2, 0.2, 0.5]) {
    beam(t, [-4.4, 0, o], [-4.4, -2.4 - Math.abs(o) * 2, o], 0.025, 0.025, wood)
    t.push([
      sphere(0.32, 7, 5),
      colors.granite2,
      transform(-4.4, -2.6 - Math.abs(o) * 2, o),
    ])
  }
  return t
}
function shore(context) {
  const i = []
  const s = (b) => {
    for (let k = 60; k < 160; k += 0.25) if (shoreDistance(b, k) > 0.2) return k
    return 100
  }
  const o = (b, k) => {
    const _ = shoreDistance(b + 2, k) - shoreDistance(b - 2, k)
    const D = shoreDistance(b, k + 2) - shoreDistance(b, k - 2)
    return Math.atan2(-D, -_)
  }
  const r = []
  for (const b of [1446, 1463, 1480]) {
    const k = s(b) + 1.2
    const _ = o(b, k)
    const D = Math.max(landHeight(b, k), 0.6)
    const C = transform(worldX(b), 0, worldZ(k), 0, -_, 0)
    const L = (V, K, et) => new Vector3(V, K, et).applyMatrix4(C)
    for (const [V, K] of [
      [-2, -1.8],
      [-2, 1.8],
      [1.6, -1.8],
      [1.6, 1.8],
    ])
      i.push([
        cylinder(0.12, 0.14, D + 3.2, 6),
        colors.woodDark,
        C.clone().multiply(transform(V, (D + 3.2) / 2 - 2, K)),
      ])
    i.push([
      box(4.4, 0.25, 4.2),
      colors.wood,
      C.clone().multiply(transform(-0.2, D + 1.2, 0)),
    ])
    for (const V of [-1, 1])
      beam(
        i,
        L(-0.2, D + 1.3, V * 1.6).toArray(),
        L(0.6, D + 4.6, V * 0.25).toArray(),
        0.1,
        0.12,
        colors.woodDark
      )
    i.push([
      box(0.3, 0.3, 0.9),
      colors.woodDark,
      C.clone().multiply(transform(0.6, D + 4.6, 0)),
    ])
    i.push([
      box(4, 0.12, 0.8),
      colors.wood,
      C.clone().multiply(transform(-4, D + 0.55, 0, 0, 0, 0.3)),
    ])
    r.push({
      pv: L(0.6, D + 4.75, 0),
      a: _,
      ph: r.length * 5.3,
      men: [
        addPerson(
          context,
          mapX(L(-1, 0, 0.9).x),
          mapY(L(-1, 0, 0.9).z),
          _,
          ivory
        ),
        addPerson(
          context,
          mapX(L(-1.6, 0, -0.8).x),
          mapY(L(-1.6, 0, -0.8).z),
          _,
          '#7a6a57'
        ),
      ],
      deckY: D + 1.33,
    })
  }
  const a = shoreModel()
  for (const [b, k, _] of [
    [1452, 3.2, 0.2],
    [1471, 3.6, -0.15],
    [1488, 3, 0.4],
  ]) {
    const D = s(b) + k
    const C = o(b, D)
    const L = transform(
      worldX(b),
      landHeight(b, D) - 0.25,
      worldZ(D),
      0.06,
      -C + Math.PI / 2 + _,
      0
    )
    for (const [V, K, et] of a) i.push([V, K, L.clone().multiply(et)])
  }
  for (const [b, k] of [
    [1458, 3],
    [1476, 3.2],
  ]) {
    const _ = s(b) + k
    for (let D = 0; D < 3; D++)
      i.push([
        cylinder(0.35, 0.28, 0.45, 8),
        straw,
        transform(
          worldX(b + D * 0.9),
          landHeight(b + D * 0.9, _) + 0.2,
          worldZ(_ + (D % 2) * 0.6)
        ),
      ])
    addPerson(context, b + 1.2, _ + 1.4, -Math.PI / 2, '#7a6a57', {
      scale: 0.9,
    })
  }
  const c = []
  const l = []
  const u = world.parcels.filter((b) =>
    b.poly.some(([k, _]) => k > 1590 && k < 1700 && _ < 150)
  )
  const d = (b, k) => {
    for (let _ = k; _ < k + 14; _ += 0.5)
      if (u.some((D) => insidePolygon(b, _, D.poly))) return _
    return k + 14
  }
  for (let b = 0; b < 5; b++) {
    const k = 1612 + b * 11
    const _ = k + 10
    let D = 0
    let C = 999
    for (let L = k; L <= _; L += 1) D = Math.max(D, s(L))
    for (let L = k; L <= _; L += 1) C = Math.min(C, d(L, D))
    l.push([(k + _) / 2, D - 0.2])
    for (const [L, V, K] of [
      [D - 6.6, D - 0.6, true],
      [D + 0.2, Math.min(D + 6.2, C - 1.4), false],
    ]) {
      if (V - L < 3) continue
      let et = -9
      let nt = 99
      for (let G = k; G <= _; G += 1)
        for (let ht = L; ht <= V; ht += 1) {
          const at = sampleHeight(G, ht)
          et = Math.max(et, at)
          nt = Math.min(nt, at)
        }
      const J = Math.max(K ? 0.55 : 0.9, et + 0.08)
      const st = Math.min(nt, 0) - 1
      const pt = (k + _) / 2
      const B = (L + V) / 2
      const W = _ - k
      const Y = V - L
      const z = (b + (K ? 0 : 2)) % 3
      i.push([
        box(W, J - st, Y),
        z === 0 ? '#d2cdc0' : z === 1 ? '#eae6dc' : '#f6f3ec',
        transform(worldX(pt), (J + st) / 2, worldZ(B)),
      ])
      for (const G of [-1, 1]) {
        i.push([
          box(W + 0.7, 0.32, 0.55),
          canvasTan,
          transform(worldX(pt), J + 0.1, worldZ(B + (G * Y) / 2)),
        ])
        i.push([
          box(0.55, 0.32, Y + 0.7),
          canvasTan,
          transform(worldX(pt + (G * W) / 2), J + 0.1, worldZ(B)),
        ])
      }
      if (K)
        for (let G = 0; G < 2; G++)
          i.push([
            cone(0.7, 0.95, 8),
            '#fbf8ef',
            transform(worldX(k + 3 + G * 4), J + 0.62, worldZ(V + 0.3)),
          ])
      c.push({ mx: pt, my: B, top: J, x0: k, x1: _, y0: L, y1: V, sea: K })
    }
  }
  const f = 1675.5
  const g = s(1675.5) + 5.5
  l.push([f - 3.2, g])
  i.push([
    cone(3, 3.2, 12),
    '#fbf8ef',
    transform(worldX(f), landHeight(f, g) + 1.5, worldZ(g)),
  ])
  i.push([
    cone(4.4, 1.7, 4),
    straw,
    transform(worldX(f), landHeight(f, g) + 4.8, worldZ(g), 0, Math.PI / 4, 0),
  ])
  for (const [b, k] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    i.push([
      box(0.14, 4.2, 0.14),
      colors.woodDark,
      transform(
        worldX(f + b * 2.7),
        landHeight(f + b * 2.7, g + k * 2.7) + 2,
        worldZ(g + k * 2.7)
      ),
    ])
  const v = (b, k) => {
    let _ = landHeight(b, k)
    for (const D of c)
      if (b > D.x0 - 0.6 && b < D.x1 + 0.6 && k > D.y0 - 0.7 && k < D.y1 + 0.7)
        _ = Math.max(_, D.top + 0.26)
    return _
  }
  appendParts(context.scene, i)
  const y = (() => {
    const b = mergeParts(mastModel().map(([_, D, C]) => [_, D, C]))
    const k = new InstancedMesh(
      b,
      inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
      r.length
    )
    k.castShadow = true
    k.frustumCulled = false
    context.scene.add(k)
    return k
  })()
  const m = c.filter((b) => b.sea)
  const p = [0, 2, 3]
    .map(
      (b) =>
        m[b] && {
          it: addPerson(context, m[b].mx, m[b].my, Math.PI / 2, ivory, {
            scale: 0.92,
          }),
          rk: context.rods.add(colors.woodDark),
          p: m[b],
        }
    )
    .filter(Boolean)
  const E = new Formation(l)
  const x = [0, 1, 2].map((b) => ({
    it: addPerson(
      context,
      l[0][0],
      l[0][1],
      0,
      [colors.paper, '#d9ccad', '#7a6a57'][b]
    ),
    bk: context.rods.add(straw),
    s0: (b / 3) * E.total * 0.7,
    ph: b * 7,
  }))
  const M = new Matrix4()
  const R = new Quaternion()
  const P = new Euler()
  const S = vector(1, 1, 1)
  const F = vector()
  const T = vector()
  context.anim.push((b, k) => {
    r.forEach((_, D) => {
      const C = (k + _.ph) % 18
      const L =
        C < 7
          ? 0
          : C < 10.5
            ? smoothstep(C, 7, 10.5)
            : C < 14
              ? 1
              : 1 - smoothstep(C, 14, 17.5)
      const V = lerp(-0.23, 0.3, L)
      P.set(0, -_.a, V, 'YZX')
      R.setFromEuler(P)
      y.setMatrixAt(D, M.compose(_.pv, R, S))
      _.men.forEach((K, et) => {
        if (K) {
          K.p.y = _.deckY + 0
          K.bob = C > 7 && C < 10.5 ? Math.abs(Math.sin(k * 5 + et)) * 0.15 : 0
          context.P.write(K)
        }
      })
    })
    y.instanceMatrix.needsUpdate = true
    for (const _ of p) {
      if (!_.it) continue
      const D = Math.sin(k * 1.6 + _.p.mx)
      _.it.p.set(worldX(_.p.mx - 1.5 + D * 1.5), _.p.top - 0.02, worldZ(_.p.my))
      _.it.rot = 0
      _.it.bob = Math.abs(D) * 0.05
      context.P.write(_.it)
      context.rods.set(
        _.rk,
        F.copy(_.it.p).add(vector(0.2, 1.2, 0.4)),
        T.copy(_.it.p).add(vector(1.6 + D * 0.4, 0.05, 1.4)),
        0.06
      )
    }
    for (const _ of x) {
      if (!_.it) continue
      const D = ((k + _.ph) % 30) / 30
      const C =
        D < 0.5 ? smoothstep(D, 0.04, 0.46) : 1 - smoothstep(D, 0.54, 0.96)
      const L = lerp(_.s0, E.total, C)
      const V = D >= 0.5
      const [K, et, nt] = E.at(L)
      const J = (D > 0.04 && D < 0.46) || (D > 0.54 && D < 0.96)
      _.it.p.set(worldX(K), v(K, et), worldZ(et))
      _.it.rot = Math.PI / 2 - (nt + (V ? Math.PI : 0))
      _.it.bob = J ? Math.abs(Math.sin(k * 6.5 + _.ph)) * 0.1 : 0
      context.P.write(_.it)
      context.rods.disc(
        _.bk,
        F.copy(_.it.p).add(vector(0, 2.02 + _.it.bob, 0)),
        0.42,
        V ? 0.2 : 0.32
      )
    }
  })
  return { nets: r, pans: c }
}
function buildWar(parent, animations, places, effects) {
  staticParts = []
  staticMeshes = []
  const context = {
    scene: parent,
    anim: animations,
    fx: effects,
    P: places?.people,
    puffs: places?.puffs,
    flags: places?.flags,
  }
  context.E = new Herd(parent, 64, warAnimal)
  context.Hs = new Herd(parent, 16, horse)
  context.B = new Herd(parent, 6, bull)
  context.R = new Herd(parent, 2, rider)
  context.rods = new Rods(parent, 72)
  context.logs = new Logs(parent, 6)
  context.gate = gateModel(parent)
  const nearBuilding = spatialLookup(
    [...world.houses, ...world.farms, ...world.chapels, ...world.windmills].map(
      ([c, l]) => [c, l]
    ),
    20
  )
  const nearRoad = spatialLookup(roadPoints(Object.values(world.roads)), 10)
  context.clear = (c, l, u = 16) =>
    nearBuilding(c, l, u) || nearRoad(c, l, Math.min(7, u))
  const groups = {
    herds: herds(context),
    timber: timberCamp(context),
    kheddah: kheddah(context),
    school: school(context),
    cantonment: cantonment(context),
    drill: drill(context),
    ring: ring(context),
    race: race(context),
    lanes: lanes(context),
    shore: shore(context),
    E: context.E,
  }
  flushParts(parent)
  flushMeshes(parent)
  animations.push(() => context.rods.flush())
  return groups
}
export { buildWar }
