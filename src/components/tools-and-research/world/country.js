import {
  Color,
  BufferAttribute,
  SphereGeometry,
  Group,
  Matrix4,
  Quaternion,
  Euler,
  Vector3,
  InstancedMesh,
  MathUtils,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  box,
  hipRoof,
  cylinder,
  cone,
  addPavilion,
  sphere,
  colors,
} from './architecture'
import { transform, simplifyParts, nearSite } from './models'
import { cattle, cart, animalModel } from './actors'
import { seededRandom, worldX, groundHeight, worldZ, world } from './world'
import { inkMaterial } from './materials'
import { palmModel } from './flora'
import { buildFarms } from './farms'
const tau = Math.PI * 2
const cream = '#f3ecd9'
const sand = '#e4d8bb'
const tan = '#cdb994'
const clay = '#8b755a'
const thatch = '#5f4f3d'
const straw = '#a18a64'
const ink = '#3e352c'
const wood = '#86694c'
const stone = '#d6ccb4'
const white = '#fbf8ef'
function villageModel(t) {
  const e = t.map(([n, i, s, o]) => {
    const r = n.index ? n.toNonIndexed() : n.clone()
    for (const d of Object.keys(r.attributes))
      if (d !== 'position' && d !== 'normal') r.deleteAttribute(d)
    if (s) r.applyMatrix4(s)
    if (!r.attributes.normal) r.computeVertexNormals()
    const a = r.attributes.position.count
    const c = new Color(i)
    const l = new Float32Array(a * 3)
    const u = new Float32Array(a).fill(o === true ? 1 : 0)
    for (let d = 0; d < a; d++) {
      l[d * 3] = c.r
      l[d * 3 + 1] = c.g
      l[d * 3 + 2] = c.b
    }
    r.setAttribute('color', new BufferAttribute(l, 3))
    r.setAttribute('aRoof', new BufferAttribute(u, 1))
    return r
  })
  return mergeGeometries(e)
}
const housePart = (t, e = null) =>
  t.map(([n, i, s]) => [n, i, e ? e.clone().multiply(s) : s, false])
