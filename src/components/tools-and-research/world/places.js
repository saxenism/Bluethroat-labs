import { path, pedestrian } from './motion'
import { buildTownships, buildBridges } from './townships'
import { summoningCitadel, scrollTemple } from './sanctuaries'
import {
  Group,
  Vector3,
  TorusGeometry,
  CircleGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Shape,
  Mesh,
  MeshBasicMaterial,
  Color,
  DoubleSide,
  BufferGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  PlaneGeometry,
} from 'three'
import {
  groundHeight,
  worldX,
  worldZ,
  seededRandom,
  world,
  shoreDistance,
} from './world'
import {
  addSteps,
  colors,
  box,
  sphere,
  cone,
  cylinder,
  addFinial,
  hipRoof,
  addSpire,
  addTower,
  addTempleTower,
  addShrine,
  addPavilion,
  buildModel,
  addHouse,
  dome,
  gabledRoof,
} from './architecture'
import { transform, mergeParts } from './models'
import {
  Flags,
  Crowd,
  Particles,
  Herd,
  elephant,
  cart,
  animalModel,
} from './actors'
import { buildTemples } from './temples'
import { buildCountryside } from './country'
import { buildMetaphors } from './metaphors'
import { strokeGeometry, overlayMaterial } from './overlays'
import { inkMaterial } from './materials'
const tau = Math.PI * 2
function placeGroup(parent, x, y) {
  const group = new Group()
  const elevation = groundHeight(x, y)
  group.position.set(worldX(x), elevation, worldZ(y))
  parent.add(group)
  return {
    g: group,
    y0: elevation,
    gh: (a, c) => groundHeight(x + a, y + c) - elevation,
    wp: (a, c, l) => new Vector3(worldX(x + a), elevation + c, worldZ(y + l)),
    x,
    y,
  }
}
function placeModel(
  parts,
  heightAt,
  start,
  end,
  height,
  width,
  options = {},
  step = 10
) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  if (length < 0.5) return
  const segments = Math.max(1, Math.ceil(length / step))
  for (let u = 0; u < segments; u++) {
    const d = [
      start[0] + ((end[0] - start[0]) * u) / segments,
      start[1] + ((end[1] - start[1]) * u) / segments,
    ]
    const f = [
      start[0] + ((end[0] - start[0]) * (u + 1)) / segments,
      start[1] + ((end[1] - start[1]) * (u + 1)) / segments,
    ]
    addSteps(parts, d, f, height, width, {
      ...options,
      base: heightAt(...d),
      baseB: heightAt(...f),
    })
  }
}
const localPoint = (t, e, n) =>
  e.forEach(([i, s, o]) => t.push([i, s, n.clone().multiply(o)]))
