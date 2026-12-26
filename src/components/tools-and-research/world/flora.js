import {
  Vector3,
  CylinderGeometry,
  Quaternion,
  BufferGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  SphereGeometry,
  ConeGeometry,
  BoxGeometry,
  InstancedMesh,
  Color,
  Group,
  Matrix4,
  Euler,
  DoubleSide,
  MathUtils,
} from 'three'
import {
  mergeParts,
  jitterVertices,
  transform,
  nearSite,
  growingMaterial,
  depthMaterial,
  simplifyParts,
} from './models'
import {
  seededRandom,
  world,
  worldX,
  groundHeight,
  worldZ,
  sampleLayer,
  sampleHeight,
  insidePolygon,
} from './world'
import { inkMaterial } from './materials'
import { cattle } from './actors'
const tau = Math.PI * 2
const straw = '#cdc19b'
const dryGrass = '#ddd0ae'
const paleGrass = '#e6dbbd'
const bark = '#8d7759'
const olive = '#9b8a70'
const ochre = '#a8946c'
function branch(t, e, n, i, s = 6) {
  const o = new Vector3(e[0] - t[0], e[1] - t[1], e[2] - t[2])
  const r = o.length()
  const a = new CylinderGeometry(i, n, r, s, 1)
  a.applyQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), o.normalize())
  )
  a.translate((t[0] + e[0]) / 2, (t[1] + e[1]) / 2, (t[2] + e[2]) / 2)
  return a
}
function addBranches(t, e, n, i, s, o, r) {
  const a = Math.cos(e)
  const c = Math.sin(e)
  const l = -c
  const u = a
  const d = []
  for (let v = 0; v <= r; v++) {
    const y = v / r
    const m = n * y
    const p = i * 4 * y * (1 - y) - s * y * y
    const E = o * Math.sin(Math.PI * Math.pow(y, 0.75)) * (v % 2 ? 0.5 : 1)
    const x = [t[0] + a * m, t[1] + p, t[2] + c * m]
    const M = E * 0.55
    d.push([
      x,
      [x[0] + l * E, x[1] - M, x[2] + u * E],
      [x[0] - l * E, x[1] - M, x[2] - u * E],
    ])
  }
  const f = []
  for (let v = 0; v < r; v++) {
    const [y, m, p] = d[v]
    const [E, x, M] = d[v + 1]
    f.push(
      ...y,
      ...m,
      ...E,
      ...m,
      ...x,
      ...E,
      ...y,
      ...E,
      ...p,
      ...p,
      ...E,
      ...M
    )
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(f, 3))
  g.computeVertexNormals()
  return g
}
function addFronds(t, e, n, i, s, o, r) {
  const a = Math.cos(e)
  const c = Math.sin(e)
  const l = -c
  const u = a
  const d = (y) => [
    t[0] + a * n * y,
    t[1] + i * 4 * y * (1 - y) - s * y * y,
    t[2] + c * n * y,
  ]
  const f = []
  for (let y = 0; y < r; y++) {
    const m = d(y / r)
    const p = d((y + 1) / r)
    f.push(
      m[0] + l * 0.05,
      m[1],
      m[2] + u * 0.05,
      p[0] + l * 0.02,
      p[1],
      p[2] + u * 0.02,
      m[0] - l * 0.05,
      m[1],
      m[2] - u * 0.05,
      m[0] - l * 0.05,
      m[1],
      m[2] - u * 0.05,
      p[0] + l * 0.02,
      p[1],
      p[2] + u * 0.02,
      p[0] - l * 0.02,
      p[1],
      p[2] - u * 0.02
    )
  }
  const g = r * 4
  for (let y = 1; y < g; y++) {
    const m = y / g
    const p = d(m)
    const E = o * Math.sin(Math.PI * Math.pow(m, 0.7)) * (0.85 + 0.15 * (y % 2))
    const x = d(Math.min(1, m + 0.06 / n))
    for (const M of [-1, 1]) {
      const R = [
        p[0] + l * E * M + a * E * 0.5,
        p[1] - E * 0.55,
        p[2] + u * E * M + c * E * 0.5,
      ]
      f.push(...p, ...x, ...R)
    }
  }
  const v = new BufferGeometry()
  v.setAttribute('position', new Float32BufferAttribute(f, 3))
  v.computeVertexNormals()
  return v
}
function addCrown(t, e, n, i, s, o = 2.4) {
  const r = new Vector3().crossVectors(e, n).normalize()
  const a = []
  for (let l = 0; l < i; l++) {
    const u = -o / 2 + (l * o) / (i - 1)
    const d = e
      .clone()
      .multiplyScalar(Math.cos(u))
      .addScaledVector(n, Math.sin(u))
    const f = new Vector3().crossVectors(d, r).normalize()
    const g = t.clone().addScaledVector(f, 0.025)
    const v = t.clone().addScaledVector(f, -0.025)
    const y = t.clone().addScaledVector(d, s)
    const m = y.clone().addScaledVector(f, 0.075).addScaledVector(r, -0.08)
    const p = y.clone().addScaledVector(f, -0.075).addScaledVector(r, -0.08)
    a.push(
      ...g.toArray(),
      ...m.toArray(),
      ...p.toArray(),
      ...g.toArray(),
      ...p.toArray(),
      ...v.toArray()
    )
  }
  const c = new BufferGeometry()
  c.setAttribute('position', new Float32BufferAttribute(a, 3))
  c.computeVertexNormals()
  return c
}
function treeModel(t) {
  const e = []
  const i = t === 2 ? 3 : t === 1 ? 4 : 6
  const s = (c) => [0.75 * Math.pow(c, 1.8), 5.4 * c, 0]
  for (let c = 0; c < i; c++)
    e.push([
      branch(
        s(c / i),
        s((c + 1) / i),
        0.1 - 0.03 * (c / i),
        0.1 - 0.03 * ((c + 1) / i),
        t === 2 ? 4 : 6
      ),
      c % 2 ? olive : bark,
    ])
  const o = s(1)
  const r = t === 0 ? 12 : t === 1 ? 8 : 6
  const a = t === 0 ? 6 : t === 1 ? 3 : 2
  for (let c = 0; c < r; c++) {
    const l = (c / r) * tau + (c % 2) * 0.22
    const u = c % 4 === 0
    const d = c % 5 === 3
    const f = u ? 1.9 : 2.5
    const g = u ? 1.1 : 0.7
    const v = u ? 0.35 : d ? 2.6 : 1.6
    e.push([
      t === 0
        ? addFronds(o, l, f, g, v, u ? 0.5 : 0.68, 5)
        : addBranches(o, l, f, g, v, u ? 0.24 : 0.33, a),
      d ? ochre : c % 3 ? straw : dryGrass,
    ])
  }
  if (t === 0) {
    e.push([
      new IcosahedronGeometry(0.22, 0).translate(o[0], o[1] + 0.1, o[2]),
      paleGrass,
    ])
    for (let c = 0; c < 4; c++)
      e.push([
        new SphereGeometry(0.1, 6, 4).translate(
          o[0] + Math.cos(c * 1.7) * 0.18,
          o[1] - 0.2,
          Math.sin(c * 1.7) * 0.18
        ),
        '#7d6b52',
      ])
  }
  return mergeParts(e.map(([c, l]) => [c, l]))
}
function canopyModel(t) {
  const e = []
  e.push([branch([0, 0, 0], [0, 2.25, 0], 0.13, 0.1, t === 2 ? 4 : 7), bark])
  e.push([branch([0, 2.25, 0], [0, 5, 0], 0.1, 0.1, t === 2 ? 4 : 7), olive])
  if (t < 2)
    e.push([
      new ConeGeometry(0.4, 0.8, 7).rotateX(Math.PI).translate(0, 4.8, 0),
      ochre,
    ])
  if (t === 2) {
    e.push([
      jitterVertices(new IcosahedronGeometry(0.8, 0), 0.35, 21).translate(
        0,
        5.45,
        0
      ),
      straw,
    ])
    return mergeParts(e)
  }
  const i = t === 0 ? 17 : 10
  const s = t === 0 ? 7 : 4
  const o = new Vector3(0, 5.15, 0)
  const r = new Vector3(0, 1, 0)
  for (let a = 0; a < i; a++) {
    const c = 0.97 - (a / (i - 1)) * 1.35
    const l = Math.sqrt(Math.max(0, 1 - c * c))
    const u = a * 2.4
    const d = new Vector3(Math.cos(u) * l, c, Math.sin(u) * l).normalize()
    const f = o.clone().addScaledVector(d, 0.5)
    if (t === 0)
      e.push([branch(o.toArray(), f.toArray(), 0.03, 0.025, 4), olive])
    const g = new Vector3().crossVectors(d, r)
    if (g.lengthSq() < 0.001) g.set(1, 0, 0)
    g.normalize()
    e.push([addCrown(f, d, g, s, 0.78), a % 2 ? straw : dryGrass])
  }
  return mergeParts(e)
}
function palmModel(t = 1) {
  const e = seededRandom(53)
  const n = []
  n.push([branch([0, 0, 0], [0, 2, 0], 0.34, 0.26, 8), bark])
  for (let o = 0; o < 5; o++) {
    const r = (o / 5) * tau
    n.push([
      branch(
        [0, 1.8, 0],
        [Math.cos(r) * 1.5, 2.45, Math.sin(r) * 1.5],
        0.13,
        0.07,
        5
      ),
      bark,
    ])
  }
  const i = t === 0 ? 7 : 13
  for (let o = 0; o < i; o++) {
    const r = (o / i) * tau + e() * 0.4
    const a = 0.8 + e() * 1.4
    n.push([
      branch(
        [Math.cos(r) * a, 0, Math.sin(r) * a],
        [Math.cos(r) * a, 2.35, Math.sin(r) * a],
        0.05 + e() * 0.03,
        0.03,
        4
      ),
      olive,
    ])
  }
  const s = t === 0 ? 7 : 12
  for (let o = 0; o < s; o++) {
    const r = o === 0 ? 0 : o < 5 ? 1 : 2
    const a = o * 2.4 + 0.3
    const c = r === 0 ? 0 : r === 1 ? 0.95 : 1.75 + e() * 0.2
    const l = r === 2 ? 0.72 : 0.85
    n.push([
      jitterVertices(new IcosahedronGeometry(l, t === 0 ? 0 : 1), 0.3, 60 + o),
      o % 3 ? dryGrass : o % 2 ? straw : paleGrass,
      transform(
        Math.cos(a) * c,
        2.75 + (2 - r) * 0.28 + e() * 0.2,
        Math.sin(a) * c,
        0,
        e() * 3,
        0,
        1.15,
        0.72,
        1.15
      ),
    ])
  }
  return mergeParts(n)
}
function shrubModel(t) {
  const e = []
  if (t === 2)
    return mergeParts([
      [
        jitterVertices(new IcosahedronGeometry(0.62, 0), 0.3, 31),
        dryGrass,
        transform(0, 2.3, 0, 0, 0, 0, 1, 1.9, 1),
      ],
    ])
  e.push([
    new CylinderGeometry(0.07, 0.13, 1.8, t === 1 ? 4 : 6),
    bark,
    transform(0, 0.85, 0),
  ])
  ;[
    [0.6, 1.95, 0, 0],
    [0.5, 2.55, 0.15, 0.1],
    [0.38, 3.05, -0.1, -0.05],
  ]
    .slice(0, t === 1 ? 2 : 3)
    .forEach(([i, s, o, r], a) =>
      e.push([
        jitterVertices(new IcosahedronGeometry(i, 0), 0.32, 31 + a),
        [straw, dryGrass, paleGrass][a],
        transform(o, s, r, a * 0.7, a, 0, 1, 1.15, 1),
      ])
    )
  return mergeParts(e)
}
function rockModel(t) {
  const e = seededRandom(71)
  const n = []
  ;[
    [1.25, 0, 0.55, 0, 1.25, 0.75, 1],
    [0.95, 1.4, 0.45, 0.7, 1, 0.8, 1],
    [0.8, -1.2, 0.4, 0.9, 1, 0.85, 0.9],
    [0.6, 0.35, 1.55, 0.2, 1, 0.9, 1],
    [0.55, -0.6, 0.3, -1.25, 1, 0.8, 1],
    [0.42, 1.6, 0.25, -0.9, 1, 0.8, 1],
  ]
    .slice(0, t === 2 ? 3 : t === 1 ? 4 : 6)
    .forEach(([s, o, r, a, c, l, u], d) =>
      n.push([
        jitterVertices(
          new IcosahedronGeometry(s, t === 0 && d < 2 ? 1 : 0),
          0.28,
          90 + d
        ),
        d % 2 ? '#cdc2a8' : '#d8cfb9',
        transform(o, r, a, e(), e() * 3, e(), c, l, u),
      ])
    )
  return mergeParts(n)
}
function reedModel() {
  const t = []
  t.push([
    new CylinderGeometry(0.06, 0.09, 1, 4),
    '#b9ad8c',
    transform(0, 0.5, 0),
  ])
  for (let e = 0; e < 6; e++)
    t.push([
      addBranches([0, 0.95, 0], (e / 6) * tau + 0.3, 1.2, 0.75, 0.9, 0.24, 3),
      e % 2 ? straw : dryGrass,
    ])
  return mergeParts(t)
}
function cropModel() {
  const t = []
  for (let e = 0; e < 5; e++) {
    const n = (e / 5) * tau
    const i = Math.cos(n) * 0.14
    const s = Math.sin(n) * 0.14
    t.push([
      branch([i, 0, s], [i * 2.2, 2.1, s * 2.2], 0.035, 0.03, 3),
      e % 2 ? '#b7a985' : '#c7ba96',
    ])
    t.push([
      addBranches([i * 2.1, 1.8, s * 2.1], n, 0.9, 0.35, 0.5, 0.08, 2),
      e % 2 ? straw : dryGrass,
    ])
  }
  return mergeParts(t)
}
function tuftModel() {
  return mergeParts([
    [
      new SphereGeometry(1, 8, 6),
      '#efe9dc',
      transform(0, 0.62, 0, 0, 0, 0, 0.48, 0.23, 0.2),
    ],
    [
      new CylinderGeometry(0.07, 0.09, 0.32, 5),
      '#efe9dc',
      transform(0.42, 0.78, 0, 0, 0, -0.8),
    ],
    [
      new SphereGeometry(1, 7, 5),
      '#efe9dc',
      transform(0.58, 0.88, 0, 0, 0, -0.5, 0.17, 0.1, 0.09),
    ],
    [
      new ConeGeometry(0.03, 0.22, 4),
      '#3e352c',
      transform(0.52, 1.02, 0.05, 0.3, 0, 0.5),
    ],
    [
      new ConeGeometry(0.03, 0.22, 4),
      '#3e352c',
      transform(0.52, 1.02, -0.05, -0.3, 0, 0.5),
    ],
    [
      new BoxGeometry(0.16, 0.04, 0.22),
      '#efe9dc',
      transform(0.52, 0.86, 0, 0.25, 0, -0.3),
    ],
    [
      new ConeGeometry(0.03, 0.12, 4),
      '#3e352c',
      transform(0.66, 0.74, 0, 0, 0, 3.1),
    ],
    [
      new ConeGeometry(0.03, 0.18, 4),
      '#efe9dc',
      transform(-0.46, 0.75, 0, 0, 0, 0.8),
    ],
    ...[
      [0.28, 0.1],
      [0.28, -0.1],
      [-0.28, 0.1],
      [-0.28, -0.1],
    ].map(([n, i]) => [
      new CylinderGeometry(0.03, 0.025, 0.5, 4),
      '#efe9dc',
      transform(n, 0.25, i),
    ]),
  ])
}
const groves = []
const fieldPoints = []
const cropTypes = {
  ROWS: 0,
  DENSE: 1,
  CROSS: 2,
  MEADOW: 3,
  PLOUGH: 4,
  WHEAT: 5,
  ORCHARD: 6,
  FALLOW: 7,
  PIXELS: 8,
}
const clearings = [
  [923, 641, 19],
  [1131, 741, 19],
  [717, 339, 18],
]
const nearClearing = (t, e, n = 0) =>
  clearings.some(([i, s, o]) => (t - i) ** 2 + (e - s) ** 2 < (o + n) ** 2)