function addRoof(t, e, n, i = 1) {
  t.push([box(1.5 * i, 0.04, 1.5 * i), white, transform(e, 0.03, n)])
  t.push([
    box(1.05 * i, 0.05, 0.07 * i),
    ink,
    transform(e, 0.04, n, 0, Math.PI / 4, 0),
  ])
  t.push([
    box(1.05 * i, 0.05, 0.07 * i),
    ink,
    transform(e, 0.04, n, 0, -Math.PI / 4, 0),
  ])
  for (const [s, o] of [
    [0.5, 0],
    [-0.5, 0],
    [0, 0.5],
    [0, -0.5],
  ])
    t.push([
      box(0.12 * i, 0.05, 0.12 * i),
      ink,
      transform(e + s * i, 0.04, n + o * i),
    ])
}
function houseModel(
  t,
  e,
  n,
  i,
  {
    roof: s = clay,
    wall: o = cream,
    win: r = 2,
    thinnai: a = false,
    doors: c = 1,
  } = {}
) {
  const l = []
  l.push([box(t + 0.4, 0.5, e + 0.4), stone, transform(0, 0.05, 0)])
  l.push([box(t, n + 2, e), o, transform(0, n / 2 - 1, 0)])
  l.push([box(t + 0.05, 0.35, e + 0.05), tan, transform(0, 0.45, 0)])
  l.push([hipRoof(t + 1.2, e + 1.3, i), s, transform(0, n, 0), true])
  l.push([box(t + 1.25, 0.14, e + 1.35), ink, transform(0, n + 0.02, 0)])
  for (let u = 0; u < c; u++) {
    const d = c === 1 ? 0 : -t * 0.22 + u * t * 0.44
    l.push([box(0.85, 1.7, 0.12), ink, transform(d, 0.95, e / 2 + 0.03)])
    l.push([box(1.15, 0.18, 0.16), wood, transform(d, 1.86, e / 2 + 0.05)])
  }
  for (let u = 0; u < r; u++) {
    const d = -t / 2 + ((u + 0.5) * t) / r
    if (Math.abs(d) < 0.8) continue
    l.push([box(0.5, 0.55, 0.12), ink, transform(d, 1.65, e / 2 + 0.03)])
    l.push([box(0.5, 0.55, 0.12), ink, transform(d, 1.65, -e / 2 - 0.03)])
  }
  if (a) {
    for (const u of [-1, 1])
      l.push([
        box(t * 0.4, 0.7, 1.5),
        stone,
        transform(u * t * 0.27, 0.35, e / 2 + 0.78),
      ])
    for (let u = 0; u < 4; u++)
      l.push([
        box(0.2, n - 0.5, 0.2),
        wood,
        transform(-t * 0.44 + u * t * 0.293, 0.7 + (n - 1.2) / 2, e / 2 + 1.42),
      ])
    l.push([
      box(t + 0.6, 0.12, 2.2),
      s,
      transform(0, n - 0.15, e / 2 + 1.05, -0.24, 0, 0),
      true,
    ])
  }
  addRoof(l, 0, e / 2 + (a ? 2.6 : 1.1), 0.9)
  return villageModel(l)
}
function squareHut() {
  const i = []
  i.push([box(4.800000000000001, 0.5, 4.4), stone, transform(0, 0.05, 0)])
  i.push([box(4.4, 6.8, 4), sand, transform(0, 1.4, 0)])
  i.push([box(4.7, 0.22, 4.3), cream, transform(0, 2.496, 0)])
  i.push([box(4.6000000000000005, 0.6, 4.2), cream, transform(0, 5.1, 0)])
  i.push([box(4.1000000000000005, 0.1, 3.7), '#cfc3a6', transform(0, 5.3, 0)])
  i.push([box(1.6, 1.6, 1.5), cream, transform(-1.1, 5.6, -0.8)])
  i.push([hipRoof(2.1, 2, 0.8), clay, transform(-1.1, 6.4, -0.8), true])
  i.push([box(0.85, 1.7, 0.12), ink, transform(0, 0.95, 2.03)])
  for (const s of [0, 1])
    for (const o of [-1, 1]) {
      i.push([
        box(0.55, 0.65, 0.12),
        ink,
        transform(o * 1.35, 1.7 + s * 2.3, 2.03),
      ])
      i.push([
        box(0.55, 0.65, 0.12),
        ink,
        transform(o * 1.35, 1.7 + s * 2.3, -2.03),
      ])
    }
  i.push([box(1.6, 0.12, 0.7), wood, transform(0, 2.55, 2.35, -0.2, 0, 0)])
  addRoof(i, 0, 3.1, 0.9)
  return villageModel(i)
}
function roundHut() {
  const t = []
  t.push([cylinder(2.1, 2.2, 0.35, 10), stone, transform(0, 0.05, 0)])
  t.push([cylinder(1.85, 1.95, 2.6, 10), tan, transform(0, 0.6, 0)])
  t.push([
    cone(2.75, 2.9, 12),
    straw,
    transform(0, 3.3499999999999996, 0),
    true,
  ])
  t.push([cone(0.35, 0.7, 8), thatch, transform(0, 4.6, 0)])
  t.push([
    box(0.75, 1.3, 0.3),
    ink,
    transform(1.85, 0.75, 0, 0, Math.PI / 2, 0),
  ])
  addRoof(t, 2.9, 0, 0.75)
  return villageModel(t)
}
function farmhouse() {
  const t = []
  t.push([box(6.8, 0.3, 5.199999999999999), '#d8ccae', transform(0, 0, 0)])
  for (const [i, s] of [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 1],
    [0, 1],
    [1, 1],
  ])
    t.push([
      box(0.24, 2.8, 0.24),
      wood,
      transform(i * 2.9, 1.4, s * 2.0999999999999996),
    ])
  t.push([box(6.2, 1.6, 0.2), tan, transform(0, 0.8, -2.0999999999999996)])
  t.push([hipRoof(7.6, 6, 2.2), straw, transform(0, 2.75, 0), true])
  t.push([box(4.34, 0.5, 0.6), wood, transform(0, 0.45, -1.5499999999999998)])
  t.push(
    ...housePart(
      simplifyParts(cattle({ kind: 'sit' }), 0.5),
      transform(2.2, 0.1, 4.5, 0, 2.6, 0, 0.95)
    )
  )
  t.push([cylinder(0.08, 0.08, 1.4, 4), wood, transform(3.4, 0.7, 3.9)])
  for (let i = 0; i < 12; i++)
    t.push([
      cylinder(0.22, 0.22, 0.05, 7),
      '#6b5d4c',
      transform(
        -2.5 + (i % 6) * 1 + (i > 5 ? 0.5 : 0),
        0.55 + (i > 5 ? 0.55 : 0),
        -2.2399999999999998,
        Math.PI / 2,
        0,
        0
      ),
    ])
  return villageModel(t)
}
function chapelModel() {
  const t = []
  const e = transform(-4.6, 0, 0)
  const n = []
  addPavilion(n, e, { w: 7, d: 5, h: 2.7, cols: 4, rows: 3, parapet: false })
  t.push(...housePart(n))
  t.push([hipRoof(8.8, 6.8, 2), clay, transform(-4.6, 4.05, 0), true])
  t.push([box(8.9, 0.14, 6.9), ink, transform(-4.6, 4.05, 0)])
  t.push([cylinder(5, 5.2, 0.6, 24), '#cbbf9f', transform(6.5, 0.1, 0)])
  t.push([cylinder(4.4, 4.5, 1.2, 24), stone, transform(6.5, 0.4, 0)])
  t.push([cylinder(4.5, 4.5, 0.18, 24), cream, transform(6.5, 1.05, 0)])
  t.push([cylinder(1.5, 1.5, 0.5, 14), stone, transform(6.5, 1.3, 0)])
  t.push([box(2.4, 0.9, 2.4), stone, transform(-4.6, 0.35, 6.2)])
  t.push([box(1.6, 0.1, 1.6), '#2f2a24', transform(-4.6, 0.82, 6.2)])
  for (const i of [-1, 1])
    t.push([box(0.18, 2.4, 0.18), wood, transform(-4.6 + i * 1, 1.9, 6.2)])
  t.push([box(2.3, 0.16, 0.16), wood, transform(-4.6, 3.05, 6.2)])
  t.push([
    cylinder(0.22, 0.22, 0.3, 8),
    wood,
    transform(-4.6, 2.85, 6.2, Math.PI / 2, 0, 0),
  ])
  addRoof(t, 2.2, 3.6, 1.4)
  return villageModel(t)
}
const postHeight = 5.6
const beamLength = 10
function wellModel() {
  const t = []
  t.push([box(1.6, 0.6, 1.6), stone, transform(0, 0.1, 0)])
  for (const e of [-1, 1])
    t.push([
      box(0.32, postHeight + 0.3, 0.32),
      wood,
      transform(0, postHeight / 2, e * 0.42, e * 0.04, 0, 0),
    ])
  t.push([
    cylinder(0.1, 0.1, 1.2, 6),
    ink,
    transform(0, postHeight, 0, Math.PI / 2, 0, 0),
  ])
  t.push([box(1, 0.25, 9), '#c9b791', transform(beamLength + 1.6, 0.05, 4.6)])
  t.push([
    box(0.45, 0.12, 9),
    '#4a4339',
    transform(beamLength + 1.6, 0.14, 4.6),
  ])
  return villageModel(t)
}
function troughModel() {
  const t = []
  t.push([box(3.6, 0.9, 3.6), stone, transform(0, 0.3, 0)])
  t.push([box(2.7, 0.12, 2.7), '#2a2620', transform(0, 0.72, 0)])
  t.push([box(1.2, 0.5, 0.9), stone, transform(1.6, 0.25, 1.9)])
  return villageModel(t)
}
function leverModel() {
  const t = []
  t.push([
    box(beamLength + 4.6, 0.26, 0.26),
    wood,
    transform(beamLength / 2 - 2.3, 0.25, 0),
  ])
  t.push([box(1.4, 0.06, 0.5), wood, transform(2, 0.42, 0)])
  t.push([
    sphere(0.85, 8, 6),
    '#a89a80',
    transform(-4.2, -0.2, 0, 0, 0, 0, 1.1, 0.9, 1),
  ])
  t.push([box(0.12, 0.12, 0.6), wood, transform(beamLength, 0.25, 0)])
  return villageModel(t)
}
function ropeModel() {
  const t = []
  t.push([cylinder(0.05, 0.05, 4.5, 5), wood, transform(0, -2.25, 0)])
  t.push([cylinder(0.42, 0.32, 0.7, 10), '#6f6253', transform(0, -4.75, 0)])
  return villageModel(t)
}
function haystack() {
  const t = []
  t.push([cylinder(1.55, 1.7, 1.3, 9), straw, transform(0, 0.55, 0), true])
  t.push([
    new SphereGeometry(1.6, 9, 5, 0, tau, 0, Math.PI / 2),
    straw,
    transform(0, 1.2, 0, 0, 0, 0, 1, 1.9, 1),
    true,
  ])
  t.push([cone(0.5, 0.9, 6), '#8a7553', transform(0, 4.15, 0), true])
  t.push([cylinder(0.05, 0.05, 1, 4), ink, transform(0, 4.6, 0)])
  return villageModel(t)
}
function sheafModel() {
  return villageModel([
    [cone(0.6, 1.25, 6), straw, transform(0, 0.62, 0), true],
    [cone(0.3, 0.38, 5), '#b39c72', transform(0, 1.22, 0, Math.PI, 0, 0), true],
  ])
}
function scarecrow() {
  const t = []
  t.push([cylinder(0.06, 0.07, 3, 5), wood, transform(0, 1.5, 0)])
  t.push([box(1.9, 0.08, 0.08), wood, transform(0, 2.3, 0)])
  t.push([box(1, 1.1, 0.35), '#e9e0cb', transform(0, 2, 0)])
  for (const e of [-1, 1])
    t.push([box(0.5, 0.35, 0.3), '#e9e0cb', transform(e * 0.7, 2.25, 0)])
  t.push([sphere(0.36, 8, 6), '#f6f1e4', transform(0, 2.95, 0)])
  t.push([cylinder(0.18, 0.24, 0.12, 8), '#d6ccb4', transform(0, 3.3, 0)])
  for (const e of [-1, 1]) {
    t.push([sphere(0.07, 6, 4), ink, transform(0.3, 3.03, e * 0.13)])
    t.push([
      box(0.06, 0.06, 0.22),
      ink,
      transform(0.33, 2.88, e * 0.12, e * 0.5, 0, 0),
    ])
  }
  t.push([box(0.06, 0.05, 0.14), ink, transform(0.35, 2.78, 0)])
  return villageModel(t)
}
function* buildCountryside(parent, context) {
  const group = new Group()
  group.name = 'country'
  parent.add(group)
  const random = seededRandom(909)
  const material = inkMaterial(null, {
    vertexColors: true,
    hatch: 1.1,
    course: 0.42,
  })
  const houses = [
    houseModel(4.4, 3.4, 2.7, 1.7, { win: 2 }),
    houseModel(7.4, 3.8, 2.7, 1.9, { win: 4, roof: thatch, thinnai: true }),
    farmhouse(),
    squareHut(),
    roundHut(),
  ]
  const placements = houses.map(() => [])
  const matrix = new Matrix4()
  const quaternion = new Quaternion()
  const rotation = new Euler()
  const position = new Vector3()
  const scale = new Vector3()
  const matrixAt = (st, pt, B, W = 1, Y = 0) => {
    rotation.set(0, (-B * Math.PI) / 180, 0)
    quaternion.setFromEuler(rotation)
    position.set(worldX(st), groundHeight(st, pt) + Y, worldZ(pt))
    scale.set(W, W, W)
    return matrix.compose(position, quaternion, scale).clone()
  }
  for (const [st, pt, B, W, Y] of world.houses) {
    if (nearSite(st, pt, 3)) continue
    if (W === 0 && random() < 0.38)
      placements[4].push(matrixAt(st, pt, B + random() * 60, Y * 0.95))
    else placements[W].push(matrixAt(st, pt, B, Y))
  }
  const g = []
  const v = []
  for (const [st, pt, B] of world.farms) {
    if (nearSite(st, pt, 10)) continue
    const W = (B * Math.PI) / 180
    const Y = Math.cos(W)
    const z = Math.sin(W)
    placements[1].push(matrixAt(st, pt, B, 0.95))
    const G = st - z * 8.5 + Y * 3
    const ht = pt + Y * 8.5 + z * 3
    placements[2].push(matrixAt(G, ht, B + 90, 0.95))
    for (let at = 0; at < 2 + Math.floor(random() * 3); at++) {
      const ft = st + Y * (8 + at * 3.6) + z * (4 + random() * 2)
      const rt = pt + z * (8 + at * 3.6) - Y * (4 + random() * 2)
      if (!nearSite(ft, rt, 2))
        g.push(matrixAt(ft, rt, random() * 360, 0.75 + random() * 0.3))
    }
    if (random() < 0.45 && !nearSite(st - Y * 7 + z * 5, pt - z * 7 - Y * 5, 4))
      v.push(
        matrixAt(
          st - Y * 7 + z * 5,
          pt - z * 7 - Y * 5,
          B + 70 + random() * 40,
          0.95
        )
      )
  }
  const y = [1, 0.98, 0.95, 1.02, 0.97]
  houses.forEach((st, pt) => {
    const B = new InstancedMesh(st, material, placements[pt].length)
    placements[pt].forEach((W, Y) => {
      B.setMatrixAt(Y, W)
      const z = y[Math.floor(random() * y.length)]
      B.setColorAt(Y, new Color(z, z, z * 0.985))
    })
    B.castShadow = true
    B.receiveShadow = true
    B.computeBoundingSphere()
    group.add(B)
  })
  const instances = (st, pt, B = material) => {
    const W = new InstancedMesh(st, B, Math.max(1, pt.length))
    W.count = pt.length
    pt.forEach((Y, z) => W.setMatrixAt(z, Y))
    W.castShadow = true
    W.receiveShadow = true
    W.computeBoundingSphere()
    group.add(W)
    return W
  }
  instances(
    villageModel(
      housePart(
        simplifyParts(
          [...cart({ load: 'sacks' }), ...animalModel('bullock')],
          0.5
        )
      )
    ),
    v
  )
  const chapels = world.chapels.filter(([st, pt]) => !nearSite(st, pt, 12))
  const chapelPositions = chapels.map(([st, pt, B]) => matrixAt(st, pt, B, 1))
  instances(chapelModel(), chapelPositions)
  const x = new InstancedMesh(
    palmModel(1),
    inkMaterial(null, { vertexColors: true, hatch: 1.15, rim: 1, ao: 1 }),
    chapelPositions.length
  )
  const banyans = []
  chapels.forEach(([st, pt, B], W) => {
    const Y = (-B * Math.PI) / 180
    const z = st + Math.cos(-Y) * 6.5
    const G = pt + Math.sin(-Y) * 6.5
    const ht = 2.3 + random() * 0.35
    matrix.compose(
      new Vector3(worldX(z), groundHeight(st, pt) + 0.6, worldZ(G)),
      quaternion.setFromEuler(rotation.set(0, random() * tau, 0)),
      scale.set(ht, ht, ht)
    )
    x.setMatrixAt(W, matrix)
    banyans.push([z, G, ht, groundHeight(st, pt)])
    for (let at = 0; at < 3; at++) {
      const ft = random() * tau
      const rt = 2.6 + random() * 1.2
      context.people.add({
        p: new Vector3(
          worldX(z) + Math.cos(ft) * rt,
          groundHeight(st, pt) + 1.15,
          worldZ(G) + Math.sin(ft) * rt
        ),
        rot: ft + Math.PI / 2,
        tunic: [colors.paper, '#e9e0cb', '#7a6a57'][at],
        scale: 0.92,
      })
    }
  })
  x.castShadow = true
  x.receiveShadow = true
  x.computeBoundingSphere()
  group.add(x)
  const R = []
  const P = []
  const S = []
  world.windmills
    .filter(([st, pt]) => !nearSite(st, pt, 12))
    .forEach(([st, pt, B]) => {
      const W = (-B * Math.PI) / 180
      const Y = groundHeight(st, pt)
      P.push(matrixAt(st, pt, B, 1))
      const z = st + Math.cos(-W) * beamLength
      const G = pt + Math.sin(-W) * beamLength
      S.push(matrixAt(z, G, B, 1, Math.min(0, groundHeight(z, G) - Y) * 0))
      const ht = context.people.add({
        p: new Vector3(),
        tunic: colors.paper,
        scale: 0.9,
      })
      context.people.add({
        p: new Vector3(
          worldX(z) + Math.sin(W) * 2.2,
          groundHeight(z, G),
          worldZ(G) + Math.cos(W) * 2.2
        ),
        rot: W + Math.PI,
        tunic: '#7a6a57',
        scale: 0.9,
      })
      R.push({
        p: new Vector3(worldX(st), Y + postHeight, worldZ(pt)),
        rad: W,
        base: Y,
        wellY: groundHeight(z, G),
        walker: ht,
        ph: random() * 20,
        per: 7 + random() * 3,
      })
    })
  instances(wellModel(), P)
  instances(troughModel(), S)
  const F = instances(
    leverModel(),
    P.map(() => new Matrix4())
  )
  const T = instances(
    ropeModel(),
    P.map(() => new Matrix4())
  )
  F.frustumCulled = T.frustumCulled = false
  instances(haystack(), g)
  yield 'hamlets'
  const farms = yield* buildFarms(group, context, { hearts: chapels, banyans })
  yield 'farms'
  const { sheaves, crows } = farms
  const D = instances(
    sheafModel(),
    sheaves,
    inkMaterial(null, { vertexColors: true, hatch: 0.9, course: 0.3 })
  )
  D.receiveShadow = false
  instances(scarecrow(), crows)
  for (const st of world.hamlets) {
    const pt = st.street[Math.floor(st.street.length / 2)]
    const B = 2 + Math.floor(random() * 4)
    for (let W = 0; W < B; W++) {
      const Y = st.street[Math.floor(random() * st.street.length)]
      const z = Y[0] + (random() - 0.5) * 3
      const G = Y[1] + (random() - 0.5) * 3
      if (nearSite(z, G)) continue
      context.people.add({
        p: new Vector3(worldX(z), groundHeight(z, G), worldZ(G)),
        rot: random() * tau,
        tunic: [colors.paper, '#7a6a57', colors.stone2, colors.red][W % 4],
        scale: 0.95,
      })
    }
    context.puffs.emitter(
      new Vector3(
        worldX(pt[0] + 6),
        groundHeight(pt[0] + 6, pt[1]) + 5.2,
        worldZ(pt[1])
      ),
      { size: 1.8, rate: 0.8, life: 6, rise: 1.4 }
    )
  }
  const C = new Quaternion()
  const L = new Quaternion()
  const V = new Vector3(0, 1, 0)
  const K = new Vector3(0, 0, 1)
  const et = new Vector3(1, 1, 1)
  const nt = new Vector3()
  const J = new Quaternion()
  return {
    farms: farms.counts,
    dbg: farms.dbg,
    counts: {
      houses: placements.reduce((st, pt) => st + pt.length, 0),
      huts: placements[4].length,
      hearts: chapelPositions.length,
      picottahs: R.length,
      stacks: g.length,
      sheaves: sheaves.length,
      scarecrows: crows.length,
      carts: v.length,
    },
    update(st, pt) {
      farms.update(st, pt)
      R.forEach((B, W) => {
        const Y = ((pt + B.ph) % B.per) / B.per
        const z = MathUtils.lerp(
          -2.4,
          4.6,
          MathUtils.smootherstep(Y < 0.5 ? Y * 2 : 2 - Y * 2, 0, 1)
        )
        const G = MathUtils.lerp(0.26, -0.38, (z + 2.4) / 7)
        C.setFromAxisAngle(V, B.rad)
        L.setFromAxisAngle(K, G)
        const ht = C.clone().multiply(L)
        matrix.compose(B.p, ht, et)
        F.setMatrixAt(W, matrix)
        nt.set(beamLength, 0.25, 0).applyQuaternion(ht).add(B.p)
        matrix.compose(nt, J, et)
        T.setMatrixAt(W, matrix)
        const at = B.walker
        at.p
          .set(z * Math.cos(G), z * Math.sin(G) + 0.38, 0)
          .applyQuaternion(C)
          .add(B.p)
        at.rot = B.rad + (Y < 0.5 ? Math.PI / 2 : -Math.PI / 2)
        at.bob = Math.abs(Math.sin(pt * 5 + W)) * 0.08
        context.people.write(at)
      })
      F.instanceMatrix.needsUpdate = true
      T.instanceMatrix.needsUpdate = true
    },
  }
}
export { buildCountryside }