function stoneModel(t = colors.granite, e = colors.granite2) {
  const n = [
    [box(3.2, 0.7, 1.9), e, transform(0, 0.35, 0)],
    [sphere(1, 10, 8), t, transform(-0.55, 1.45, 0, 0, 0, 0, 1, 0.78, 0.66)],
    [sphere(1, 10, 8), t, transform(0.35, 2, 0, 0, 0, 0.9, 0.95, 0.56, 0.58)],
    [sphere(0.62, 10, 8), t, transform(0.98, 2.85, 0)],
    [sphere(0.32, 8, 6), t, transform(1.5, 2.68, 0, 0, 0, 0, 1, 0.8, 0.95)],
    [sphere(0.08, 5, 4), colors.ink, transform(1.45, 3, 0.22)],
    [sphere(0.08, 5, 4), colors.ink, transform(1.45, 3, -0.22)],
    [
      new TorusGeometry(0.65, 0.1, 4, 12, Math.PI * 1.25),
      t,
      transform(-1.55, 1.5, 0, 0, 0, 0.3),
    ],
  ]
  for (const i of [-1, 1]) {
    n.push([cone(0.17, 0.32, 5), t, transform(0.85, 3.42, i * 0.36)])
    n.push([cylinder(0.18, 0.21, 1.6, 6), t, transform(0.92, 1.45, i * 0.32)])
    n.push([
      sphere(0.24, 6, 4),
      t,
      transform(1.08, 0.8, i * 0.32, 0, 0, 0, 1.3, 0.6, 1),
    ])
  }
  for (const i of [-1.15, -0.75, -0.35, 0.1, 0.45])
    n.push([
      box(0.1, 0.95, 1.36),
      colors.ink,
      transform(i, 1.75 + (i > 0 ? 0.35 : 0), 0, 0, 0, i > 0 ? 0.9 : 0.15),
    ])
  return n
}
function stoneParts(t = colors.granite, e = colors.granite2) {
  const n = [
    [box(4.2, 1.2, 2.6), e, transform(0, 0.6, 0)],
    [box(4.6, 0.3, 3), t, transform(0, 1.25, 0)],
  ]
  for (const i of [-1, 1]) {
    n.push([
      cylinder(0.36, 0.42, 2.2, 7),
      t,
      transform(-0.8, 2.4, i * 0.62, 0, 0, 0.15),
    ])
    n.push([
      cylinder(0.26, 0.3, 2, 7),
      t,
      transform(0.85, 4.35, i * 0.55, 0, 0, -1.05),
    ])
    n.push([sphere(0.32, 6, 4), t, transform(1.75, 4.85, i * 0.55)])
    n.push([sphere(0.2, 6, 4), colors.ivory, transform(1.32, 6.35, i * 0.38)])
    n.push([sphere(0.1, 5, 4), colors.ink, transform(1.48, 6.36, i * 0.42)])
    n.push([
      cone(0.1, 0.45, 4),
      colors.ivory,
      transform(1.6, 5.55, i * 0.22, 0, 0, Math.PI),
    ])
  }
  n.push([
    sphere(1, 12, 8),
    t,
    transform(-0.35, 3.75, 0, 0, 0, -0.4, 0.95, 1.55, 0.85),
  ])
  n.push([
    sphere(0.95, 12, 8),
    t,
    transform(0.75, 6.05, 0, 0, 0, 0, 1.1, 1, 0.85),
  ])
  for (let i = 0; i < 9; i++) {
    const s = -1.2 + (i / 8) * 2.4
    n.push([
      cone(0.28, 0.9, 5),
      e,
      transform(
        0.2 + Math.cos(s) * 0.2,
        6.1 + Math.sin(s) * 0.85,
        Math.sin(s) * 0.75,
        0,
        0,
        Math.PI / 2 + s * 0.9
      ),
    ])
  }
  n.push([
    new TorusGeometry(0.55, 0.16, 5, 12, Math.PI * 1.4),
    t,
    transform(1.95, 5.6, 0, 0, 0, -0.6),
  ])
  n.push([
    new TorusGeometry(1.1, 0.16, 4, 14, Math.PI * 1.2),
    t,
    transform(-1.55, 3.3, 0, 0, 0, 0.9),
  ])
  return n
}
function gateModel(t = false) {
  const e = [
    [
      sphere(0.3, 8, 6),
      '#7d7a72',
      transform(0, 0.6, 0, 0, 0, 0.25, 1.35, 0.95, 0.85),
    ],
    [
      cylinder(0.06, 0.1, 0.55, 5),
      '#7d7a72',
      transform(0.34, 0.98, 0, 0, 0, -0.3),
    ],
    [sphere(0.1, 6, 4), '#7d7a72', transform(0.45, 1.27, 0)],
    [cone(0.03, 0.22, 3), colors.ink, transform(0.43, 1.45, 0)],
    [
      cone(0.04, 0.16, 4),
      colors.ink,
      transform(0.58, 1.25, 0, 0, 0, -Math.PI / 2),
    ],
    [cylinder(0.025, 0.025, 0.5, 3), colors.ink, transform(0.02, 0.25, 0.1)],
    [cylinder(0.025, 0.025, 0.5, 3), colors.ink, transform(0.02, 0.25, -0.1)],
  ]
  if (t) {
    e.push([
      new CircleGeometry(1.9, 18, 0, Math.PI),
      '#9a9488',
      transform(-0.35, 0.7, 0, 0, Math.PI / 2, 0),
    ])
    for (let n = 0; n < 3; n++)
      for (let i = 0; i < 7 + n * 2; i++) {
        const s = ((i + 0.5) / (7 + n * 2)) * Math.PI
        const o = 0.75 + n * 0.45
        e.push([
          sphere(0.09, 5, 4),
          colors.ink,
          transform(-0.33, 0.7 + Math.sin(s) * o, Math.cos(s) * o),
        ])
      }
  } else {
    e.push([
      box(2.1, 0.06, 0.55),
      '#9a9488',
      transform(-1.25, 0.42, 0, 0, 0, 0.32),
    ])
    for (let n = 0; n < 5; n++)
      e.push([
        sphere(0.07, 5, 4),
        colors.ink,
        transform(-0.8 - n * 0.32, 0.6 - n * 0.1, n % 2 ? 0.12 : -0.12),
      ])
  }
  return e
}
function towerModel() {
  return [
    [
      sphere(0.26, 8, 6),
      '#8a7a66',
      transform(0, 0.38, 0, 0, 0, 0, 0.9, 1.15, 0.85),
    ],
    [sphere(0.17, 8, 6), '#8a7a66', transform(0.06, 0.78, 0)],
    [sphere(0.1, 6, 4), '#c9b9a0', transform(0.18, 0.75, 0)],
    [
      cylinder(0.05, 0.05, 0.4, 4),
      '#8a7a66',
      transform(0.18, 0.2, 0.14, 0, 0, -1.2),
    ],
    [
      cylinder(0.05, 0.05, 0.4, 4),
      '#8a7a66',
      transform(0.18, 0.2, -0.14, 0, 0, -1.2),
    ],
    [
      new TorusGeometry(0.38, 0.035, 3, 10, Math.PI * 1.3),
      '#8a7a66',
      transform(-0.3, 0.32, 0, Math.PI / 2, 0, 0.4),
    ],
  ]
}
function roofModel() {
  const n = [
    [
      sphere(1, 10, 6),
      '#6e6a5e',
      transform(0, 0.15, 0, 0, 0, 0, 2, 0.34, 0.55),
    ],
    [box(1.5, 0.26, 0.42), '#6e6a5e', transform(2.4, 0.12, 0)],
    [box(1.1, 0.12, 0.34), '#4c493f', transform(2.55, -0.02, 0)],
    [
      cone(0.4, 2.8, 6),
      '#6e6a5e',
      transform(-3.2, 0.1, 0, 0, 0, Math.PI / 2, 1, 1, 0.55),
    ],
    [sphere(0.12, 5, 4), colors.ink, transform(1.85, 0.32, 0.17)],
    [sphere(0.12, 5, 4), colors.ink, transform(1.85, 0.32, -0.17)],
  ]
  for (let i = 0; i < 9; i++)
    n.push([
      cone(0.09, 0.22, 3),
      '#4c493f',
      transform(1.2 - i * 0.55, 0.45 - Math.max(0, i - 4) * 0.06, 0),
    ])
  for (const [i, s] of [
    [1.1, 0.55],
    [1.1, -0.55],
    [-0.9, 0.55],
    [-0.9, -0.55],
  ])
    n.push([
      box(0.5, 0.14, 0.22),
      '#6e6a5e',
      transform(i, 0, s, 0, s > 0 ? 0.6 : -0.6, 0),
    ])
  return n
}
function addBanner(t, e, n, i, s, o = colors.red, r = colors.paper) {
  t.push([cylinder(s, s, 2.8, 16), colors.canvas, transform(e, n + 1.4, i)])
  const a = 10
  for (let c = 0; c < a; c++)
    t.push([
      new ConeGeometry(s * 1.18, s * 0.95, 2, 1, false, (c / a) * tau, tau / a),
      c % 2 ? o : r,
      transform(e, n + 2.8 + s * 0.47, i),
    ])
  t.push([box(1.4, 2, 0.2), colors.ink, transform(e, n + 1, i + s)])
  addFinial(t, e, n + 2.8 + s * 0.95, i, 0.7, colors.gold)
}
function addFlag(t, e, n, i, s, o = colors.red) {
  const r = (a, c, l) => t.push([a, c, e.clone().multiply(l)])
  for (const [a, c] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    r(
      cylinder(0.1, 0.1, s, 5),
      colors.woodDark,
      transform((a * n) / 2, s / 2, (c * i) / 2)
    )
  r(box(0.1, 0.1, 0.1), colors.woodDark, transform(0, s + 1.3, 0))
  r(hipRoof(n + 0.4, i + 0.4, 1.3), o, transform(0, s, 0))
  for (const a of [-1, 1]) {
    for (let c = 0; c < Math.round(n / 0.9); c++)
      r(
        cone(0.32, 0.55, 3),
        colors.paper,
        transform(
          -n / 2 + 0.45 + c * 0.9,
          s - 0.28,
          a * (i / 2 + 0.2),
          Math.PI,
          0,
          0
        )
      )
    for (let c = 0; c < Math.round(i / 0.9); c++)
      r(
        cone(0.32, 0.55, 3),
        colors.paper,
        transform(
          a * (n / 2 + 0.2),
          s - 0.28,
          -i / 2 + 0.45 + c * 0.9,
          Math.PI,
          0,
          0
        )
      )
  }
}
function addWall(t, e, n, i = 5, s = 1.4, o = colors.stone, r = colors.stone2) {
  const a = (l, u, d) => t.push([l, u, e.clone().multiply(d)])
  for (const l of [-1, 1]) {
    a(box(n * 2 + 2, s + 2, 1.2), r, transform(0, s / 2 - 1, l * (n + 0.4)))
    a(box(1.2, s + 2, n * 2 + 2), r, transform(l * (n + 0.4), s / 2 - 1, 0))
  }
  for (let l = 0; l < i; l++) {
    const u = n - l * (n * 0.13)
    const d = s + 0.02 - l * (s / i) * 0.9
    const f = n * 0.13
    for (const g of [-1, 1]) {
      a(
        box(u * 2, d + 1.5, f),
        l % 2 ? o : r,
        transform(0, (d - 1.5) / 2, g * (u - f / 2))
      )
      a(
        box(f, d + 1.5, u * 2),
        l % 2 ? o : r,
        transform(g * (u - f / 2), (d - 1.5) / 2, 0)
      )
    }
    for (let g = 0; g < 4; g++)
      a(
        box(1.2, 0.3, 0.4),
        colors.stone,
        transform(
          Math.sin((g * Math.PI) / 2) * (u - f / 2),
          d + 0.05,
          Math.cos((g * Math.PI) / 2) * (u - f / 2),
          0,
          (g * Math.PI) / 2,
          0
        )
      )
  }
  const c = n - i * n * 0.13
  a(
    box(c * 2 + 0.4, 1.7, c * 2 + 0.4),
    '#3b3a36',
    transform(0, s * 0.12 - 0.75, 0)
  )
  for (const [l, u] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    addSpire(
      t,
      e.clone().multiply(transform(l * (n + 0.2), s, u * (n + 0.2))),
      { r: 0.9, h: 1.5, color: colors.stone, crown: colors.roofDark }
    )
}
// Five shallow stone facets follow the folded bird in public/favicon.svg.
// The original 72 × 73 mark is centred optically on the pale paving.
function addCapitalInlay(parts) {
  const facet = (points, color, depth) => {
    const outline = new Shape()
    for (const [i, [x, y]] of points.entries()) {
      const u = (x - 34) * 0.15,
        v = (32 - y) * 0.15
      if (i === 0) outline.moveTo(u, v)
      else outline.lineTo(u, v)
    }
    outline.closePath()
    const tile = new ExtrudeGeometry(outline, { depth, bevelEnabled: false })
    parts.push([tile, color, transform(0, 0.54, 0, -Math.PI / 2)])
  }
  facet(
    [
      [0, 0],
      [29, 7],
      [29, 39],
    ],
    colors.iron,
    0.15
  )
  facet(
    [
      [29, 40],
      [29, 56],
      [14, 72],
    ],
    colors.ink,
    0.12
  )
  facet(
    [
      [31, 8],
      [56, 27],
      [31, 54],
    ],
    colors.ink,
    0.2
  )
  facet(
    [
      [41, 12],
      [60, 5],
      [58.5, 26],
    ],
    colors.red,
    0.18
  )
  facet(
    [
      [62, 5],
      [72, 10.5],
      [61, 16.5],
    ],
    colors.ink,
    0.14
  )

  // One small keystone per project around the rim.
  const count = world.regions.filter(({ id }) => id !== 'bluethroat').length
  parts.push([
    new TorusGeometry(7.88, 0.065, 6, 96),
    colors.roof,
    transform(0, 0.56, 0, Math.PI / 2),
  ])
  for (let i = 0; i < count; i++) {
    const angle = (i * tau) / count
    parts.push([
      box(0.56, 0.15, 0.56),
      colors.red,
      transform(
        Math.cos(angle) * 7.88,
        0.62,
        Math.sin(angle) * 7.88,
        0,
        Math.PI / 4 - angle
      ),
    ])
  }
}

function* buildPlaces(parent) {
  const flags = new Flags(parent, 640)
  const people = new Crowd(parent, 5000)
  const puffs = new Particles(parent, 2600)
  const herd = new Herd(parent, 64)
  const animations = []
  const random = seededRandom(404)
  const context = { flags, people, puffs, herd, anim: animations, r: random }
  fort(parent, context)
  yield 'fort'
  capital(parent, context)
  yield 'capital'
  gate(parent, context)
  yield 'gate'
  camp(parent, context)
  yield 'camp'
  mills(parent, context)
  yield 'mills'
  seaFort(parent, context)
  yield 'seafort'
  strand(parent, context)
  yield 'strand'
  buildTemples(parent, context)
  yield 'temples'
  const country = yield* buildCountryside(parent, context)
  buildMetaphors(parent, context, context)
  yield 'metaphors'
  summoningCitadel(parent, context)
  yield 'grimoire'
  scrollTemple(parent, context)
  yield 'bluetriage'
  buildBridges(parent)
  buildTownships(parent, context)
  yield 'townships'
  people.flush()
  return {
    flags,
    people,
    puffs,
    herd,
    anim: animations,
    country,
    aviary: context.aviary,
    walker: context.walker,
    citadel: context.citadel,
    update(l, u, d, f) {
      for (const v of animations) v(l, u, f)
      country.update(l, u)
      people.flush()
      const g = d.isPerspectiveCamera
        ? (innerHeight * Math.min(devicePixelRatio || 1, 2)) /
          (2 * Math.tan((d.fov * Math.PI) / 360))
        : 800
      puffs.update(l, g)
    },
  }
}
function fort(parent, context) {
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, 1060, 300)
  const a = []
  const c = []
  const y = (Q, lt, dt, gt) => {
    for (let yt = 0; yt < Q.length - 1; yt++)
      placeModel(a, heightAt, Q[yt], Q[yt + 1], lt, dt, { color: gt })
  }
  y(
    [
      [-8.2, 32],
      [-42, 32],
      [-42, -32],
      [-6, -32],
    ],
    7,
    2.2,
    colors.granite
  )
  y(
    [
      [6, -32],
      [42, -32],
      [42, 32],
      [8.2, 32],
    ],
    7,
    2.2,
    colors.granite
  )
  for (const [Q, lt] of [
    [-42, -32],
    [42, -32],
    [42, 32],
    [-42, 32],
  ])
    addTower(a, Q, lt, 4.2, 10.5, {
      roof: false,
      base: heightAt(Q, lt),
      color: colors.granite,
    })
  for (const [Q, lt] of [
    [-42, 0],
    [42, 0],
    [-21, -32],
    [21, -32],
    [-23.1, 32],
    [23.1, 32],
  ])
    addTower(a, Q, lt, 3, 9, {
      roof: true,
      base: heightAt(Q, lt),
      color: colors.granite,
      roofColor: colors.roofDark,
    })
  const m = addTempleTower(a, transform(0, heightAt(0, 32), 32), {
    w: 15,
    d: 9,
    bh: 9,
    tiers: 5,
    th: 3.1,
  })
  const p = addTempleTower(a, transform(0, heightAt(0, -32), -32), {
    w: 11,
    d: 7,
    bh: 7,
    tiers: 3,
    th: 2.9,
  })
  const E = 5.8
  y(
    [
      [-E, 18],
      [-24, 18],
      [-24, -18],
      [24, -18],
      [24, 18],
      [E, 18],
    ],
    8.5,
    2,
    colors.stone
  )
  for (const [Q, lt] of [
    [-24, -18],
    [24, -18],
    [24, 18],
    [-24, 18],
  ])
    addTower(a, Q, lt, 2.5, 10.5, {
      roof: 'stepped',
      base: heightAt(Q, lt),
      color: colors.stone,
      roofColor: colors.roofDark,
    })
  const x = addTempleTower(a, transform(0, heightAt(0, 18), 18), {
    w: 11,
    d: 6.5,
    bh: 7.5,
    tiers: 3,
    th: 2.7,
    color: colors.stone,
    color2: colors.granite,
  })
  const M = heightAt(0, -4)
  const R = addShrine(a, transform(0, M, -4), {
    s: 13,
    bh: 10,
    tiers: 9,
    th: 2.35,
  })
  addPavilion(a, transform(0, heightAt(0, 8.6), 8.6), {
    w: 9,
    d: 7,
    h: 4,
    cols: 4,
    rows: 3,
  })
  const P = M + 15.2
  const S = 2.9000000000000004
  const F = []
  F.push([
    cylinder(3.3, 3.3, 0.7, 28),
    colors.red,
    transform(0, P, S, Math.PI / 2, 0, 0),
  ])
  for (let Q = 0; Q < 12; Q++) {
    const lt = (Q / 12) * tau
    F.push([
      sphere(0.6, 8, 6),
      colors.red,
      transform(
        Math.cos(lt) * 3.25,
        P + Math.sin(lt) * 3.25,
        S - 0.05,
        0,
        0,
        0,
        1,
        1,
        0.6
      ),
    ])
  }
  F.push([
    cylinder(2.45, 2.45, 0.3, 24),
    '#9b3726',
    transform(0, P, S + 0.4, Math.PI / 2, 0, 0),
  ])
  const T = '#f3e3cc'
  F.push([box(1.7, 0.75, 0.3), T, transform(-0.15, P - 0.15, S + 0.6)])
  F.push([
    sphere(0.42, 8, 6),
    T,
    transform(0.85, P + 0.45, S + 0.62, 0, 0, 0, 1, 1, 0.4),
  ])
  F.push([box(0.28, 0.9, 0.3), T, transform(0.65, P + 0, S + 0.6)])
  F.push([
    new TorusGeometry(0.5, 0.11, 4, 10, Math.PI),
    T,
    transform(-1.15, P + 0.25, S + 0.6, 0, 0, Math.PI / 2),
  ])
  F.push([
    new TorusGeometry(1.4, 0.1, 4, 16, Math.PI * 0.8),
    T,
    transform(0, P + 0.55, S + 0.6, 0, 0, Math.PI * 0.1),
  ])
  for (const Q of [-1, 1])
    F.push([
      cone(0.28, 0.95, 4),
      T,
      transform(
        Q * 0.5,
        P - 1.35,
        S + 0.6,
        0,
        0,
        Q * (Math.PI / 2 + 0.35),
        1,
        1,
        0.5
      ),
    ])
  F.push([
    new TorusGeometry(0.9, 0.16, 6, 18),
    '#7a6550',
    transform(0, P - 3.7, S + 0.2),
  ])
  for (let Q = 0; Q < 6; Q++)
    F.push([
      box(3.4, 1.15, 0.12),
      Q % 2 ? '#a8703e' : '#8e6036',
      transform(
        0,
        P - 5.3 - Q * 0.04,
        S + 0.3 - Q * 0.14,
        0,
        0,
        (Q - 2.5) * 0.04
      ),
    ])
  group.add(buildModel(F, { hatch: 0.35 }))
  const b = 36.62
  const k = heightAt(0, 32)
  c.push([box(3.8, 6.4, 0.3), colors.woodDark, transform(0, k + 3.2, b)])
  for (let Q = 0; Q < 4; Q++)
    for (let lt = 0; lt < 6; lt++)
      c.push([
        cone(0.14, 0.8, 5),
        colors.iron,
        transform(
          -1.35 + Q * 0.9,
          k + 0.9 + lt * 0.95,
          b + 0.5,
          Math.PI / 2,
          0,
          0
        ),
      ])
  const _ = seededRandom(12)
  const D = (Q, lt, dt) => {
    const gt = []
    addHouse(
      gt,
      0,
      0,
      0,
      4 + _() * 1.4,
      3.2,
      2.7,
      1.9,
      _() < 0.5 ? colors.stone : colors.stone2,
      _() < 0.35 ? colors.roofDark : colors.roof,
      true
    )
    gt.forEach((yt) => {
      yt[2] = transform(Q, heightAt(Q, lt), lt, 0, dt, 0).multiply(yt[2])
      a.push(yt)
    })
  }
  for (let Q = -24; Q <= 24; Q += 6.2) {
    D(-36, Q, Math.PI / 2)
    D(36, Q, -Math.PI / 2)
  }
  for (let Q = -31; Q <= 31; Q += 6.6) {
    if (Math.abs(Q) > 8) D(Q, -26, 0)
    if (Math.abs(Q) > 11) D(Q, 26, Math.PI)
  }
  group.add(buildModel(a))
  group.add(buildModel(c, { hatch: 0.4 }))
  for (const Q of [-1, 1]) {
    const lt = buildModel(stoneModel(), { hatch: 0.8 })
    lt.position.copy(pointAt(Q * 11, heightAt(Q * 11, 39), 39))
    lt.rotation.y = -Math.PI / 2
    lt.scale.setScalar(1.55)
    parent.add(lt)
  }
  const C = []
  const L = (Q, lt, dt, gt, yt, Et = 0.4) => {
    C.push([
      cylinder(0.07, 0.07, 3, 4),
      colors.woodDark,
      transform(Q, lt - 1.5, dt),
    ])
    context.flags.add(pointAt(Q, lt, dt), Et, gt, yt)
  }
  for (const Q of [-1, 1]) {
    L(Q * 5.6, heightAt(0, 32) + m.top + 1.6, 32, 1.8, colors.red)
    L(Q * 3.8, heightAt(0, -32) + p.top + 1.4, -32, 1.4, colors.red)
    L(Q * 3.6, heightAt(0, 18) + x.top + 1.4, 18, 1.3, colors.paper)
  }
  for (const [Q, lt] of [
    [-42, 0],
    [42, 0],
  ])
    L(Q, heightAt(Q, lt) + 17.5, lt, 1.6, colors.red)
  group.add(buildModel(C, { hatch: 0 }))
  const V = (Q, lt, dt, gt) =>
    context.people.add({
      p: pointAt(Q, heightAt(Q, lt) + 7.05, lt),
      rot: dt,
      tunic: gt % 2 ? colors.red : colors.paper,
      spear: true,
    })
  ;[-30, -18, 18, 30].forEach((Q, lt) => {
    V(Q, 32, 0, lt)
    V(Q, -32, Math.PI, lt + 1)
  })
  ;[-20, 12].forEach((Q, lt) => {
    V(-42, Q, -Math.PI / 2, lt)
    V(42, Q, Math.PI / 2, lt + 1)
  })
  const K = 50
  const et = 40
  const nt = []
  for (let Q = 0; Q < 96; Q++) {
    const lt = (Q / 96) * tau
    const dt = Math.cos(lt)
    const gt = Math.sin(lt)
    const Et = Math.sign(dt) * Math.abs(dt) ** 0.47619047619047616
    const q = Math.sign(gt) * Math.abs(gt) ** 0.47619047619047616
    nt.push([Et * K, q * et])
  }
  const J = nt.map(([Q, lt]) => [1060 + Q, 300 + lt])
  const st = new Mesh(
    strokeGeometry(J, { half: 3, lift: 0.2, closed: true, step: 1.2 }),
    overlayMaterial(`
      float e = abs(vUV.y);
      float fv = max(fwidth(vUV.y), 1e-4);
      float bank = 1.0 - smoothstep(0.0, 1.4 * uPx * fv, abs(e - 0.86));
      float lane = 1.0 - smoothstep(0.0, 1.0 * uPx * fv, abs(fract(vUV.y * 1.5 + 0.5) - 0.5) / 1.5);
      float dash = step(0.45, fract(vUV.x * 0.06 + hash12(vec2(floor(vUV.y * 1.5 + 0.5), 1.0)) * 4.0 - uTime * 0.03));
      vec3 col = mix(uSea * 1.15, vec3(0.86, 0.82, 0.72), lane * dash * 0.4 * step(e, 0.7));
      col = mix(col, uInk, bank * 0.9);
      gl_FragColor = vec4(col, (1.0 - smoothstep(0.9, 1.0, e)));`)
  )
  st.renderOrder = 4
  parent.add(st)
  const pt = mergeParts(roofModel())
  const B = inkMaterial(null, { vertexColors: true, hatch: 0.8 })
  const W = nt.length
  const Y = [0.08, 0.31, 0.57, 0.8].map((Q, lt) => {
    const dt = new Mesh(pt, B)
    dt.castShadow = true
    dt.scale.setScalar(0.85 + (lt % 2) * 0.2)
    parent.add(dt)
    return { m: dt, u0: Q, dir: lt % 2 ? 1 : -1 }
  })
  context.anim.push((Q, lt) => {
    for (const dt of Y) {
      const gt = (((dt.u0 + dt.dir * lt * 0.0022) % 1) + 1) % 1
      const yt = gt * W
      const Et = Math.floor(yt) % W
      const q = (Et + dt.dir + W) % W
      const N = yt - Math.floor(yt)
      const [it, bt] = J[Et]
      const [St, Mt] = J[(Et + 1) % W]
      const Xt = it + (St - it) * N
      const Ot = bt + (Mt - bt) * N
      dt.m.position.set(
        worldX(Xt),
        groundHeight(Xt, Ot) - 0.05 + Math.sin(lt * 0.8 + dt.u0 * 9) * 0.05,
        worldZ(Ot)
      )
      const [Vt, re] = J[q]
      dt.m.rotation.y =
        -Math.atan2(re - bt, Vt - it) + Math.sin(lt * 1.6 + dt.u0 * 7) * 0.08
    }
  })
  {
    const Q = 1060 + K + 3
    const dt = roofModel()
    dt[2] = [
      box(1.1, 0.12, 0.34),
      '#4c493f',
      transform(2.4, 0.3, 0, 0, 0, 0.45),
    ]
    const gt = buildModel(dt, { hatch: 0.8 })
    gt.position.set(worldX(Q), groundHeight(Q, 312) + 0.05, worldZ(312))
    gt.rotation.y = 2.6
    parent.add(gt)
  }
  context.herd.add({
    p: pointAt(-1.5, heightAt(-1.5, 43.5), 43.5),
    rot: Math.PI / 2 + 0.15,
    kind: 'war',
    scale: 0.9,
  })
  context.people.add({
    p: pointAt(3.2, heightAt(3.2, 44), 44),
    rot: Math.PI,
    tunic: colors.red,
    spear: true,
    shield: colors.paper,
  })
  context.gateOut = pointAt(0, 0, 42)
  const z = buildModel(
    [
      [box(6.5, 1, 12), colors.granite2, transform(0, 0, 0)],
      [box(0.5, 1, 12), colors.granite, transform(-3.1, 0.8, 0)],
      [box(0.5, 1, 12), colors.granite, transform(3.1, 0.8, 0)],
    ],
    { hatch: 0.6 }
  )
  const G = pointAt(0, 0, et)
  z.position.set(G.x, groundHeight(1060, 300 + et) + 0.3, G.z)
  parent.add(z)
  const ht = [1000, 268]
  const at = []
  const ft = groundHeight(...ht)
  const rt = new Vector3(worldX(ht[0]), ft, worldZ(ht[1]))
  const O = new Group()
  O.position.copy(rt)
  parent.add(O)
  at.push([box(3.6, 0.5, 0.5), colors.woodDark, transform(0, 3.2, 0)])
  at.push([box(0.5, 3.4, 0.5), colors.woodDark, transform(-1.6, 1.5, 0)])
  at.push([box(0.5, 3.4, 0.5), colors.woodDark, transform(1.6, 1.5, 0)])
  at.push([box(2.8, 2.8, 1.2), colors.ink, transform(0, 1.3, 0.2)])
  at.push([
    sphere(3.2, 10, 6),
    '#d8caa6',
    transform(-5, -0.4, -3, 0, 0, 0, 1, 0.5, 1),
  ])
  at.push([
    sphere(2.2, 10, 6),
    '#d8caa6',
    transform(-7.5, -0.3, 1, 0, 0, 0, 1, 0.45, 1),
  ])
  at.push([box(1, 0.5, 1.6), colors.wood, transform(3, 0.6, 2.5, 0, 0.5, 0)])
  at.push([
    cylinder(0.4, 0.4, 0.15, 10),
    colors.ink,
    transform(3.3, 0.4, 3.4, 0, 0.5, Math.PI / 2),
  ])
  for (let Q = 0; Q < 5; Q++)
    at.push([
      box(0.35, 0.3, 2.4),
      colors.wood,
      transform(-3 + Q * 0.4, 0.15 + (Q % 2) * 0.3, 4, 0, 0.2, 0),
    ])
  O.add(buildModel(at, { hatch: 0.7 }))
  O.rotation.y = -0.6
  context.puffs.emitter(rt.clone().add(new Vector3(0.8, 2.6, 1.2)), {
    kind: 1,
    size: 0.7,
    rate: 6,
    life: 0.6,
    rise: 1.2,
    spread: 0.1,
    drift: new Vector3(),
  })
  for (let Q = 0; Q < 3; Q++)
    context.people.add({
      p: rt
        .clone()
        .add(
          new Vector3(
            2 + Q * 1.3,
            groundHeight(ht[0] + 2 + Q, ht[1] + 3) - ft,
            3 + Q * 0.8
          )
        ),
      rot: -0.6 + Q,
      tunic: '#7a6a57',
    })
  const ct = new Mesh(
    strokeGeometry(
      [
        [1000, 268],
        [1014, 276],
        [1030, 284],
        [1044, 292],
        [1054, 296],
      ],
      { half: 0.9, lift: 0.35, step: 0.8 }
    ),
    overlayMaterial(`
      float dash = step(0.5, fract(vUV.x / 3.0 - uTime * 0.35));
      float a = (1.0 - smoothstep(0.5, 1.0, abs(vUV.y))) * dash;
      gl_FragColor = vec4(uRed, a * 0.85);`)
  )
  ct.renderOrder = 6
  parent.add(ct)
  context.citadel = { keepTop: pointAt(0, M + R.top, -4) }
}
function capital(parent, context) {
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, 1010, 588)
  const a = []
  const c = []
  // Each stretch of curtain wall runs from one gate jamb to the next.
  // The bastions follow the circumference even when streets are close together.
  const { wall, ring, gates } = world.capital
  const g = gates.map((angle) => (angle + tau) % tau).sort((a, b) => a - b)
  const m = 14
  const E = []
  const polar = (angle) => [Math.cos(angle) * wall, Math.sin(angle) * wall]
  const jamb = Math.asin((m / 2 + 0.3) / wall)
  const W = []
  for (const [index, angle] of g.entries()) {
    const [gx, gz] = polar(angle)
    const top = addTempleTower(
      a,
      transform(gx, heightAt(gx, gz), gz, 0, Math.PI / 2 - angle, 0),
      { w: m, d: 8, bh: 8, tiers: 3, th: 3 }
    ).top
    E.push({
      ga: angle > Math.PI ? angle - tau : angle,
      gx,
      gz,
      tx: -Math.sin(angle),
      tz: Math.cos(angle),
      top: top + heightAt(gx, gz),
    })
    const start = angle + jamb
    const end = (g[index + 1] ?? g[0] + tau) - jamb
    const spans = Math.max(1, Math.ceil(((end - start) * wall) / 23))
    for (let n = 0; n < spans; n++) {
      const theta = start + ((end - start) * n) / spans
      const [u, v] = polar(theta)
      placeModel(
        a,
        heightAt,
        [u, v],
        polar(theta + (end - start) / spans),
        7,
        2,
        { color: colors.granite }
      )
      if (n > 0)
        addTower(a, u, v, 3, 10, {
          roof: n % 2 === 1,
          base: heightAt(u, v),
          color: colors.granite,
          roofColor: colors.roofDark,
        })
      if (n === 0 && index < 5) {
        const mid = theta + (end - start) / spans / 2
        const [sx, sz] = polar(mid)
        localPoint(
          W,
          gateModel(false),
          transform(sx, heightAt(sx, sz) + 7.4, sz, 0, -mid + Math.PI / 2, 0)
        )
      }
    }
  }
  // Keep the centre low so every street retains a clear sightline.
  for (const [radius, level, color] of [
    [ring - 3.3, 0.18, colors.granite2],
    [ring - 4, 0.42, colors.stone],
    [ring - 5.2, 0.56, colors.paper],
  ]) {
    a.push([
      cylinder(radius, radius + 0.15, 0.45, 64),
      color,
      transform(0, level - 0.225, 0),
    ])
  }
  addCapitalInlay(a)
  for (let i = 0; i < 32; i++) {
    const angle = (i * tau) / 32
    if (g.some((gate) => Math.cos(angle - gate) > 0.963)) continue
    a.push([
      cylinder(0.27, 0.36, 1.15, 8),
      colors.granite,
      transform(Math.cos(angle) * 9.6, 0.93, Math.sin(angle) * 9.6),
    ])
  }
  const x = seededRandom(21)
  const M = (Y, z) =>
    g.some((G) => {
      const ht = Math.cos(G)
      const at = Math.sin(G)
      return Y * ht + z * at > 0 && Math.abs(-Y * at + z * ht) < 4.5
    })
  const R = [
    [-39, 14, 16, 14],
    [24, -24, 14, 14],
    [-17, -31, 10, 10],
    [15, 35, 8, 8],
    [23, 37, 6, 9],
  ]
  const P = []
  for (let Y = 0; Y < 1200 && P.length < 58; Y++) {
    const z = x() * tau
    const G = 22 + x() * 36
    const ht = Math.cos(z) * G
    const at = Math.sin(z) * G
    if (M(ht, at) || P.some(([O, I]) => Math.hypot(O - ht, I - at) < 6.4))
      continue
    if (
      R.some(([O, I, ct, Q]) => Math.abs(ht - O) < ct && Math.abs(at - I) < Q)
    )
      continue
    P.push([ht, at])
    const ft = []
    const rt = x() < 0.25
    addHouse(
      ft,
      0,
      0,
      0,
      3.8 + x() * 1.8,
      3 + x() * 0.8,
      rt ? 4.6 : 2.8,
      2.1,
      x() < 0.5 ? colors.stone : colors.stone2,
      x() < 0.3 ? colors.roofDark : colors.roof,
      x() < 0.6
    )
    ft.forEach((O) => {
      O[2] = transform(
        ht,
        heightAt(ht, at),
        at,
        0,
        -z - Math.PI / 2 + (x() - 0.5) * 0.2,
        0
      ).multiply(O[2])
      a.push(O)
    })
  }
  const S = -39
  const F = 14
  const T = heightAt(S, F)
  addPavilion(a, transform(S, T, F), {
    w: 24,
    d: 9,
    h: 4.6,
    cols: 23,
    rows: 2,
    full: true,
  })
  const b = []
  for (let Y = 0; Y < 46; Y++) {
    const z = Y < 23 ? 0 : 1
    const G = Y % 23
    const ht = S - 11 + G * 1
    const at = F + 8.4 + z * 2.4 + Math.sin(G * 0.6) * 0.2
    const ft = heightAt(ht, at)
    b.push([
      cylinder(0.06, 0.07, 4.2 + z * 0.6, 4),
      colors.woodDark,
      transform(ht, ft + 2.1 + z * 0.3, at),
    ])
    context.flags.add(
      pointAt(ht, ft + 4.15 + z * 0.6, at),
      0.35 + (z ? 0.1 : 0),
      0.95,
      Y % 3 === 0 ? colors.red : Y % 3 === 1 ? colors.paper : colors.ink
    )
  }
  const k = 24
  const _ = -24
  const D = heightAt(k, _)
  const towerStart = a.length
  a.push([box(13, 3, 13), colors.stone2, transform(k, D + 0.4, _)])
  for (let Y = 0; Y < 3; Y++)
    a.push([
      box(3, 0.35, 0.7),
      colors.stone,
      transform(k, D + 0.4 + Y * 0.4, _ + 6.8 + (2 - Y) * 0.6),
    ])
  let C = D + 1.9
  for (let Y = 0; Y < 9; Y++) {
    const z = 8.4 - Y * 0.3
    a.push([
      box(z, 4.55, z),
      Y % 2 ? colors.granite : colors.stone,
      transform(k, C + 2.275, _),
    ])
    a.push([
      box(z + 1.7, 0.32, z + 1.7),
      colors.stone2,
      transform(k, C + 4.55 - 0.1, _),
    ])
    for (let ht = 0; ht < 4; ht++) {
      const at = transform(k, 0, _, 0, (ht * Math.PI) / 2, 0)
      for (const ft of [-1, 1]) {
        a.push([
          box(1, 1.9, 0.16),
          colors.ink,
          at
            .clone()
            .multiply(transform(ft * z * 0.22, C + 2.0475, z / 2 + 0.02)),
        ])
        a.push([
          box(1.4, 0.2, 0.7),
          colors.stone2,
          at
            .clone()
            .multiply(transform(ft * z * 0.22, C + 2.0475 - 1.05, z / 2 + 0.3)),
        ])
      }
      for (const ft of [-1, -0.33, 0.33, 1])
        a.push([
          box(0.14, 0.75, 0.14),
          colors.stone2,
          at
            .clone()
            .multiply(
              transform(ft * (z / 2 + 0.7), C + 4.55 + 0.35, z / 2 + 0.7)
            ),
        ])
    }
    C += 4.55
  }
  a.push([box(11.6, 0.45, 11.6), colors.stone2, transform(k, C + 0.2, _)])
  addSpire(a, transform(k, C + 0.4, _), {
    r: 3.3,
    h: 3.3,
    n: 8,
    color: colors.stone,
    crown: colors.roofDark,
  })
  for (const [Y, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    addSpire(a, transform(k + Y * 4.6, C + 0.4, _ + z * 4.6), {
      r: 0.85,
      h: 1.5,
      color: colors.stone,
      crown: colors.roofDark,
    })

  const L = []
  const V = seededRandom(5)
  for (let Y = 0; Y < 10; Y++) {
    const z = 1 + Math.floor(V() * 8)
    const G = 8.4 - z * 0.3
    const ht = Math.floor(V() * 4)
    const at = (V() - 0.5) * G
    const ft = D + 1.9 + (z + 1) * 4.55 + 0.1
    const rt = transform(k, 0, _, 0, (ht * Math.PI) / 2, 0)
    localPoint(
      L,
      towerModel(),
      rt
        .clone()
        .multiply(
          transform(at, ft, G / 2 + 0.55, 0, Math.PI / 2 + (V() - 0.5), 0)
        )
    )
  }
  const towerScale = transform(k, D, _, 0, 0, 0, 1.42, 1.24, 1.42).multiply(
    transform(-k, -D, -_)
  )
  for (const part of [...a.slice(towerStart), ...L])
    part[2].premultiply(towerScale)
  context.aviary = pointAt(k, D + (C + 2.1 - D) * 1.24, _)
  context.vane = pointAt(k, D + (C + 9.5 - D) * 1.24, _)
  const K = 15
  const et = 35
  const nt = heightAt(K, et)
  a.push([box(9.5, 0.6, 9.5), colors.stone2, transform(K, nt + 0.2, et)])
  addFlag(c, transform(K, nt + 0.5, et), 8.4, 8.4, 4.6, colors.red)
  c.push([box(2.2, 1.6, 1.4), colors.wood, transform(K, nt + 1.3, et - 2.6)])
  c.push([
    cylinder(0.05, 0.05, 3.2, 4),
    colors.woodDark,
    transform(K + 1.4, nt + 2.1, et - 2.4),
  ])
  c.push([
    dome(1.1, 0.5, 10),
    colors.paper,
    transform(K + 1.4, nt + 3.7, et - 2.4),
  ])
  for (let Y = 0; Y < 6; Y++) {
    const z = (Y / 6) * Math.PI + Math.PI
    context.people.add({
      p: pointAt(K + Math.cos(z) * 3, nt + 0.5, et + 1 + Math.sin(z) * -2.4),
      rot: Math.atan2(Math.cos(z), Math.sin(z)),
      tunic: Y % 2 ? colors.paper : colors.stone2,
      scale: 0.95,
    })
  }
  {
    let Y = -1e9
    for (let z = -1; z <= 1; z++)
      for (let G = -1; G <= 1; G++)
        Y = Math.max(Y, heightAt(-17 + z * 3, -31 + G * 3))
    addWall(a, transform(-17, Y + 0.25, -31), 6.8, 5, 1.6)
  }
  group.add(buildModel(a))
  group.add(buildModel(c, { hatch: 0.5 }))
  group.add(buildModel(b, { hatch: 0 }))
  group.add(buildModel(L, { hatch: 0.6, shadow: false }))
  const st = E.reduce((Y, z) => (Math.abs(z.ga) < Math.abs(Y.ga) ? z : Y))
  const pt = E.reduce((Y, z) =>
    Math.abs(z.ga + Math.PI / 2) < Math.abs(Y.ga + Math.PI / 2) ? z : Y
  )
  const B = (Y, z, G, ht) => {
    for (const at of [-1, 1]) {
      const ft = Math.cos(Y.ga)
      const rt = Math.sin(Y.ga)
      const O = Y.gx + ft * ht + Y.tx * at * (m / 2 + 1.8)
      const I = Y.gz + rt * ht + Y.tz * at * (m / 2 + 1.8)
      const ct = buildModel(z, { hatch: 0.8 })
      ct.position.copy(pointAt(O, heightAt(O, I), I))
      ct.rotation.y = -Y.ga
      ct.scale.setScalar(G)
      parent.add(ct)
    }
  }
  B(
    st,
    [
      [box(5.4, 1.2, 3.2), colors.granite2, transform(0.3, 0.6, 0)],
      ...elephant({
        kind: 'plain',
        color: colors.granite,
        dark: colors.granite2,
      }).map(([Y, z, G]) => [Y, z, transform(0, 1.2, 0).multiply(G)]),
    ],
    0.85,
    6.5
  )
  B(pt, stoneModel(), 1.45, 6.5)
  localPoint(
    W,
    gateModel(true),
    transform(S + 4, T + 6.4, F - 1, 0, -Math.PI / 2, 0)
  )
  group.add(buildModel(W, { hatch: 0.6, shadow: false }))
  context.herd.add({
    p: pointAt(K + 8, heightAt(K + 8, et - 4), et - 4),
    rot: 2.2,
    kind: 'royal',
  })
  context.herd.add({
    p: pointAt(K + 9, heightAt(K + 9, et + 4), et + 4),
    rot: 2.6,
    kind: 'plain',
    scale: 0.8,
  })
  // Gate-to-gate traffic only takes the short arc of the roundabout.
  // Shorter errands peel off at different shopfronts along the spokes.
  const crowd = seededRandom(404)
  for (const [index, from] of g.entries()) {
    for (let j = 0; j < 5; j++) {
      const offset = (crowd() - 0.5) * 3.6
      const point = (angle, r, side = 0) => [
        1010 + Math.cos(angle) * r - Math.sin(angle) * side,
        588 + Math.sin(angle) * r + Math.cos(angle) * side,
      ]
      const stops = [point(from, wall - 4, offset), point(from, 42, offset)]
      if (j < 3) {
        const to = g[(index + 1 + j) % g.length]
        const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from))
        stops.push(point(from, 22, offset))
        for (let k = 0; k <= 8; k++)
          stops.push(point(from + (turn * k) / 8, ring + offset * 0.66))
        stops.push(
          point(to, 22, -offset),
          point(to, 40, -offset),
          point(to, wall - 4, -offset)
        )
      } else {
        stops.push(
          point(from, 32, -offset),
          point(from, 19 + crowd() * 10, j === 3 ? 3.2 : -3.2)
        )
      }
      pedestrian(
        context,
        path(stops),
        [colors.paper, colors.red, colors.wood, colors.stone2, colors.woodDark][
          j
        ],
        crowd
      )
    }
  }
  {
    const Y = (ft) =>
      buildModel(
        [
          [
            new CircleGeometry(1.6, 4),
            ft,
            transform(0, 0, 0, 0, 0, 0, 0.75, 1, 1),
          ],
          [box(0.05, 3.2, 0.05), colors.woodDark, transform(0, 0, 0.02)],
          [box(2.4, 0.05, 0.05), colors.woodDark, transform(0, 0.3, 0.02)],
          ...[0, 1, 2].map((rt) => [
            box(0.5, 0.18, 0.02),
            rt % 2 ? colors.paper : ft,
            transform(0, -1.9 - rt * 0.7, 0, 0, 0, rt % 2 ? 0.6 : -0.6),
          ]),
        ],
        { hatch: 0.2, shadow: false }
      )
    const z = cylinder(0.025, 0.025, 1, 3)
    z.translate(0, 0.5, 0)
    z.rotateX(Math.PI / 2)
    const G = inkMaterial(new Color(colors.ink), { hatch: 0 })
    const ht = [
      [-26, 22, 34, colors.red],
      [20, -24, 42, colors.paper],
      [-30, -16, 38, colors.red],
      [28, 26, 30, '#e9dcbb'],
      [-6, 30, 46, colors.red],
    ].map(([ft, rt, O, I], ct) => {
      const Q = Y(I)
      Q.material = Q.material.clone()
      Q.material.side = DoubleSide
      parent.add(Q)
      const lt = new Mesh(z, G)
      parent.add(lt)
      const dt = pointAt(
        ft * 0.55,
        heightAt(ft * 0.55, rt * 0.55) + 1.4,
        rt * 0.55
      )
      context.people.add({
        p: dt.clone().setY(dt.y - 1.4),
        rot: Math.atan2(ft, rt),
        tunic: ct % 2 ? colors.paper : '#7a6a57',
        scale: 0.9,
      })
      return { m: Q, s: lt, fl: dt, lx: ft, lz: rt, h: O, k: ct }
    })
    const at = new Vector3()
    context.anim.push((ft, rt) => {
      for (const O of ht) {
        const I = Math.sin(rt * 0.7 + O.k * 1.9) * 3.5
        const ct = Math.sin(rt * 1.3 + O.k) * 1.6
        O.m.position.copy(
          pointAt(
            O.lx + I,
            heightAt(O.lx, O.lz) + O.h + ct,
            O.lz + Math.cos(rt * 0.5 + O.k) * 2
          )
        )
        O.m.lookAt(at.copy(O.fl))
        O.m.rotateZ(Math.sin(rt * 1.9 + O.k * 2.3) * 0.35)
        O.s.position.copy(O.fl)
        O.s.lookAt(O.m.position)
        O.s.scale.set(1, 1, O.fl.distanceTo(O.m.position))
      }
    })
  }
  for (let Y = 0; Y < 4; Y++) {
    const [z, G] = P[(Y * 7) % P.length]
    context.puffs.emitter(pointAt(z, heightAt(z, G) + 6.5, G), {
      size: 2.2,
      rate: 1.2,
      life: 7,
      rise: 1.6,
    })
  }
}
function gate(parent, context) {
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, 1736, 572)
  const a = []
  const c = []
  const l = transform(0, heightAt(0, 0), 0, 0, Math.PI / 2, 0)
  addTempleTower(a, l, { w: 22, d: 13, bh: 11, tiers: 7, th: 3.4, finished: 3 })
  const p = heightAt(0, 0)
  const E = (lt) => [
    22 * (0.9 - 0.52 * (lt / 7)),
    13 * (0.86 - 0.36 * (lt / 7)),
  ]
  const M = (lt, dt, gt) => c.push([lt, dt, l.clone().multiply(gt)])
  const [R, P] = E(3)
  for (const lt of [-1, -0.33, 0.33, 1])
    for (const dt of [-1, 1])
      M(
        cylinder(0.12, 0.12, 20.6, 4),
        colors.wood,
        transform((lt * (R + 1.6)) / 2, 29.8, (dt * (P + 1.6)) / 2)
      )
  for (const lt of [-1, 1])
    for (const dt of [-0.33, 0.33])
      M(
        cylinder(0.12, 0.12, 20.6, 4),
        colors.wood,
        transform((lt * (R + 1.6)) / 2, 29.8, (dt * (P + 1.6)) / 2)
      )
  for (let lt = 3; lt <= 7; lt++) {
    const [dt, gt] = E(Math.min(lt, 6))
    const yt = 11.3 + lt * 3.4
    for (const Et of [-1, 1]) {
      M(
        box(R + 1.6, 0.14, 0.14),
        colors.woodDark,
        transform(0, yt, (Et * (P + 1.6)) / 2)
      )
      M(
        box(0.14, 0.14, P + 1.6),
        colors.woodDark,
        transform((Et * (R + 1.6)) / 2, yt, 0)
      )
      M(
        box(dt, 0.08, 0.08),
        colors.wood,
        transform(0, yt + 2.72, (Et * gt) / 2)
      )
      M(
        box(0.08, 0.08, gt),
        colors.wood,
        transform((Et * dt) / 2, yt + 2.72, 0)
      )
      M(
        box(0.08, 2.72, 0.08),
        colors.wood,
        transform((Et * dt) / 2, yt + 1.36, gt / 2)
      )
      M(
        box(0.08, 2.72, 0.08),
        colors.wood,
        transform((Et * dt) / 2, yt + 1.36, -gt / 2)
      )
    }
    M(
      box(R + 1.6, 0.12, 1.1),
      colors.wood,
      transform(0, yt + 0.1, (P + 1.6) / 2 + 0.2)
    )
    if (lt < 7)
      for (const Et of [-1, 1])
        M(
          box(0.1, 4.25, 0.1),
          colors.woodDark,
          transform((Et * (R + 1.6)) / 2, yt + 1.7, 0, 0.75 * Et, 0, 0)
        )
  }
  M(box(0.18, 7, 0.18), colors.woodDark, transform(-1.5, 24.7, 0, 0, 0, 0.22))
  M(box(0.18, 7, 0.18), colors.woodDark, transform(1.5, 24.7, 0, 0, 0, -0.22))
  M(
    cylinder(0.45, 0.45, 0.3, 10),
    colors.iron,
    transform(0, 27.9, 0, Math.PI / 2, 0, 0)
  )
  group.add(buildModel(c, { hatch: 0.35 }))
  context.flags.add(pointAt(0, p + 38.1 + 2.6, 0), 0.2, 2.6, colors.red)
  group.add(
    buildModel(
      [
        [
          cylinder(0.1, 0.1, 6, 5),
          colors.woodDark,
          transform(0, p + 38.1 - 0.2, 0),
        ],
      ],
      { hatch: 0 }
    )
  )
  const F = (lt, dt, gt) => {
    let yt = [0, lt * 11.5]
    for (let Et = 1; Et <= dt; Et++) {
      const q = [-Et * 0.6 + Math.sin(Et * 0.9) * 2, lt * (11.5 + Et * 7.5)]
      if (gt) {
        placeModel(a, heightAt, yt, q, 9, 3, { color: colors.granite }, 2.6)
        if (Et % 4 === 0)
          addTower(a, q[0], q[1], 3.4, 13, {
            roof: Et % 8 === 0,
            base: heightAt(...q),
            color: colors.granite,
            roofColor: colors.roofDark,
          })
      } else
        placeModel(
          a,
          heightAt,
          yt,
          q,
          Math.max(1.2, 7 - Et * 0.9),
          3,
          { merlons: false, color: colors.stone2 },
          2.6
        )
      yt = q
    }
  }
  F(1, 12, true)
  F(-1, 8, false)
  const T = [-104, -26]
  const b = [-8, -5]
  const k = 20.9
  const _ = []
  const D = 44
  const C = heightAt(...T)
  const L = Math.atan2(b[1] - T[1], b[0] - T[0])
  const V = -Math.sin(L)
  const K = Math.cos(L)
  const et = []
  const nt = []
  const J = []
  for (let lt = 0; lt <= D; lt++) {
    const dt = lt / D
    const gt = T[0] + (b[0] - T[0]) * dt
    const yt = T[1] + (b[1] - T[1]) * dt
    const Et = Math.max(C + (k - C) * dt, heightAt(gt, yt) + 0.15)
    const q = Math.max(0, Et - heightAt(gt, yt))
    const it = 3.6 + q * 0.42 + 0.5
    J.push({
      LT: [gt + V * 3.6, Et, yt + K * 3.6],
      RT: [gt - V * 3.6, Et, yt - K * 3.6],
      LB: [gt + V * it, heightAt(gt + V * it, yt + K * it) - 0.6, yt + K * it],
      RB: [gt - V * it, heightAt(gt - V * it, yt - K * it) - 0.6, yt - K * it],
    })
    _.push([gt, yt, Et])
  }
  const st = (lt, dt, gt, yt, Et) =>
    lt.push(...dt, ...gt, ...yt, ...dt, ...yt, ...Et)
  for (let lt = 0; lt < D; lt++) {
    const dt = J[lt]
    const gt = J[lt + 1]
    st(et, dt.LT, dt.RT, gt.RT, gt.LT)
    st(nt, dt.LB, dt.LT, gt.LT, gt.LB)
    st(nt, dt.RT, dt.RB, gt.RB, gt.RT)
  }
  const pt = J[D]
  st(nt, pt.LT, pt.RT, pt.RB, pt.LB)
  const B = (lt) => {
    const dt = new BufferGeometry()
    dt.setAttribute('position', new Float32BufferAttribute(lt, 3))
    dt.computeVertexNormals()
    return dt
  }
  const W = [
    [B(et), '#d8ccae', transform()],
    [B(nt), '#c4b593', transform()],
  ]
  for (let lt = 3; lt < D - 2; lt += 4) {
    const [dt, gt, yt] = _[lt]
    W.push([
      cylinder(0.22, 0.22, 7, 6),
      colors.wood,
      transform(dt, yt + 0.14, gt, 0, -L, 0).multiply(
        transform(0, 0, 0, Math.PI / 2, 0, 0)
      ),
    ])
  }
  group.add(buildModel(W, { hatch: 1 }))
  const Y = buildModel(
    [
      [
        new SphereGeometry(3, 8, 6, 0, tau, 0, Math.PI * 0.62),
        colors.granite,
        transform(0, 2.1, 0, 0, Math.PI / 8, 0, 1, 1.1, 1),
      ],
      [box(6.2, 0.6, 4.2), colors.woodDark, transform(0, 1.5, 0)],
      ...[-2.2, -0.7, 0.8, 2.3].map((lt) => [
        cylinder(0.42, 0.42, 4.8, 8),
        colors.wood,
        transform(lt, 0.5, 0, Math.PI / 2, 0, 0),
      ]),
    ],
    { hatch: 0.8 }
  )
  parent.add(Y)
  const z = [0, 1, 2].map((lt) =>
    context.herd.add({
      p: pointAt(0, 0, 0),
      kind: 'haul',
      rate: 3.2,
      scale: 0.9,
      phase: lt * 2.1,
    })
  )
  const G = cylinder(0.07, 0.07, 1, 4)
  G.translate(0, 0.5, 0)
  G.rotateX(Math.PI / 2)
  const ht = inkMaterial(new Color(colors.woodDark), { hatch: 0 })
  const at = [0, 1, 2].map(() => {
    const lt = new Mesh(G, ht)
    parent.add(lt)
    return lt
  })
  const ft = [0, 1, 2, 3].map((lt) =>
    context.people.add({
      p: pointAt(0, 0, 0),
      tunic: lt % 2 ? '#7a6a57' : colors.paper,
    })
  )
  const rt = (lt) => {
    const dt = Math.min(_.length - 1.001, Math.max(0, lt * (_.length - 1)))
    const gt = Math.floor(dt)
    const yt = dt - gt
    const [Et, q, N] = _[gt]
    const [it, bt, St] = _[gt + 1]
    return [Et + (it - Et) * yt, q + (bt - q) * yt, N + (St - N) * yt]
  }
  const O = -Math.atan2(b[1] - T[1], b[0] - T[0])
  const I = Math.atan2(k - C, Math.hypot(b[0] - T[0], b[1] - T[1]))
  const ct = new Vector3()
  context.anim.push((lt, dt) => {
    const gt = 0.12 + ((dt * 0.0042) % 1) * 0.6
    const [yt, Et, q] = rt(gt)
    Y.position.copy(pointAt(yt, q, Et))
    Y.rotation.set(0, O, I, 'YZX')
    let N = Y.position
      .clone()
      .add(ct.set(Math.cos(O) * 3.2, 1.6, -Math.sin(O) * 3.2))
    z.forEach((it, bt) => {
      const [St, Mt, Xt] = rt(gt + 0.07 + bt * 0.065)
      it.p.copy(pointAt(St, Xt, Mt))
      it.rot = O
      it.pitch = I
      context.herd.write(it)
      const Ot = it.p
        .clone()
        .add(ct.set(-Math.cos(O) * 2.4, 2.9, Math.sin(O) * 2.4))
      const Vt = at[bt]
      Vt.position.copy(N)
      Vt.lookAt(Ot)
      Vt.scale.set(1, 1, N.distanceTo(Ot))
      N = it.p.clone().add(ct.set(Math.cos(O) * 1.6, 3, -Math.sin(O) * 1.6))
    })
    ft.forEach((it, bt) => {
      const [St, Mt, Xt] = rt(gt - 0.03 + bt * 0.05)
      const Ot = bt % 2 ? 4.2 : -4.2
      it.p.copy(pointAt(St + Math.sin(O) * Ot, Xt, Mt + Math.cos(O) * Ot))
      it.rot = O + Math.PI / 2
      it.bob = Math.abs(Math.sin(dt * 6 + bt)) * 0.12
      context.people.write(it)
    })
  })
  for (const lt of [-1, 1]) {
    const dt = buildModel(stoneParts(), { hatch: 0.9 })
    dt.position.copy(pointAt(-11.5, heightAt(-11.5, lt * 8.5), lt * 8.5))
    dt.rotation.y = Math.PI
    parent.add(dt)
  }
  const Q = seededRandom(88)
  for (let lt = 0; lt < 30; lt++) {
    const dt = -20 - Q() * 14
    const gt = 8 + Q() * 22
    a.push([
      box(2.2, 1.3, 1.5),
      colors.granite2,
      transform(
        dt,
        heightAt(dt, gt) + 0.6 + (lt % 3) * 1.3,
        gt,
        0,
        Q() * 0.4,
        0
      ),
    ])
  }
  addHouse(a, -36, 14, 0.2, 7, 4.5, 2.6, 2.4, colors.wood, colors.thatch)
  group.add(buildModel(a))
  for (let lt = 0; lt < 9; lt++) {
    const dt = -16 - Q() * 18
    const gt = 8 + Q() * 24
    context.people.add({
      p: pointAt(dt, heightAt(dt, gt), gt),
      rot: Q() * tau,
      tunic: lt % 3 ? '#7a6a57' : colors.paper,
    })
  }
  for (let lt = 0; lt < 5; lt++)
    context.people.add({
      p: pointAt(-3 + (lt % 3) * 2.2, p + 21.5 + 0.4, -3 + lt * 1.5),
      rot: Q() * tau,
      tunic: '#7a6a57',
    })
  context.puffs.emitter(pointAt(-36, heightAt(-36, 14) + 6, 14), {
    size: 2,
    rate: 1,
    life: 6,
  })
  context.gate = { east: pointAt(30, 0, 0) }
}
function camp(parent, context) {
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, 1446, 548)
  const a = []
  const c = seededRandom(33)
  for (let y = 0; y < 210; y++) {
    const m = (y / 210) * tau
    if (Math.abs(Math.sin(m)) < 0.12) continue
    const p = Math.cos(m) * 38
    const E = Math.sin(m) * 38 * 0.86
    const x = 3.4 + c() * 1.2
    a.push([
      cylinder(0.2, 0.24, x, 5),
      '#cdbb8f',
      transform(p, heightAt(p, E) + x / 2 - 0.5, E),
    ])
    a.push([
      cone(0.24, 0.6, 5),
      '#a8956c',
      transform(p, heightAt(p, E) + x - 0.2, E, 0.4, 0, 0),
    ])
  }
  for (const y of [1.1, 2.3])
    for (let m = 0; m < 60; m++) {
      const p = (m / 60) * tau
      if (Math.abs(Math.sin(p)) < 0.12) continue
      a.push([
        box(0.12, 0.12, 4.1),
        '#a8956c',
        transform(
          Math.cos(p) * 38,
          heightAt(Math.cos(p) * 38, Math.sin(p) * 38 * 0.86) + y,
          Math.sin(p) * 38 * 0.86,
          0,
          -p,
          0
        ),
      ])
    }
  for (const y of [-1, 1])
    for (const m of [-5, 5]) {
      const p = y * 38
      const E = m
      const x = heightAt(p, E)
      for (const [M, R] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        a.push([
          cylinder(0.14, 0.18, 8, 5),
          '#cdbb8f',
          transform(p + M * 1.1, x + 4, E + R * 1.1),
        ])
      a.push([box(3, 0.3, 3), colors.wood, transform(p, x + 6.2, E)])
      a.push([hipRoof(3.6, 3.6, 1.8), colors.thatch, transform(p, x + 8, E)])
    }
  a.push([
    box(0.4, 0.4, 10),
    colors.red,
    transform(-38, heightAt(-38, 0) + 1.6, 0, 0.2, 0, 0),
  ])
  ;[
    [-16, -16, 4],
    [14, -18, 4.4],
    [20, 12, 3.6],
    [-18, 16, 3.8],
    [0, -26, 3.2],
  ].forEach(([y, m, p], E) => {
    const x = heightAt(y, m)
    if (E % 2)
      addFlag(
        a,
        transform(y, x, m, 0, c(), 0),
        p * 1.6,
        p * 1.6,
        3.4,
        colors.red
      )
    else addBanner(a, y, x, m, p)
    context.flags.add(
      pointAt(y, x + 2.8 + p * 0.95 + 2.2, m),
      c() * tau,
      1.3,
      E % 2 ? colors.paper : colors.red
    )
    a.push([
      cylinder(0.05, 0.05, 1.8, 4),
      colors.woodDark,
      transform(y, x + 2.8 + p * 0.95 + 1.4, m),
    ])
  })
  for (let y = 0; y < 9; y++) {
    const m = 0.3 + (y / 9) * tau
    const p = 27 + c() * 4
    const E = Math.cos(m) * p
    const x = Math.sin(m) * p * 0.8
    if (Math.abs(x) < 8) continue
    a.push([
      gabledRoof(3.6, 3, 2.4),
      colors.canvas,
      transform(E, heightAt(E, x), x, 0, -m, 0),
    ])
  }
  const d = heightAt(0, 0)
  const f = []
  f.push([box(10, 1, 4.6), colors.woodDark, transform(0, 1.6, 0)])
  for (const [y, m] of [
    [-3.8, 2.5],
    [3.8, 2.5],
    [-3.8, -2.5],
    [3.8, -2.5],
  ]) {
    f.push([
      cylinder(1.1, 1.1, 0.5, 14),
      colors.woodDark,
      transform(y, 1.1, m, Math.PI / 2, 0, 0),
    ])
    f.push([
      cylinder(0.28, 0.28, 0.6, 8),
      colors.iron,
      transform(y, 1.1, m, Math.PI / 2, 0, 0),
    ])
  }
  for (const [y, m] of [
    [-2.8, 1.1],
    [2.8, 1.1],
    [-2.8, -1.1],
    [2.8, -1.1],
  ])
    f.push([box(0.9, 4.6, 0.9), colors.wood, transform(y, 4.3, m)])
  f.push([box(8.4, 3.6, 3.4), colors.wood, transform(0, 8, 0)])
  f.push([box(2.2, 5.4, 2), colors.wood, transform(3.8, 10.8, 0, 0, 0, -0.45)])
  f.push([
    box(3.4, 1.8, 1.7),
    colors.wood,
    transform(5.4, 13.6, 0, 0, 0, -0.25),
  ])
  f.push([box(0.4, 1, 0.3), colors.wood, transform(4.6, 15, 0.5, 0, 0, -0.2)])
  f.push([box(0.4, 1, 0.3), colors.wood, transform(4.6, 15, -0.5, 0, 0, -0.2)])
  f.push([
    box(1.6, 3.6, 0.5),
    colors.woodDark,
    transform(2.4, 12.2, 0, 0, 0, -0.5),
  ])
  f.push([
    box(0.7, 3.6, 0.6),
    colors.woodDark,
    transform(-4.6, 7.4, 0, 0, 0, 0.35),
  ])
  f.push([sphere(0.3, 6, 4), colors.ink, transform(6.2, 14, 0.86)])
  f.push([sphere(0.3, 6, 4), colors.ink, transform(6.2, 14, -0.86)])
  for (let y = -3; y <= 3; y++)
    f.push([box(0.1, 3.62, 3.42), colors.woodDark, transform(y * 1.2, 8, 0)])
  f.push([box(2.6, 0.2, 1.6), colors.ink, transform(-0.6, 6.15, 0)])
  f.push([
    box(2.6, 0.2, 1.6),
    colors.wood,
    transform(-0.6, 5.2, 1.6, -1.2, 0, 0),
  ])
  for (let y = 0; y < 6; y++)
    f.push([
      box(0.9, 0.08, 0.08),
      colors.woodDark,
      transform(-0.6, 1.9 + y * 0.7, -0.4),
    ])
  f.push([box(0.06, 4.2, 0.06), colors.woodDark, transform(-1.05, 4, -0.4)])
  f.push([box(0.06, 4.2, 0.06), colors.woodDark, transform(-0.15, 4, -0.4)])
  const g = buildModel(f, { hatch: 1 })
  g.position.set(0, d, 0)
  g.rotation.y = 0.5
  group.add(g)
  for (let y = 0; y < 28; y++) {
    const m = (y / 28) * tau
    const p = Math.cos(m) * 11
    const E = Math.sin(m) * 9
    a.push([
      box(0.3, 2, 0.3),
      colors.woodDark,
      transform(p, heightAt(p, E) + 0.8, E),
    ])
    const x = [Math.cos(m + tau / 28) * 11, Math.sin(m + tau / 28) * 9]
    const M = Math.hypot(x[0] - p, x[1] - E)
    a.push([
      box(M, 0.18, 0.12),
      '#cdbb8f',
      transform(
        (p + x[0]) / 2,
        heightAt(p, E) + 1.4,
        (E + x[1]) / 2,
        0,
        -Math.atan2(x[1] - E, x[0] - p),
        0
      ),
    ])
  }
  ;[
    [colors.paper, -4],
    [colors.ink, 0],
    [colors.red, 4],
  ].forEach(([y, m]) => {
    const E = m + 9
    a.push([
      cylinder(0.12, 0.14, 9, 5),
      colors.woodDark,
      transform(-44, heightAt(-44, E) + 4.5, E),
    ])
    addFinial(a, -44, heightAt(-44, E) + 9, E, 0.6, colors.gold)
    context.flags.add(
      pointAt(-44, heightAt(-44, E) + 8.9, E),
      Math.PI + 0.3,
      2.4,
      y
    )
  })
  a.push([
    cylinder(0.12, 0.14, 7, 5),
    colors.woodDark,
    transform(8, d + 3.5, -6),
  ])
  context.flags.add(pointAt(8, d + 7, -6), 0.3, 2.2, colors.red)
  group.add(buildModel(a))
  const v = world.roads.east
  for (let y = 0; y < 4; y++) {
    const m = v[v.length - 6 - y]
    const p = v[v.length - 5 - y]
    const E = Math.atan2(p[1] - m[1], p[0] - m[0])
    const x = buildModel(
      [
        ...cart({ load: y % 2 ? 'sacks' : null }),
        ...animalModel(y % 2 ? 'bullock' : 'cow'),
      ],
      { hatch: 0.8 }
    )
    x.position.set(worldX(m[0]), groundHeight(m[0], m[1]), worldZ(m[1]))
    x.rotation.y = -E
    x.scale.setScalar(0.95)
    parent.add(x)
    context.people.add({
      p: new Vector3(
        worldX(m[0]) + Math.sin(E) * 2,
        groundHeight(m[0], m[1]),
        worldZ(m[1]) - Math.cos(E) * 2
      ),
      rot: -E + Math.PI / 2,
      tunic: '#7a6a57',
    })
  }
  for (let y = 0; y < 8; y++) {
    const m = (y / 8) * tau
    context.people.add({
      p: pointAt(
        Math.cos(m) * 7.5,
        heightAt(Math.cos(m) * 7.5, Math.sin(m) * 6),
        Math.sin(m) * 6
      ),
      rot: Math.atan2(-Math.cos(m), -Math.sin(m)),
      tunic: y % 2 ? colors.red : colors.paper,
      spear: y % 2 === 0,
    })
  }
  for (let y = 0; y < 6; y++)
    context.people.add({
      p: pointAt(-35, heightAt(-35, -6 + y * 2.4), -6 + y * 2.4),
      rot: -Math.PI / 2,
      tunic: colors.red,
      spear: true,
      shield: colors.paper,
    })
  for (let y = 0; y < 2; y++)
    context.people.add({
      p: pointAt(-2.5 + y * 1.2, d, 3.4 + y * 0.4),
      rot: 0.4,
      tunic: colors.ink,
    })
  context.puffs.emitter(pointAt(10, d + 0.8, 10), {
    kind: 1,
    size: 1.4,
    rate: 9,
    life: 0.8,
    rise: 2,
    spread: 0.6,
    drift: new Vector3(),
  })
  context.puffs.emitter(pointAt(10, d + 2.2, 10), {
    size: 2,
    rate: 1.3,
    life: 6,
  })
}
function mills(parent, context) {
  const n = world.rivers.millrace
  const i = (o, r) => {
    let a = 0
    let c = 1e9
    n.forEach((f, g) => {
      const v = Math.hypot(f[0] - o, f[1] - r)
      if (v < c) {
        c = v
        a = g
      }
    })
    const l = n[a]
    const u = n[Math.min(n.length - 1, a + 2)]
    const d = n[Math.max(0, a - 2)]
    return { p: l, bi: a, ang: Math.atan2(u[1] - d[1], u[0] - d[0]) }
  }
  const group = world.icons.filter((o) => o.kind === 'mill')
  group.forEach((o, r) => {
    const { p: a, ang: c } = i(o.x, o.y)
    const l = r % 2 ? 1 : -1
    const u = -Math.sin(c) * l
    const d = Math.cos(c) * l
    const f = a[3]
    const g = a[0] + u * (f + 6.5)
    const v = a[1] + d * (f + 6.5)
    const y = groundHeight(g, v)
    const m = new Group()
    m.position.set(worldX(g), y, worldZ(v))
    m.rotation.y = -c
    parent.add(m)
    const p = []
    addHouse(p, 0, 0, 0, 9, 7, 5.2, 4, colors.stone, colors.roofDark, false)
    p.push([box(2, 2.6, 0.3), colors.ink, transform(0, 1.2, -3.55 * l)])
    p.push([box(10, 0.5, 1.4), colors.wood, transform(0, 6, l * 4.4)])
    p.push([box(10, 0.12, 1), '#3b3a36', transform(0, 6.2, l * 4.4)])
    for (const F of [-4, 0, 4])
      p.push([box(0.3, 6, 0.3), colors.woodDark, transform(F, 3, l * 4.9)])
    m.add(buildModel(p))
    const E = new Group()
    const x = a[0] + u * (f * 0.2)
    const M = a[1] + d * (f * 0.2)
    E.position.set(worldX(x), Math.max(a[2], 0.5) + 2.6, worldZ(M))
    E.rotation.y = -c
    const R = []
    R.push([
      new TorusGeometry(3.3, 0.2, 6, 24),
      colors.wood,
      transform(0, 0, -0.7),
    ])
    R.push([
      new TorusGeometry(3.3, 0.2, 6, 24),
      colors.wood,
      transform(0, 0, 0.7),
    ])
    for (let F = 0; F < 12; F++) {
      const T = (F / 12) * tau
      R.push([
        box(0.15, 3.3, 0.15),
        colors.woodDark,
        transform(
          Math.cos(T) * 1.65,
          Math.sin(T) * 1.65,
          0,
          0,
          0,
          T - Math.PI / 2
        ),
      ])
      R.push([
        box(1, 0.12, 1.8),
        colors.wood,
        transform(Math.cos(T) * 3.5, Math.sin(T) * 3.5, 0, 0, 0, T),
      ])
      R.push([
        sphere(0.42, 8, 6),
        '#9a7a5c',
        transform(
          Math.cos(T + 0.26) * 3.1,
          Math.sin(T + 0.26) * 3.1,
          1.15,
          0,
          0,
          T,
          1,
          1.25,
          1
        ),
      ])
    }
    R.push([
      cylinder(0.3, 0.3, 2.4, 8),
      colors.iron,
      transform(0, 0, 0, Math.PI / 2, 0, 0),
    ])
    const P = buildModel(R, { hatch: 0.5 })
    E.add(P)
    parent.add(E)
    context.anim.push((F) => {
      P.rotation.z -= F * 0.9
    })
    context.puffs.emitter(new Vector3(worldX(g), y + 10.5, worldZ(v)), {
      size: 2,
      rate: 0.8,
      life: 6,
    })
    const S = []
    for (let F = 0; F < 2; F++) {
      const T = l * (-6 - F * 2.6)
      S.push([box(0.15, 2.6, 0.15), colors.woodDark, transform(-4, 1.3, T)])
      S.push([box(0.15, 2.6, 0.15), colors.woodDark, transform(4, 1.3, T)])
      S.push([box(8, 0.06, 0.06), colors.ink, transform(0, 2.5, T)])
      for (let b = 0; b < 16; b++)
        S.push([
          box(0.18, 1.5, 0.04),
          '#f3ead0',
          transform(-3.6 + b * 0.48, 1.75, T, 0, 0, ((b % 3) - 1) * 0.06),
        ])
    }
    m.add(buildModel(S, { hatch: 0.3 }))
    if (r === 1) millParts(parent, context, g + u * 16, v + d * 16, c)
    context.people.add({
      p: new Vector3(
        worldX(g + u * 4 - Math.cos(c) * 5),
        groundHeight(g + u * 4 - Math.cos(c) * 5, v + d * 4),
        worldZ(v + d * 4)
      ),
      rot: -c,
      tunic: colors.paper,
    })
  })
  {
    const { bi: o } = i(group[0].x, group[0].y)
    const r = n[Math.max(0, o - 26)]
    const a = n[Math.max(0, o - 23)]
    const c = Math.atan2(a[1] - r[1], a[0] - r[0])
    const l = r[3] + 5
    const u = []
    const d = Math.ceil((l * 2) / 1.6)
    for (let f = 0; f <= d; f++) {
      const g = -l + (f * l * 2) / d
      const v = Math.sin((g / l) * Math.PI) * 1.4
      const y = r[0] - Math.sin(c) * g + Math.cos(c) * v
      const m = r[1] + Math.cos(c) * g + Math.sin(c) * v
      const p = Math.max(r[2], groundHeight(y, m)) + 1.2
      u.push([
        box(1.9, 3.5, 2.6),
        f % 2 ? colors.granite : colors.granite2,
        transform(
          worldX(y),
          p - 1.75,
          worldZ(m),
          0,
          -c + ((f % 3) - 1) * 0.08,
          0
        ),
      ])
      if (Math.abs(g) < r[3]) {
        u.push([
          box(1.7, 0.18, 1.2),
          '#f6f1e4',
          transform(
            worldX(y + Math.cos(c) * 1.9),
            r[2] + 0.3,
            worldZ(m + Math.sin(c) * 1.9),
            0,
            -c,
            0
          ),
        ])
        if (f % 2)
          context.puffs.emitter(
            new Vector3(
              worldX(y + Math.cos(c) * 2),
              r[2] + 0.4,
              worldZ(m + Math.sin(c) * 2)
            ),
            {
              kind: 2,
              size: 2.2,
              rate: 1.4,
              life: 2.2,
              rise: 0.6,
              spread: 1.2,
              drift: new Vector3(Math.cos(c) * 0.8, 0, Math.sin(c) * 0.8),
            }
          )
      }
    }
    for (let f = 0; f < 2; f++)
      context.people.add({
        p: new Vector3(
          worldX(r[0] - Math.sin(c) * (l - 1.5 - f * 4)),
          Math.max(r[2], groundHeight(r[0], r[1])) + 1.25,
          worldZ(r[1] + Math.cos(c) * (l - 1.5 - f * 4))
        ),
        rot: -c,
        tunic: f ? colors.paper : '#7a6a57',
      })
    parent.add(buildModel(u, { hatch: 0.9 }))
  }
}
function millParts(t, e, n, i, s) {
  const { g: o } = placeGroup(t, n, i)
  o.rotation.y = -s
  const r = []
  r.push([dome(4.2, 4.8, 14), '#b9a07c', transform(-1, 0, 0)])
  r.push([cylinder(0.9, 1.2, 1.4, 10), '#a48a66', transform(-1, 4.9, 0)])
  r.push([box(2.6, 2.2, 0.6), colors.ink, transform(-1, 1.1, 3.9)])
  for (const [u, d] of [
    [3, -3],
    [9, -3],
    [9, 3],
    [3, 3],
  ])
    r.push([box(0.3, 3.6, 0.3), colors.woodDark, transform(u, 1.8, d)])
  r.push([hipRoof(7.6, 7.6, 2.6), colors.thatch, transform(6, 3.6, 0)])
  for (const u of [-1, 1])
    r.push([
      sphere(0.7, 8, 6),
      '#8f7d63',
      transform(2.6, 0.7, 4.6 + u * 0.9, 0, 0, 0, 1.2, 0.7, 0.9),
    ])
  r.push([box(1.4, 1, 0.7), colors.iron, transform(5.5, 0.9, 1.2)])
  for (let u = 0; u < 7; u++)
    r.push([
      cylinder(0.28, 0.22, 0.8, 8),
      '#9a7a5c',
      transform(3.5 + u * 0.75, 0.4, -4.6),
    ])
  for (let u = 0; u < 14; u++)
    r.push([
      box(0.12, 0.06, 3.2),
      '#cfc6b4',
      transform(
        -7.5 + (u % 5) * 0.3,
        1.5 + Math.floor(u / 5) * 0.12,
        7 + (u % 3) * 0.1,
        0,
        (u % 4) * 0.2 - 0.3,
        0.2
      ),
    ])
  r.push([box(2.4, 0.8, 3.6), colors.woodDark, transform(-7.5, 0.9, 7)])
  for (const u of [-1, 1])
    r.push([
      cylinder(0.6, 0.6, 0.18, 10),
      colors.wood,
      transform(-7.5 + u * 1.3, 0.6, 7, 0, 0, Math.PI / 2),
    ])
  for (let u = 0; u < 6; u++)
    r.push([
      cone(0.7, 1.4, 3),
      '#a39d92',
      transform(
        6 + (u % 3) * 1.3,
        0.5 + Math.floor(u / 3) * 0.45,
        6.5,
        Math.PI / 2,
        0,
        0
      ),
    ])
  o.add(buildModel(r))
  const a = new Mesh(
    new PlaneGeometry(2.2, 1.8),
    new MeshBasicMaterial({ color: '#e0a24f' })
  )
  a.position.set(-1, 1.1, 4.25)
  o.add(a)
  e.anim.push((u, d) => {
    const f = 0.75 + 0.25 * Math.sin(d * 13) * Math.sin(d * 7.3)
    a.material.color.setRGB(0.88 * f + 0.1, 0.55 * f + 0.05, 0.25 * f)
  })
  const c = new Vector3(-1, 5.8, 0).applyEuler(o.rotation).add(o.position)
  e.puffs.emitter(c, { size: 5, rate: 2.4, life: 9, rise: 3.4, spread: 1.2 })
  const l = new Vector3(-1, 1.2, 4.6).applyEuler(o.rotation).add(o.position)
  e.puffs.emitter(l, {
    kind: 1,
    size: 1.2,
    rate: 10,
    life: 0.5,
    rise: 1.6,
    spread: 1.4,
    drift: new Vector3(),
  })
  for (const u of [
    [5.5, 2.4],
    [3.2, 5.6],
  ])
    e.people.add({
      p: new Vector3(u[0], 0, u[1]).applyEuler(o.rotation).add(o.position),
      rot: -s + Math.PI,
      tunic: colors.ink,
    })
}
function seaFort(parent, context) {
  const n = world.islands.holm
  const i = n.reduce((_, D) => _ + D[0], 0) / n.length
  const group = n.reduce((_, D) => _ + D[1], 0) / n.length
  const { g: heightAt, gh: pointAt, wp: a } = placeGroup(parent, i, group)
  const c = []
  const f = Array.from({ length: 11 }, (_, D) => {
    const C = (D / 11) * tau
    return [Math.cos(C) * 16, Math.sin(C) * 13.5]
  })
  const g = Math.atan2(900 - group, 760 - i)
  const v = (_) => {
    const D =
      Math.atan2(f[_][1] + f[(_ + 1) % 11][1], f[_][0] + f[(_ + 1) % 11][0]) - g
    return Math.abs(Math.atan2(Math.sin(D), Math.cos(D)))
  }
  let y = 0
  for (let _ = 1; _ < 11; _++) if (v(_) < v(y)) y = _
  for (let _ = 0; _ < 11; _++) {
    const D = f[_]
    const C = f[(_ + 1) % 11]
    addSteps(c, D, C, 12, 2.8, {
      base: pointAt(...D),
      baseB: pointAt(...C),
      color: colors.granite,
    })
  }
  f.forEach((_, D) =>
    addTower(c, _[0], _[1], 3.8, 14, {
      roof: D % 4 === 1,
      base: pointAt(..._),
      color: colors.granite,
      roofColor: colors.roofDark,
    })
  )
  const m = pointAt(0, 0)
  c.push([box(11, 15, 8.5), colors.stone, transform(0, m + 6.5, 0)])
  c.push([box(11.8, 0.4, 9.3), colors.stone2, transform(0, m + 14.1, 0)])
  c.push([box(7, 4, 5.5), colors.stone2, transform(0, m + 16.2, 0)])
  for (let _ = 0; _ < 4; _++)
    for (const D of [-1, 1])
      for (const C of [7.2, 11.2])
        c.push([
          box(0.9, 1.7, 0.15),
          colors.ink,
          transform(-3.6 + _ * 2.4, m + C, D * 4.3),
        ])
  for (const [_, D] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    addSpire(c, transform(_ * 4.8, m + 14.3, D * 3.7), {
      r: 1,
      h: 1.7,
      color: colors.stone,
      crown: colors.roofDark,
    })
  c.push([dome(2.8, 3.1, 12), colors.roofDark, transform(0, m + 18.2, 0)])
  addFinial(c, 0, m + 21.2, 0, 1.2, colors.roofDark)
  const p = ((f[y][0] + f[(y + 1) % 11][0]) / 2) * 1.08
  const E = ((f[y][1] + f[(y + 1) % 11][1]) / 2) * 1.08
  const x = -Math.atan2(E, p) + Math.PI / 2
  c.push([
    box(3.6, 6.2, 0.6),
    colors.woodDark,
    transform(p, pointAt(p, E) + 3.1, E, 0, x, 0),
  ])
  for (let _ = 0; _ < 4; _++)
    c.push([
      box(3.7, 0.22, 0.65),
      colors.iron,
      transform(p, pointAt(p, E) + 0.9 + _ * 1.3, E, 0, x, 0),
    ])
  const M = Math.cos(Math.atan2(E, p))
  const R = Math.sin(Math.atan2(E, p))
  c.push([
    box(3.2, 10.5, 0.4),
    colors.wood,
    transform(p + M * 1.2, pointAt(p, E) + 5.6, E + R * 1.2, 0, x, 0),
  ])
  for (let _ = 0; _ < 7; _++)
    c.push([
      box(3.3, 0.14, 0.45),
      colors.woodDark,
      transform(
        p + M * 1.25,
        pointAt(p, E) + 1.2 + _ * 1.45,
        E + R * 1.25,
        0,
        x,
        0
      ),
    ])
  c.push([
    cylinder(0.06, 0.06, 4, 4),
    colors.iron,
    transform(
      p + M * 0.5 - R * 1.4,
      pointAt(p, E) + 12.2,
      E + R * 0.5 + M * 1.4,
      0.5,
      0,
      0
    ),
  ])
  c.push([
    cylinder(0.06, 0.06, 4, 4),
    colors.iron,
    transform(
      p + M * 0.5 + R * 1.4,
      pointAt(p, E) + 12.2,
      E + R * 0.5 - M * 1.4,
      0.5,
      0,
      0
    ),
  ])
  heightAt.add(buildModel(c))
  context.flags.add(a(0, m + 28.5, 0), 0.6, 2.6, colors.ink)
  heightAt.add(
    buildModel(
      [[cylinder(0.1, 0.1, 6, 5), colors.woodDark, transform(0, m + 25.5, 0)]],
      { hatch: 0 }
    )
  )
  context.puffs.emitter(a(3.5, m + 19, -2), { size: 1.6, rate: 0.7, life: 6 })
  for (let _ = 0; _ < 11; _ += 2) {
    const D = f[_]
    context.people.add({
      p: a(D[0] * 0.88, pointAt(D[0], D[1]) + 12.05, D[1] * 0.88),
      rot: Math.atan2(D[0], D[1]),
      tunic: colors.paper,
      spear: true,
      shield: '#1f1a15',
    })
  }
  const P = placeGroup(parent, 806, 858)
  const S = []
  for (const [_, D] of [
    [-2, -2],
    [2, -2],
    [2, 2],
    [-2, 2],
  ])
    S.push([box(0.4, 7, 0.4), colors.woodDark, transform(_, 3, D)])
  S.push([box(5.4, 0.4, 5.4), colors.wood, transform(0, 6.2, 0)])
  S.push([box(4.6, 3, 4.6), colors.wood, transform(0, 7.9, 0)])
  S.push([hipRoof(6, 6, 3.2), colors.thatch, transform(0, 9.4, 0)])
  S.push([box(0.8, 7, 0.1), colors.woodDark, transform(3, 3.2, 0, 0, 0, 0.35)])
  S.push([box(6, 0.3, 0.3), colors.woodDark, transform(0, 1.6, 6)])
  for (let _ = 0; _ < 6; _++)
    S.push([
      cylinder(0.85, 0.85, 0.15, 14),
      '#1f1a15',
      transform(-2.5 + _, 1.4, 6.2, Math.PI / 2, 0, 0),
    ])
  P.g.add(buildModel(S))
  const F = 868
  const T = 872
  const b = Math.atan2(860 - T, 806 - F)
  for (let _ = 0; _ < 3; _++)
    for (let D = 0; D < 7; D++) {
      const C =
        F + Math.cos(b) * -_ * 2.2 + Math.cos(b + Math.PI / 2) * (D - 3) * 1.3
      const L =
        T + Math.sin(b) * -_ * 2.2 + Math.sin(b + Math.PI / 2) * (D - 3) * 1.3
      context.people.add({
        p: new Vector3(worldX(C), Math.max(groundHeight(C, L), 0.6), worldZ(L)),
        rot: -b + Math.PI / 2,
        tunic: colors.paper,
        spear: _ > 0,
        shield: '#1f1a15',
      })
    }
  context.flags.add(
    new Vector3(
      worldX(F + 3),
      Math.max(groundHeight(F, T), 0.6) + 6,
      worldZ(T - 3)
    ),
    -b,
    2,
    colors.ink
  )
  const k = buildModel(
    [[cylinder(0.08, 0.08, 6, 4), colors.woodDark, transform(0, 3, 0)]],
    { hatch: 0 }
  )
  k.position.set(
    worldX(F + 3),
    Math.max(groundHeight(F, T), 0.6),
    worldZ(T - 3)
  )
  parent.add(k)
}
function strand(parent, context) {
  const n = (u) => {
    for (let d = 760; d > 520; d -= 0.5)
      if (shoreDistance(d, u) < 3) return d + 2.5
    return 640
  }
  const i = (u) => {
    const d = []
    for (let f = -2; f <= 2; f++) {
      const g = u * (1 - Math.abs(f) * 0.08)
      d.push([
        cylinder(0.36, 0.33, g, 7),
        f % 2 ? colors.wood : '#a88c68',
        transform(0, 0.4, f * 0.68, 0, 0, Math.PI / 2),
      ])
    }
    d.push([
      cone(0.34, 1.6, 6),
      colors.wood,
      transform(u / 2 + 0.4, 0.95, 0, 0, 0, -0.9),
    ])
    for (const f of [-u * 0.3, 0, u * 0.3])
      d.push([
        new TorusGeometry(1.75, 0.06, 3, 12, Math.PI),
        colors.ink,
        transform(f, 0.4, 0, 0, Math.PI / 2, 0, 1, 0.3, 1),
      ])
    d.push([
      cylinder(0.07, 0.07, u * 0.7, 5),
      colors.woodDark,
      transform(-0.4, 0.85, 0.3, 0, 0.1, Math.PI / 2),
    ])
    d.push([
      cylinder(0.22, 0.22, u * 0.55, 8),
      '#e9e0cb',
      transform(-0.2, 1, -0.4, 0, -0.08, Math.PI / 2),
    ])
    return d
  }
  ;[
    [600, 0.2, 7.5],
    [650, -0.3, 6.5],
    [690, -0.4, 7],
    [735, 0.5, 6],
  ].forEach(([u, d, f]) => {
    const g = n(u)
    const v = buildModel(i(f), { hatch: 0.8 })
    v.position.set(worldX(g), groundHeight(g, u) + 0.05, worldZ(u))
    v.rotation.set(0, d + Math.PI, 0.05)
    parent.add(v)
  })
  {
    const d = n(668) + 12
    const f = []
    for (let v = 0; v < 4; v++)
      f.push([
        cylinder(0.08, 0.1, 3.2, 4),
        colors.woodDark,
        transform(0, 1.6, v * 3),
      ])
    f.push([box(0.05, 0.05, 9.2), colors.ink, transform(0, 3, 4.5)])
    for (let v = 0; v < 12; v++)
      f.push([
        box(0.03, 2.4, 0.03),
        colors.ink,
        transform(0, 1.8, 0.2 + v * 0.75, 0, 0, v % 2 ? 0.04 : -0.04),
      ])
    for (let v = 0; v < 6; v++)
      f.push([box(0.03, 0.03, 9), colors.ink, transform(0, 0.8 + v * 0.4, 4.5)])
    for (let v = 0; v < 9; v++)
      f.push([sphere(0.12, 5, 4), '#e9e0cb', transform(0, 3, 0.4 + v * 1.05)])
    const g = buildModel(f, { hatch: 0.3, shadow: false })
    g.position.set(worldX(d), groundHeight(d, 668), worldZ(668))
    g.rotation.y = 0.2
    parent.add(g)
  }
  const group = n(560) + 22
  const heightAt = 560
  const pointAt = []
  pointAt.push([box(6.5, 1.2, 6.5), colors.granite2, transform(0, 0.4, 0)])
  for (let u = 0; u < 4; u++) {
    const d = 5 - u * 0.75
    pointAt.push([
      box(d, 3.3, d),
      u % 2 ? colors.granite : colors.stone,
      transform(0, 1 + u * 3.3 + 1.65, 0),
    ])
    pointAt.push([
      box(d + 0.6, 0.3, d + 0.6),
      colors.stone2,
      transform(0, 1 + (u + 1) * 3.3, 0),
    ])
  }
  pointAt.push([box(0.9, 1.8, 0.15), colors.ink, transform(0, 2, 2.55)])
  pointAt.push([cylinder(1.4, 0.9, 1, 10), colors.iron, transform(0, 14.8, 0)])
  const a = buildModel(pointAt, { hatch: 0.9 })
  a.position.set(worldX(group), groundHeight(group, heightAt), worldZ(heightAt))
  parent.add(a)
  context.puffs.emitter(
    new Vector3(
      worldX(group),
      groundHeight(group, heightAt) + 15.4,
      worldZ(heightAt)
    ),
    {
      kind: 1,
      size: 1.8,
      rate: 12,
      life: 0.7,
      rise: 2.2,
      spread: 0.8,
      drift: new Vector3(),
    }
  )
  context.puffs.emitter(
    new Vector3(
      worldX(group),
      groundHeight(group, heightAt) + 17,
      worldZ(heightAt)
    ),
    { size: 2.6, rate: 1.4, life: 7 }
  )
  const c = []
  for (let u = 0; u < 6; u++)
    c.push([
      cylinder(0.18, 0.24, 3 + u * 0.4, 6),
      '#c9b591',
      transform(u * 0.2, 0.2, 0, 0, u * 0.9, Math.PI / 2),
    ])
  const l = buildModel(c, { hatch: 0.5 })
  l.position.set(worldX(group - 8), groundHeight(group - 8, 572), worldZ(572))
  parent.add(l)
  context.walker = context.people.add({ p: new Vector3(), tunic: '#7a6a57' })
}
export {
  placeGroup,
  addWall,
  localPoint,
  placeModel,
  stoneModel,
  towerModel,
  buildPlaces,
}