let parcelMap = null
export function clearFlora() {
  parcelMap = null
  groves.length = 0
  fieldPoints.length = 0
}
function parcelUses() {
  if (parcelMap) return parcelMap
  const t = seededRandom(4243)
  parcelMap = new Map()
  for (const e of world.parcels) {
    const n = t()
    const i = e.poly.map((a) => a[0])
    const s = e.poly.map((a) => a[1])
    const o = (Math.min(...i) + Math.max(...i)) / 2
    const r = (Math.min(...s) + Math.max(...s)) / 2
    if (
      o > 1755 ||
      e.poly.some(([a, c]) => nearSite(a, c, 3) || nearClearing(a, c, 2)) ||
      nearSite(o, r, 6)
    )
      continue
    if (e.kind === cropTypes.WHEAT)
      parcelMap.set(e, n < 0.36 ? 'trans' : n < 0.54 ? 'planted' : 'harvest')
    else if (e.kind === cropTypes.PLOUGH) {
      if (n < 0.22) parcelMap.set(e, 'level')
      else parcelMap.set(e, 'plough')
    } else if (e.kind === cropTypes.FALLOW) {
      if (n < 0.8) parcelMap.set(e, 'plough')
    } else if (e.kind === cropTypes.ROWS || e.kind === cropTypes.CROSS) {
      if (n < 0.2) parcelMap.set(e, 'trans')
      else if (n < 0.36) parcelMap.set(e, 'planted')
      else if (n < 0.46) parcelMap.set(e, 'plough')
    }
  }
  return parcelMap
}
const isRowCrop = (t) => t <= 2
const chunkSize = 150
function hideInstances() {
  this.userData.n = this.count
  this.count = 0
}
function restoreInstances() {
  this.count = this.userData.n
}
class PlantBatch {
  constructor(
    t,
    e,
    n,
    {
      shadow: i = true,
      depth: s = null,
      near: o = 420,
      far: r = 1500,
      shadowDist: a = 1100,
      maxDist: c = 1 / 0,
      cell: l = chunkSize,
    } = {}
  ) {
    this.parent = t
    this.geos = e
    this.mat = n
    this.shadow = i
    this.depth = s
    this.cell = l
    this.near = o
    this.far = r
    this.shadowDist = a
    this.maxDist = c
    this.buckets = new Map()
  }
  add(t, e, n, i = null) {
    if (nearSite(t, e, 2)) return
    const s = Math.floor(t / this.cell) + ',' + Math.floor(e / this.cell)
    if (!this.buckets.has(s)) this.buckets.set(s, [])
    this.buckets.get(s).push([n.clone(), i])
  }
  build() {
    this.meshes = []
    const t = this.geos
    const e = this.shadow && t.length > 1
    for (const [, i] of this.buckets) {
      const s = new InstancedMesh(
        t[Math.min(1, t.length - 1)],
        this.mat,
        i.length
      )
      i.forEach(([o], r) => s.setMatrixAt(r, o))
      if (i.some(([, o]) => o)) {
        const o = new Color()
        i.forEach(([, r], a) => s.setColorAt(a, r || o.setRGB(1, 1, 1)))
      }
      s.receiveShadow = true
      s.castShadow = this.shadow && !e
      if (this.depth) s.customDepthMaterial = this.depth
      s.computeBoundingSphere()
      s.userData.c = s.boundingSphere.center.clone()
      s.userData.r = s.boundingSphere.radius
      this.parent.add(s)
      this.meshes.push(s)
      if (e) {
        const o = new InstancedMesh(t[t.length - 1], this.mat, i.length)
        o.instanceMatrix = s.instanceMatrix
        o.boundingSphere = s.boundingSphere
        o.onBeforeRender = hideInstances
        o.onAfterRender = restoreInstances
        o.castShadow = true
        o.receiveShadow = false
        if (this.depth) o.customDepthMaterial = this.depth
        this.parent.add(o)
        s.userData.sh = o
      }
    }
    this.count = [...this.buckets.values()].reduce((n, i) => n + i.length, 0)
    return this
  }
  update(t) {
    const e = this.geos
    for (const n of this.meshes) {
      const i = Math.max(0, n.userData.c.distanceTo(t.position) - n.userData.r)
      n.visible = i < this.maxDist
      if (e.length > 1)
        n.geometry =
          i < this.near ? e[0] : i < this.far || e.length < 3 ? e[1] : e[2]
      const s = n.userData.sh
      if (s) {
        s.visible = n.visible && i < this.shadowDist
        s.geometry = i < this.near ? e[1] : e[e.length - 1]
      } else n.castShadow = this.shadow && i < this.shadowDist
    }
  }
}
function* buildFlora(parent, quality) {
  const group = new Group()
  group.name = 'flora'
  parent.add(group)
  const random = seededRandom(77)
  const s = new Matrix4()
  const o = new Quaternion()
  const r = new Euler()
  const a = new Vector3()
  const c = new Vector3()
  const l = (gt, yt, Et, q, N = q, it = q, bt = -0.15, St = 0.08) => {
    r.set((random() - 0.5) * St, Et, (random() - 0.5) * St)
    o.setFromEuler(r)
    a.set(worldX(gt), groundHeight(gt, yt) + bt, worldZ(yt))
    c.set(q, N, it)
    return s.compose(a, o, c)
  }
  const u = jitterVertices(new IcosahedronGeometry(1, 2), 0.3, 3)
  const d = jitterVertices(new IcosahedronGeometry(1, 1), 0.26, 3)
  const f = (gt, yt) =>
    mergeParts([
      [gt, dryGrass, transform(0, 1.55, 0, 0, 0, 0, 1.05, 0.84, 1.05)],
      [
        new IcosahedronGeometry(0.6, yt),
        paleGrass,
        transform(0.32, 2.08, -0.28),
      ],
      [
        new IcosahedronGeometry(0.5, yt),
        '#e6dbbd',
        transform(-0.45, 1.86, 0.3),
      ],
      [new CylinderGeometry(0.1, 0.17, 1.1, 6), bark, transform(0, 0.45, 0)],
    ])
  const g = f(u, 1)
  const v = f(d, 0)
  const y = mergeParts([
    [
      jitterVertices(new IcosahedronGeometry(1, 1), 0.3, 5),
      dryGrass,
      transform(0, 1.6, 0, 0, 0, 0, 1.1, 0.9, 1.1),
    ],
  ])
  const m = inkMaterial(null, {
    vertexColors: true,
    hatch: 1.15,
    rim: 1,
    ao: 1,
  })
  const p = inkMaterial(null, {
    vertexColors: true,
    hatch: 1.05,
    rim: 1,
    side: DoubleSide,
  })
  const E = inkMaterial(null, {
    vertexColors: true,
    hatch: 1.2,
    rim: 0.6,
    flat: true,
  })
  const x = new PlantBatch(group, [g, v, y], m)
  const M = new PlantBatch(
    group,
    [shrubModel(0), shrubModel(1), shrubModel(2)],
    m
  )
  const R = new PlantBatch(group, [palmModel(1), palmModel(0), y], m, {
    cell: 600,
  })
  const P = new PlantBatch(
    group,
    [treeModel(0), treeModel(1), treeModel(2)],
    p,
    { near: 260, cell: 300 }
  )
  const S = new PlantBatch(
    group,
    [canopyModel(0), canopyModel(1), canopyModel(2)],
    p,
    { near: 260, cell: 300 }
  )
  const F = new PlantBatch(
    group,
    [rockModel(0), rockModel(1), rockModel(2)],
    E,
    { near: 380, cell: 300 }
  )
  yield 'flora:woods'
  const { W: width, H: height } = world
  const spacing = quality < 1 ? 4.4 : 3.7
  let _ = 0
  for (let gt = spacing / 2; gt < height; gt += spacing)
    for (let yt = spacing / 2; yt < width; yt += spacing) {
      const Et = yt + (random() - 0.5) * spacing * 0.9
      const q = gt + (random() - 0.5) * spacing * 0.9
      const N = (sampleLayer(1, Et, q) - 128) / 4
      if (N < 0.6) continue
      const it = sampleHeight(Et, q)
      if (it < 0.6) continue
      if (N < 3 && random() < 0.35) continue
      const bt =
        Math.sin(Et * 0.031 + Math.sin(q * 0.027) * 2) *
        Math.cos(q * 0.024 - Et * 0.011)
      if (it > 34 + bt * 10 || (it > 22 && random() < 0.25)) {
        const Mt = MathUtils.smoothstep(it, 30, 60)
        if (random() < 0.12 + Mt * 0.28) {
          if (random() < 0.55) continue
          const Ot = 1.5 + random() * 1.4
          F.add(
            Et,
            q,
            l(
              Et,
              q,
              random() * 6.28,
              Ot,
              Ot * (0.8 + random() * 0.4),
              Ot,
              -0.6,
              0.3
            )
          )
          continue
        }
        const Xt = 2.2 + random() * 1.1
        M.add(
          Et,
          q,
          l(Et, q, random() * 6.28, Xt, Xt * (0.95 + random() * 0.35), Xt)
        )
      } else {
        const Mt = 2.5 + random() * 1.3 + Math.min(N, 8) * 0.05
        x.add(
          Et,
          q,
          l(Et, q, random() * 6.28, Mt, Mt * (0.82 + random() * 0.3), Mt)
        )
      }
      _++
    }
  for (let gt = 4; gt < height; gt += 8)
    for (let yt = 4; yt < width; yt += 8) {
      const Et = yt + (random() - 0.5) * 7
      const q = gt + (random() - 0.5) * 7
      const N = sampleHeight(Et, q)
      if (N < 20 || (sampleLayer(1, Et, q) - 128) / 4 > 0.6) continue
      if (random() > MathUtils.smoothstep(N, 20, 44) * 0.7) continue
      const it = 1.6 + random() * 1.8
      F.add(
        Et,
        q,
        l(
          Et,
          q,
          random() * 6.28,
          it,
          it * (0.8 + random() * 0.4),
          it,
          -0.7,
          0.4
        )
      )
    }
  yield 'flora:trees'
  let C = 0
  let L = 0
  let V = 0
  for (const [gt, yt, Et, q] of world.trees) {
    const N = Et * (0.95 + random() * 0.2)
    if (nearClearing(gt, yt, Et)) continue
    if (q === 4 || q === 3) {
      P.add(
        gt,
        yt,
        l(
          gt,
          yt,
          random() * 6.28,
          N * 0.95,
          N * (0.9 + random() * 0.3),
          N * 0.95,
          -0.15,
          0.12
        )
      )
      L++
    } else if (random() < 0.14) {
      R.add(gt, yt, l(gt, yt, random() * 6.28, N, N * 0.95, N))
      C++
    } else
      x.add(
        gt,
        yt,
        l(gt, yt, random() * 6.28, N, N * (0.85 + random() * 0.25), N)
      )
  }
  yield 'flora:bunds'
  let K = 0
  for (const gt of world.hedges) {
    let yt = 3 + random() * 8
    for (let Et = 1; Et < gt.length; Et++) {
      const [q, N] = gt[Et - 1]
      const [it, bt] = gt[Et]
      const St = Math.hypot(it - q, bt - N)
      const Mt = Math.max(1, Math.round(St / 3.2))
      for (let Xt = 0; Xt < Mt; Xt++) {
        const Ot = (Xt + random()) / Mt
        const Vt = q + (it - q) * Ot + (random() - 0.5) * 0.6
        const re = N + (bt - N) * Ot + (random() - 0.5) * 0.6
        if (
          sampleHeight(Vt, re) < 0.5 ||
          (sampleLayer(1, Vt, re) - 128) / 4 > 0.5 ||
          nearClearing(Vt, re, 2)
        )
          continue
        yt -= St / Mt
        if (yt <= 0) {
          yt = 8 + random() * 9
          const Wt = 1.75 + random() * 0.5
          const he = Wt * (0.7 + random() * 0.55)
          S.add(Vt, re, l(Vt, re, random() * 6.28, Wt, he, Wt, -0.15, 0.05))
          groves.push([Vt, re, he * 5])
          V++
          continue
        }
        if (random() < 0.45) continue
        const Nt = 1 + random() * 0.5
        x.add(
          Vt,
          re,
          l(Vt, re, random() * 6.28, Nt * 1.1, Nt * 0.6, Nt * 1.1, -0.55)
        )
        K++
      }
    }
  }
  yield 'flora:groves'
  let et = 0
  for (const gt of world.parcels) {
    if (gt.kind !== cropTypes.ORCHARD) continue
    const yt = random() < 0.55
    const Et = (gt.angle * Math.PI) / 180
    const q = [Math.cos(Et), Math.sin(Et)]
    const N = [-q[1], q[0]]
    const it = gt.poly.map((Vt) => Vt[0])
    const bt = gt.poly.map((Vt) => Vt[1])
    const St = (Math.min(...it) + Math.max(...it)) / 2
    const Mt = (Math.min(...bt) + Math.max(...bt)) / 2
    const Xt = Math.hypot(Math.max(...it) - St, Math.max(...bt) - Mt) + 3
    const Ot = yt ? 6.4 : 5.6
    for (let Vt = -Xt; Vt <= Xt; Vt += Ot)
      for (let re = -Xt; re <= Xt; re += Ot) {
        const Nt = St + q[0] * re + N[0] * Vt
        const Wt = Mt + q[1] * re + N[1] * Vt
        if (
          !insidePolygon(Nt, Wt, gt.poly) ||
          !insidePolygon(Nt + q[0] * 2, Wt + q[1] * 2, gt.poly) ||
          !insidePolygon(Nt - q[0] * 2, Wt - q[1] * 2, gt.poly) ||
          nearClearing(Nt, Wt, 3)
        )
          continue
        if (yt) {
          const he = 1.7 + random() * 0.4
          P.add(
            Nt,
            Wt,
            l(
              Nt,
              Wt,
              random() * 6.28,
              he,
              he * (0.9 + random() * 0.2),
              he,
              -0.15,
              0.06
            )
          )
        } else {
          const he = 1.45 + random() * 0.35
          x.add(
            Nt,
            Wt,
            l(Nt, Wt, random() * 6.28, he, he * 0.8, he, -0.2, 0.04)
          )
        }
        et++
      }
  }
  x.build()
  M.build()
  R.build()
  P.build()
  S.build()
  F.build()
  yield 'flora:reeds'
  const nt = mergeParts([
    [
      new ConeGeometry(0.07, 2.2, 4),
      '#8f7d63',
      transform(0, 1.1, 0, 0.1, 0, 0.12),
    ],
    [
      new ConeGeometry(0.07, 2.6, 4),
      '#8f7d63',
      transform(0.25, 1.3, 0.1, -0.08, 0, -0.15),
    ],
    [
      new ConeGeometry(0.06, 1.8, 4),
      '#8f7d63',
      transform(-0.22, 0.9, -0.1, 0.05, 0, 0.2),
    ],
    [
      new CylinderGeometry(0.09, 0.09, 0.45, 5),
      '#5d5143',
      transform(0.25, 2.55, 0.1, -0.08, 0, -0.15),
    ],
  ])
  const J = []
  for (const [gt, yt] of world.reeds)
    for (let Et = 0; Et < 5; Et++) {
      const q = gt + (random() - 0.5) * 4
      const N = yt + (random() - 0.5) * 4
      if (!nearSite(q, N)) J.push([q, N])
    }
  const st = new InstancedMesh(
    nt,
    growingMaterial(
      inkMaterial(null, { vertexColors: true, hatch: 0.6 }),
      260,
      460
    ),
    J.length
  )
  J.forEach(([gt, yt], Et) => {
    const q = 0.8 + random() * 0.6
    s.compose(
      new Vector3(
        worldX(gt),
        Math.max(groundHeight(gt, yt), 0.5) - 0.1,
        worldZ(yt)
      ),
      new Quaternion().setFromEuler(new Euler(0, random() * 6.28, 0)),
      new Vector3(q, q, q)
    )
    st.setMatrixAt(Et, s)
  })
  st.castShadow = true
  st.customDepthMaterial = depthMaterial(260, 460)
  st.frustumCulled = false
  group.add(st)
  yield 'flora:crops'
  const pt = growingMaterial(
    inkMaterial(null, { vertexColors: true, hatch: 0.9, side: DoubleSide }),
    110,
    260
  )
  const B = depthMaterial(110, 260)
  const W = new PlantBatch(group, [reedModel()], pt, { depth: B, maxDist: 280 })
  const Y = new PlantBatch(group, [cropModel()], pt, { depth: B, maxDist: 280 })
  const z = growingMaterial(
    inkMaterial(null, { vertexColors: true, hatch: 0.7 }),
    90,
    220
  )
  const G = depthMaterial(90, 220)
  const ht = new PlantBatch(
    group,
    [mergeParts(simplifyParts(cattle({ kind: 'cow' }), 0.6))],
    z,
    { depth: G, maxDist: 240, cell: 300 }
  )
  const at = new PlantBatch(
    group,
    [mergeParts(simplifyParts(cattle({ kind: 'sit' }), 0.6))],
    z,
    { depth: G, maxDist: 240, cell: 300 }
  )
  const ft = new PlantBatch(group, [tuftModel()], z, {
    depth: G,
    maxDist: 240,
    cell: 300,
  })
  const rt = new Color(0.66, 0.64, 0.6)
  const O = new Color(0.3, 0.28, 0.26)
  const I = new Color(0.62, 0.52, 0.42)
  let ct = 0
  let Q = 0
  let lt = 0
  for (const gt of world.parcels) {
    const yt = (gt.angle * Math.PI) / 180
    const Et = [Math.cos(yt), Math.sin(yt)]
    const q = [-Et[1], Et[0]]
    const N = gt.poly.map((he) => he[0])
    const it = gt.poly.map((he) => he[1])
    const bt = (Math.min(...N) + Math.max(...N)) / 2
    const St = (Math.min(...it) + Math.max(...it)) / 2
    const Mt = Math.hypot(Math.max(...N) - bt, Math.max(...it) - St) + 4
    if (gt.kind === cropTypes.MEADOW) {
      const he = Math.round((Mt * Mt) / 120)
      for (let ge = 0; ge < he; ge++) {
        const Zt = bt + (random() - 0.5) * Mt * 1.6
        const ye = St + (random() - 0.5) * Mt * 1.6
        if (
          !insidePolygon(Zt, ye, gt.poly) ||
          random() > 0.6 ||
          nearClearing(Zt, ye, 2)
        )
          continue
        const we = l(Zt, ye, random() * 6.28, 1, 1, 1, 0, 0)
        if (random() < 0.3) at.add(Zt, ye, we, random() < 0.4 ? rt : null)
        else ht.add(Zt, ye, we, random() < 0.35 ? rt : null)
        Q++
      }
      if (random() < 0.5) {
        const ge = bt + (random() - 0.5) * Mt * 0.8
        const Zt = St + (random() - 0.5) * Mt * 0.8
        if (insidePolygon(ge, Zt, gt.poly) && !nearSite(ge, Zt, 3))
          fieldPoints.push([ge, Zt])
        for (let ye = 0; ye < 4 + Math.floor(random() * 6); ye++) {
          const we = ge + (random() - 0.5) * 7
          const Re = Zt + (random() - 0.5) * 7
          if (!insidePolygon(we, Re, gt.poly) || nearClearing(we, Re, 2))
            continue
          ft.add(
            we,
            Re,
            l(we, Re, random() * 6.28, 1, 1, 1, 0, 0),
            random() < 0.5 ? O : random() < 0.5 ? I : null
          )
          lt++
        }
      }
      continue
    }
    if (!isRowCrop(gt.kind) || parcelUses().has(gt)) continue
    const Xt = gt.kind === cropTypes.DENSE
    const Ot = gt.kind === cropTypes.DENSE ? 2.9 : 4.1
    const Vt = Xt ? 1.6 : 2.6
    const re = Xt ? Y : W
    const Nt = Math.floor((bt * q[0] + St * q[1]) / Ot - Mt / Ot)
    const Wt = Nt + Math.ceil((2 * Mt) / Ot) + 1
    for (let he = Nt; he <= Wt; he++) {
      const ge = (he + 0.5) * Ot
      for (let Zt = -Mt; Zt <= Mt; Zt += Vt) {
        const ye = bt * Et[0] + St * Et[1] + Zt
        const we = q[0] * ge + Et[0] * ye
        const Re = q[1] * ge + Et[1] * ye
        if (
          insidePolygon(we, Re, gt.poly) &&
          insidePolygon(we + q[0] * 1.2, Re + q[1] * 1.2, gt.poly) &&
          insidePolygon(we - q[0] * 1.2, Re - q[1] * 1.2, gt.poly) &&
          !nearClearing(we, Re, 1)
        ) {
          const xt = Xt ? 0.95 + random() * 0.25 : 1.35 + random() * 0.35
          r.set(0, -yt + (Xt ? random() * 6.28 : (random() - 0.5) * 1.5), 0)
          o.setFromEuler(r)
          a.set(worldX(we), groundHeight(we, Re) - 0.05, worldZ(Re))
          c.set(xt, xt * (0.9 + random() * 0.2), xt)
          re.add(we, Re, s.compose(a, o, c))
          ct++
        }
      }
    }
  }
  W.build()
  Y.build()
  ht.build()
  at.build()
  ft.build()
  const dt = [x, M, R, P, S, F, W, Y, ht, at, ft]
  return {
    update(gt, yt, Et) {
      for (const q of dt) q.update(Et)
    },
    chunks: dt,
    counts: {
      rockPiles: F.count,
      wood: _,
      rocks: F.count,
      hedge: K,
      palmyra: V,
      coconut: L,
      banyan: C,
      grove: et,
      broad: x.count,
      forest: M.count,
      crops: ct,
      cattle: Q,
      goats: lt,
      reeds: J.length,
    },
  }
}
export {
  clearings,
  parcelUses,
  cropTypes,
  groves,
  fieldPoints,
  palmModel,
  buildFlora,
}
