import {
  Vector3,
  CylinderGeometry,
  Mesh,
  InstancedMesh,
  BoxGeometry,
  Color,
  Matrix4,
  Quaternion,
  Euler,
  PlaneGeometry,
  TorusGeometry,
  SphereGeometry,
  Group,
} from 'three'
import {
  colors,
  box,
  sphere,
  cylinder,
  dome,
  addFinial,
  addTempleTower,
  addShrine,
  addPavilion,
  addSpire,
  addHouse,
  buildModel,
  hipRoof,
  cone,
  addTower,
} from './architecture'
import { transform, sites, mergeParts, nearSite, riverSites } from './models'
import { elephant } from './actors'
import {
  placeGroup,
  addWall,
  localPoint,
  placeModel,
  stoneModel,
  towerModel,
} from './places'
import {
  seededRandom,
  worldX,
  groundHeight,
  worldZ,
  world,
  shoreDistance,
} from './world'
import { inkMaterial } from './materials'
import { palmModel } from './flora'
const tau = Math.PI * 2
const vector = (x, y, z) => new Vector3(x, y, z)
const granite = colors.granite
const graniteDark = colors.granite2
const limestone = '#e3dac2'
const sandstone = '#dcd3bb'
const darkWood = '#7b5f45'
const wood = '#94775a'
function platform(t, e, n, i, s, o, r = limestone, a = 0.3, c = 0) {
  let l = -1e9
  let u = 1e9
  const d = Math.cos(c)
  const f = Math.sin(c)
  for (let y = 0; y <= 8; y++)
    for (let m = 0; m <= 8; m++) {
      const p = (y / 8 - 0.5) * s
      const E = (m / 8 - 0.5) * o
      const x = e(n + p * d - E * f, i + p * f + E * d)
      l = Math.max(l, x)
      u = Math.min(u, x)
    }
  const g = l + a
  const v = g - u + 2
  t.push([box(s, v, o), r, transform(n, g - v / 2, i, 0, -c, 0)])
  return g
}
function wall(t, e, n, i, s, o, r = granite) {
  const a = n[0] - e[0]
  const c = n[1] - e[1]
  const l = Math.hypot(a, c)
  const u = Math.atan2(c, a)
  const d = (e[0] + n[0]) / 2
  const f = (e[1] + n[1]) / 2
  t.push([
    box(l + 0.1, i + 1, s),
    r,
    transform(d, o + (i - 1) / 2, f, 0, -u, 0),
  ])
  t.push([
    box(l + 0.3, 0.3, s + 0.35),
    graniteDark,
    transform(d, o + i * 0.45, f, 0, -u, 0),
  ])
  const g = new CylinderGeometry(
    s * 0.62,
    s * 0.62,
    l + 0.3,
    8,
    1,
    false,
    0,
    Math.PI
  )
  g.rotateZ(Math.PI / 2)
  t.push([g, graniteDark, transform(d, o + i, f, 0, -u, 0)])
}
function column(t, e, n, i, s, o, r = 5, a = graniteDark) {
  const c = Math.max(1, Math.ceil((s - o) / 0.32))
  for (let l = 0; l < c; l++) {
    const u = s - (l + 1) * ((s - o) / c)
    t.push([
      box(0.45, s - u + 0.4, r),
      a,
      transform(
        e + Math.cos(i) * (l * 0.45 + 0.2),
        (s + u) / 2 - 0.2,
        n + Math.sin(i) * (l * 0.45 + 0.2),
        0,
        -i,
        0
      ),
    ])
  }
}
function stairway(t, e, n, i, s, o, r = null) {
  const a = n[0] - e[0]
  const c = n[1] - e[1]
  const l = Math.hypot(a, c)
  const u = a / l
  const d = c / l
  const f = -d
  const g = u
  const v = Math.floor(l / 2.4)
  for (let m = 1; m < v; m++) {
    const p = (m / v) * l
    if (r && Math.abs(p - l / 2) < r) continue
    const E = e[0] + u * p + f * i
    const x = e[1] + d * p + g * i
    t.push([box(0.42, s, 0.42), granite, transform(E, o + s / 2, x)])
    t.push([box(0.7, 0.26, 0.7), graniteDark, transform(E, o + s - 0.1, x)])
  }
  const y = r
    ? [
        [0, l / 2 - r],
        [l / 2 + r, l],
      ]
    : [[0, l]]
  for (const [m, p] of y) {
    const E = (m + p) / 2
    t.push([
      box(p - m, 0.35, i + 0.9),
      graniteDark,
      transform(
        e[0] + u * E + f * (i / 2),
        o + s + 0.17,
        e[1] + d * E + g * (i / 2),
        0,
        -Math.atan2(d, u),
        0
      ),
    ])
  }
}
function templeModel(t, e, n, i = wood, s = null) {
  const o = (r) => (s ? s.clone().multiply(r) : r)
  t.push([
    sphere(1, 10, 8),
    i,
    o(transform(e, 3, n, 0, 0, 0.55, 1.05, 0.48, 0.42)),
  ])
  t.push([
    cylinder(0.22, 0.3, 1.2, 6),
    i,
    o(transform(e + 0.8, 3.75, n, 0, 0, -0.5)),
  ])
  t.push([box(0.9, 0.36, 0.3), i, o(transform(e + 1.25, 4.25, n, 0, 0, -0.5))])
  t.push([
    box(0.12, 0.5, 0.36),
    colors.ink,
    o(transform(e + 0.95, 4.35, n, 0, 0, 0.3)),
  ])
  for (const r of [-1, 1]) {
    t.push([
      cylinder(0.09, 0.11, 1.2, 5),
      i,
      o(transform(e + 0.55, 2.75, n + r * 0.2, 0, 0, 1.25)),
    ])
    t.push([
      cylinder(0.1, 0.12, 1.5, 5),
      i,
      o(transform(e - 0.6, 2.05, n + r * 0.2, 0, 0, 0.15)),
    ])
  }
  t.push([
    cylinder(0.05, 0.12, 1.1, 5),
    i,
    o(transform(e - 1, 2.75, n, 0, 0, 0.9)),
  ])
}
function templeParts() {
  const t = []
  for (const n of [-1, 1])
    for (const i of [-1, 1]) {
      t.push([
        cylinder(1.5, 1.5, 0.55, 16),
        darkWood,
        transform(n * 2, 1.5, i * 2.3, Math.PI / 2, 0, 0),
      ])
      t.push([
        cylinder(1.58, 1.58, 0.34, 16),
        colors.ink,
        transform(n * 2, 1.5, i * 2.3, Math.PI / 2, 0, 0),
      ])
      t.push([
        cylinder(0.36, 0.36, 0.75, 8),
        colors.ink,
        transform(n * 2, 1.5, i * 2.3, Math.PI / 2, 0, 0),
      ])
    }
  t.push([box(4.8, 1.1, 3.6), darkWood, transform(0, 2.15, 0)])
  t.push([box(5.6, 0.8, 4.4), wood, transform(0, 3, 0)])
  for (const n of [-1, 1])
    for (let i = 0; i < 5; i++)
      t.push([
        box(0.62, 0.48, 0.1),
        colors.ink,
        transform(-2.2 + i * 1.1, 3, n * 2.22),
      ])
  t.push([box(6.4, 0.75, 5.4), darkWood, transform(0, 3.75, 0)])
  t.push([box(6.9, 0.3, 5.9), wood, transform(0, 4.25, 0)])
  for (const n of [-1, 1])
    for (const i of [-1, 1])
      t.push([box(0.28, 3.9, 0.28), darkWood, transform(n * 3.1, 6.3, i * 2.6)])
  for (const n of [-1, 1]) {
    t.push([box(6.4, 0.16, 0.16), wood, transform(0, 5, n * 2.6)])
    t.push([box(0.16, 0.16, 5.4), wood, transform(n * 3.1, 5, 0)])
  }
  t.push([box(2.4, 2.6, 2.4), wood, transform(-0.3, 5.7, 0)])
  t.push([box(7.2, 0.3, 6.2), wood, transform(0, 8.35, 0)])
  for (const n of [-1, 1])
    for (let i = 0; i < 9; i++) {
      t.push([
        box(0.12, 0.9, 0.06),
        i % 2 ? colors.paper : colors.red,
        transform(-3.2 + i * 0.8, 7.75, n * 3.05),
      ])
      if (i < 7)
        t.push([
          box(0.06, 0.9, 0.12),
          i % 2 ? colors.paper : colors.red,
          transform(n * 3.55, 7.75, -2.4 + i * 0.8),
        ])
    }
  let e = 8.5
  for (const [n, i, s, o] of [
    [3.9, 3.4, 1.15, colors.red],
    [3.4, 2.85, 1.05, colors.paper],
    [2.85, 2.3, 1, colors.red],
    [2.3, 1.75, 0.95, colors.paper],
    [1.75, 1.25, 0.85, colors.red],
    [1.25, 0.9, 0.7, colors.paper],
  ]) {
    t.push([
      cylinder(i, n, s, 8),
      o,
      transform(0, e + s / 2, 0, 0, Math.PI / 8, 0),
    ])
    t.push([
      cylinder(n + 0.05, n + 0.05, 0.12, 8),
      colors.ink,
      transform(0, e + 0.04, 0, 0, Math.PI / 8, 0),
    ])
    e += s
  }
  t.push([dome(1, 1, 10), colors.red, transform(0, e, 0)])
  addFinial(t, 0, e + 0.95, 0, 1.3, colors.gold)
  t.push([
    cylinder(0.04, 0.04, 2, 4),
    colors.woodDark,
    transform(0, e + 2.4, 0),
  ])
  templeModel(t, 4.7, -1.15)
  templeModel(t, 4.7, 1.15)
  t.push([box(1.2, 0.25, 3.6), darkWood, transform(3.9, 2, 0)])
  return t
}
function addTempleParts(t, e, n = 1, i = granite, s = graniteDark) {
  for (const [o, r, a] of elephant({ kind: 'plain', color: i, dark: s }))
    t.push([
      o,
      r === colors.ivory ? colors.stone : r,
      e
        .clone()
        .multiply(transform(0, 0, 0, 0, 0, 0, n))
        .multiply(a),
    ])
}
function buildTemples(t, e) {
  templeTown(t, e)
  elephantStables(t, e)
  rockTemples(t, e)
  shoreTemple(t, e)
  hillFort(t, e)
  for (const [n, i, s] of [
    ['vTemple1', false, true],
    ['vTemple2', false, true],
    ['vTemple3', false, false],
    ['vTemple4', false, false],
    ['vTemple5', true, false],
    ['vTemple6', false, true],
    ['vTemple7', false, false],
    ['vTemple8', true, false],
  ])
    villageTemple(t, e, sites[n], i, s)
  riverTemples(t, e)
}
function templeTown(parent, context) {
  const [n, i] = sites.templeTown
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, n, i)
  const c = []
  const l = seededRandom(77)
  const v = platform(c, heightAt, 0, 0, 60, 48, limestone, 0.35)
  const y = [
    {
      x: 28,
      z: 0,
      ry: Math.PI / 2,
      o: { w: 14, d: 9, bh: 8, tiers: 7, th: 3 },
    },
    {
      x: -28,
      z: 0,
      ry: Math.PI / 2,
      o: { w: 11, d: 7.5, bh: 7, tiers: 5, th: 2.9 },
    },
    { x: 0, z: -22, ry: 0, o: { w: 10, d: 7, bh: 6.5, tiers: 4, th: 2.8 } },
    { x: 0, z: 22, ry: 0, o: { w: 10, d: 7, bh: 6.5, tiers: 4, th: 2.8 } },
  ]
  for (const O of y)
    O.top = addTempleTower(c, transform(O.x, v, O.z, 0, O.ry, 0), O.o).top + v
  const m = (O) => O.o.w / 2 + 0.2
  wall(c, [28, -22], [28, -m(y[0])], 6, 1.6, v)
  wall(c, [28, m(y[0])], [28, 22], 6, 1.6, v)
  wall(c, [-28, -22], [-28, -m(y[1])], 6, 1.6, v)
  wall(c, [-28, m(y[1])], [-28, 22], 6, 1.6, v)
  wall(c, [-28, -22], [-m(y[2]), -22], 6, 1.6, v)
  wall(c, [m(y[2]), -22], [28, -22], 6, 1.6, v)
  wall(c, [-28, 22], [-m(y[3]), 22], 6, 1.6, v)
  wall(c, [m(y[3]), 22], [28, 22], 6, 1.6, v)
  for (const [O, I] of [
    [28, -22],
    [28, 22],
    [-28, -22],
    [-28, 22],
  ])
    c.push([box(2.4, 7.2, 2.4), graniteDark, transform(O, v + 2.6, I)])
  column(c, 32.5, 0, 0, v, heightAt(34, 0), 6)
  column(c, -31.75, 0, Math.PI, v, heightAt(-33, 0), 5)
  column(c, 0, -25.5, -Math.PI / 2, v, heightAt(0, -27), 5)
  column(c, 0, 25.5, Math.PI / 2, v, heightAt(0, 27), 5)
  const p =
    addTempleTower(c, transform(17, v, 0, 0, Math.PI / 2, 0), {
      w: 8,
      d: 5.5,
      bh: 5,
      tiers: 3,
      th: 2.4,
    }).top + v
  wall(c, [17, -13], [17, -4.2], 4.6, 1.2, v)
  wall(c, [17, 4.2], [17, 13], 4.6, 1.2, v)
  wall(c, [-17, -13], [-17, 13], 4.6, 1.2, v)
  wall(c, [-17, -13], [17, -13], 4.6, 1.2, v)
  wall(c, [17, 13], [-17, 13], 4.6, 1.2, v)
  stairway(c, [-16.4, 12.4], [-16.4, -12.4], 2.4, 3.2, v)
  stairway(c, [-16.4, -12.4], [16.4, -12.4], 2.4, 3.2, v)
  stairway(c, [16.4, 12.4], [-16.4, 12.4], 2.4, 3.2, v)
  stairway(c, [16.4, -12.4], [16.4, 12.4], 2.4, 3.2, v, 4.6)
  const E =
    addShrine(c, transform(-3, v, 0), { s: 11, bh: 8, tiers: 10, th: 2.3 })
      .top + v
  addPavilion(c, transform(7.6, v, 0, 0, Math.PI / 2, 0), {
    w: 6.6,
    d: 6.2,
    h: 3.4,
    cols: 3,
    rows: 3,
    full: true,
  })
  addPavilion(c, transform(-15.5, v, -17.4), {
    w: 20,
    d: 6.4,
    h: 3.6,
    cols: 13,
    rows: 5,
    full: true,
    parapet: true,
  })
  addPavilion(c, transform(14.5, v, 17.6, 0, Math.PI, 0), {
    w: 9,
    d: 5,
    h: 3.1,
    cols: 5,
    rows: 2,
    full: true,
  })
  addShrine(c, transform(-21.5, v, 17.2), {
    s: 4.2,
    bh: 3.8,
    tiers: 3,
    th: 1.8,
  })
  const x = 13
  const M = 40
  const R = Math.max(
    heightAt(x - 8, M - 8),
    heightAt(x + 8, M - 8),
    heightAt(x - 8, M + 8),
    heightAt(x + 8, M + 8),
    heightAt(x, M)
  )
  addWall(c, transform(x, R, M), 7.5, 6, 1.5, granite, graniteDark)
  const P = R + 0.18 + 0.1
  c.push([box(3.6, 4, 3.6), graniteDark, transform(x, P + 0.25 - 2, M)])
  addSpire(c, transform(x, P + 0.25, M), {
    r: 1.5,
    h: 2,
    n: 4,
    color: granite,
    crown: colors.roofDark,
  })
  const S = 35
  const F = 29
  const T = 5
  const b = []
  const k = (O, I, ct, Q) => {
    for (let lt = 0; lt <= 6; lt++) {
      const dt = ct + ((Q - ct) * lt) / 6
      b.push([O + Math.cos(dt) * T, I + Math.sin(dt) * T])
    }
  }
  k(S - T, -F + T, 0, -Math.PI / 2)
  k(-S + T, -F + T, -Math.PI / 2, -Math.PI)
  k(-S + T, F - T, Math.PI, Math.PI / 2)
  k(S - T, F - T, Math.PI / 2, 0)
  const _ = []
  let D = 0
  for (let O = 0; O < b.length; O++) {
    const I = b[O]
    const ct = b[(O + 1) % b.length]
    const Q = Math.hypot(ct[0] - I[0], ct[1] - I[1])
    _.push({ a: I, b: ct, l: Q, s: D })
    D += Q
  }
  const C = (O) => {
    O = ((O % D) + D) % D
    let I = 0
    while (I < _.length - 1 && _[I].s + _[I].l < O) I++
    const ct = _[I]
    const Q = (O - ct.s) / ct.l
    return {
      x: ct.a[0] + (ct.b[0] - ct.a[0]) * Q,
      z: ct.a[1] + (ct.b[1] - ct.a[1]) * Q,
      ang: Math.atan2(ct.b[1] - ct.a[1], ct.b[0] - ct.a[0]),
    }
  }
  for (let O = 0; O < D; O += 2.5) {
    const I = C(O)
    c.push([
      box(3.1, 0.7, 6.2),
      sandstone,
      transform(I.x, heightAt(I.x, I.z) + 0.02, I.z, 0, -I.ang, 0),
    ])
  }
  const L = []
  for (const O of [-13, -4.5, 4.5, 13]) {
    L.push([S + 7.2, O, -Math.PI / 2])
    L.push([-S - 7.2, O, Math.PI / 2])
  }
  for (const O of [-22, -13.5, -5, 3.5, 12, 20.5]) L.push([O, -F - 7.2, 0])
  for (const O of [-24, -16, -8]) L.push([O, F + 7.2, Math.PI])
  for (const [O, I, ct] of L) {
    const Q = []
    addHouse(
      Q,
      0,
      0,
      0,
      6.2 + l() * 1.2,
      4,
      2.9 + (l() < 0.3 ? 1.6 : 0),
      2.1,
      l() < 0.5 ? colors.stone : colors.stone2,
      l() < 0.35 ? colors.roofDark : colors.roof,
      true
    )
    const lt = Math.max(
      heightAt(O - 2, I - 2),
      heightAt(O + 2, I + 2),
      heightAt(O, I)
    )
    Q.forEach((dt) => {
      dt[2] = transform(O, lt, I, 0, ct, 0).multiply(dt[2])
      c.push(dt)
    })
    c.push([
      box(7, 1.2, 6.5),
      graniteDark,
      transform(O, lt - 0.45, I, 0, ct, 0),
    ])
  }
  for (const O of [-21, -17.5, 17.5, 21]) {
    const I = S + 3.2
    const ct = heightAt(I, O)
    for (const [Q, lt] of [
      [-1, -1.3],
      [1, -1.3],
      [-1, 1.3],
      [1, 1.3],
    ])
      c.push([
        box(0.12, 2.1 + (Q > 0 ? 0.5 : 0), 0.12),
        colors.woodDark,
        transform(I + Q, ct + 1.05, O + lt),
      ])
    c.push([
      box(2.4, 0.08, 3),
      O > 0 ? colors.red : colors.canvas,
      transform(I, ct + 2.4, O, 0, 0, 0.2),
    ])
    c.push([box(1.8, 0.7, 2.4), colors.wood, transform(I, ct + 0.35, O)])
    for (let Q = 0; Q < 3; Q++)
      c.push([
        sphere(0.22, 6, 4),
        Q % 2 ? colors.gold : colors.paper,
        transform(I - 0.4 + Q * 0.4, ct + 0.85, O),
      ])
  }
  const V = buildModel(c, { hatch: 1.05 })
  group.add(V)
  for (const O of y)
    for (const I of [-1, 1]) {
      const ct = O.x + (O.ry ? 0 : I * O.o.w * 0.3)
      const Q = O.z + (O.ry ? I * O.o.w * 0.3 : 0)
      context.flags.add(pointAt(ct, O.top + 1.2, Q), l() * tau, 1.6)
    }
  context.flags.add(pointAt(-3, E + 1.5, 0), 0.4, 2)
  context.flags.add(pointAt(17, p + 1, 0), 0.4, 1.2)
  const K = context.people
  const et = [
    [22, -15],
    [22, 15],
    [-22, -6],
    [-22, 6],
    [4, -17],
    [4, 17],
    [-8, 18],
    [10, -9],
    [10, 9],
    [-12, -9],
    [-12, 9],
    [24, 0],
    [-24, 0],
  ]
  for (const [O, I] of et)
    for (let ct = 0; ct < 2; ct++)
      K.add({
        p: pointAt(O + (l() - 0.5) * 4, v, I + (l() - 0.5) * 3),
        rot: l() * tau,
        tunic: [colors.paper, '#e9e0cb', colors.red, colors.stone2][
          Math.floor(l() * 4)
        ],
        scale: 0.95,
      })
  for (let O = 0; O < D; O += 3.3) {
    if (l() < 0.35) continue
    const I = C(O)
    const ct = -Math.sin(I.ang)
    const Q = Math.cos(I.ang)
    const lt = 3.6 + l() * 0.8
    const dt = I.x + ct * lt
    const gt = I.z + Q * lt
    K.add({
      p: pointAt(dt, heightAt(dt, gt), gt),
      rot: Math.atan2(-ct, -Q),
      tunic: [colors.paper, '#e9e0cb', colors.red, '#7a6a57', colors.stone2][
        Math.floor(l() * 5)
      ],
      scale: 0.92 + l() * 0.1,
    })
  }
  context.herd.add({
    p: pointAt(4, v, 17.6),
    rot: 0,
    kind: 'plain',
    rate: 0,
    phase: 2.3,
  })
  K.add({ p: pointAt(6.5, v, 19.2), rot: Math.PI / 2, tunic: colors.paper })
  const nt = new Mesh(
    mergeParts(templeParts()),
    inkMaterial(null, { vertexColors: true, hatch: 1 })
  )
  nt.castShadow = true
  nt.receiveShadow = true
  parent.add(nt)
  const J = 26
  const st = new InstancedMesh(
    new BoxGeometry(1, 0.16, 0.16),
    inkMaterial(null, { color: new Color('#8a7458'), hatch: 0.4 }),
    J * 2
  )
  st.castShadow = true
  st.frustumCulled = false
  parent.add(st)
  const pt = []
  for (let O = 0; O < 30; O++)
    pt.push(
      K.add({
        p: vector(0, 0, 0),
        tunic: [colors.paper, '#e9e0cb', colors.red, '#7a6a57', colors.stone2][
          O % 5
        ],
        scale: 0.95,
      })
    )
  const B = [
    K.add({ p: vector(0, 0, 0), tunic: '#7a6a57' }),
    K.add({ p: vector(0, 0, 0), tunic: '#7a6a57' }),
  ]
  const W = context.herd.add({
    p: vector(0, 0, 0),
    kind: 'plain',
    rate: 0,
    phase: 5.1,
  })
  const Y = new Matrix4()
  const z = new Quaternion()
  const G = new Euler()
  const ht = vector(1, 1, 1)
  const at = vector(0, 0, 0)
  let ft = D * 0.12
  const rt = (O, I, ct = 0) =>
    vector(worldX(n + O), groundHeight(n + O, i + I) + ct, worldZ(i + I))
  context.anim.push((O, I) => {
    const ct = Math.pow(Math.max(0, Math.sin(I * 1.15)), 2)
    ft += Math.min(O, 0.1) * 1.9 * ct
    const Q = C(ft)
    const lt = C(ft + 2.5)
    const dt = Math.atan2(-(lt.z - Q.z), lt.x - Q.x)
    const gt = rt(Q.x, Q.z)
    nt.position.copy(gt)
    nt.rotation.set(0, dt, Math.sin(I * 1.15) * 0.012 * ct, 'YZX')
    const yt = [[], []]
    for (let N = 0; N <= J; N++) {
      const it = C(ft + 4.4 + N * 0.95)
      const bt = -Math.sin(it.ang)
      const St = Math.cos(it.ang)
      for (const [Mt, Xt] of [
        [0, -1],
        [1, 1],
      ])
        yt[Mt].push(
          rt(
            it.x + bt * Xt * 1.35,
            it.z + St * Xt * 1.35,
            1.05 - Math.min(N, 3) * 0.08
          )
        )
    }
    for (let N = 0; N < 2; N++)
      for (let it = 0; it < J; it++) {
        const bt = yt[N][it]
        const St = yt[N][it + 1]
        at.copy(bt).add(St).multiplyScalar(0.5)
        const Mt = St.x - bt.x
        const Xt = St.y - bt.y
        const Ot = St.z - bt.z
        const Vt = Math.hypot(Mt, Xt, Ot)
        G.set(0, Math.atan2(-Ot, Mt), Math.atan2(Xt, Math.hypot(Mt, Ot)), 'YZX')
        z.setFromEuler(G)
        ht.set(Vt * 1.04, 1, 1)
        st.setMatrixAt(N * J + it, Y.compose(at, z, ht))
      }
    st.instanceMatrix.needsUpdate = true
    pt.forEach((N, it) => {
      const bt = it % 2
      const St = Math.floor(it / 2)
      const Mt = C(ft + 6 + St * 1.6)
      const Xt = -Math.sin(Mt.ang)
      const Ot = Math.cos(Mt.ang)
      const Vt = bt ? 1 : -1
      const re = Mt.x + Xt * Vt * 1.95
      const Nt = Mt.z + Ot * Vt * 1.95
      N.p.copy(rt(re, Nt))
      N.rot = Math.atan2(Math.cos(Mt.ang), Math.sin(Mt.ang))
      N.bob = Math.abs(Math.sin(I * 6 + it)) * 0.1 * ct
      K.write(N)
    })
    B.forEach((N, it) => {
      const bt = C(ft - 3.3)
      const St = -Math.sin(bt.ang)
      const Mt = Math.cos(bt.ang)
      const Xt = it ? 1 : -1
      N.p.copy(rt(bt.x + St * Xt * 3.4, bt.z + Mt * Xt * 3.4))
      N.rot = Math.atan2(Math.cos(bt.ang), Math.sin(bt.ang))
      K.write(N)
    })
    const Et = C(ft - 7.2)
    const q = C(ft - 4.5)
    W.p.copy(rt(Et.x, Et.z))
    W.rot = Math.atan2(-(q.z - Et.z), q.x - Et.x)
    context.herd.rate(W, ct > 0.15 ? 3 : 0)
    context.herd.write(W)
  })
}
function villageTemple(
  parent,
  context,
  [n, i, group],
  heightAt,
  pointAt = false
) {
  const { g: a, gh: c, wp: l } = placeGroup(parent, n, i)
  const u = []
  const d = seededRandom(Math.round(n * 7 + i))
  let f = null
  let g = 1e9
  const v = [
    ...Object.values(world.roads),
    ...world.lanes,
    ...world.hamlets.map((J) => J.street),
  ]
  for (const J of v)
    for (const st of J) {
      const pt = Math.hypot(st[0] - n, st[1] - i)
      if (pt < g && pt > group * 0.5) {
        g = pt
        f = st
      }
    }
  const y = f ? Math.atan2(f[1] - i, f[0] - n) : 0
  const m = (J, st) => [
    J * Math.cos(y) - st * Math.sin(y),
    J * Math.sin(y) + st * Math.cos(y),
  ]
  const p = (J, st, pt, B = 0) => {
    const [W, Y] = m(J, pt)
    return transform(W, st, Y, 0, -y + B, 0)
  }
  const E = (J, st) => c(...m(J, st))
  const x = group >= 24
  const M = x ? 12 : 10
  const R = x ? 9 : 7.5
  const P = platform(u, c, 0, 0, M * 2 + 3, R * 2 + 3, limestone, 0.3, y)
  const S = x ? 7 : 6
  const F = (J, st, pt) => !heightAt || pt % 3 !== 1
  ;[
    [
      [M, -R],
      [M, -S / 2 - 0.1],
    ],
    [
      [M, S / 2 + 0.1],
      [M, R],
    ],
    [
      [M, R],
      [-M, R],
    ],
    [
      [-M, R],
      [-M, -R],
    ],
    [
      [-M, -R],
      [M, -R],
    ],
  ].forEach(([J, st], pt) => {
    if (!F(J, st, pt)) {
      const B = [(J[0] + st[0]) / 2, (J[1] + st[1]) / 2]
      const W = m(...J)
      const Y = m(...B)
      wall(u, W, Y, 3.6, 1, P)
      wall(u, Y, m(...st), 1.2, 1, P)
      for (let z = 0; z < 4; z++) {
        const [G, ht] = m(B[0] + (d() - 0.5) * 6, B[1] + (d() - 0.5) * 6)
        u.push([
          box(1.1, 0.6, 0.7),
          graniteDark,
          transform(G, P + 0.2, ht, d() * 0.3, d() * tau, 0),
        ])
      }
      return
    }
    wall(u, m(...J), m(...st), heightAt ? 2.8 : 3.8, 1, P)
  })
  const b =
    addTempleTower(u, p(M, P, 0, Math.PI / 2), {
      w: S,
      d: 4.6,
      bh: 4.6,
      tiers: heightAt ? 3 : x ? 4 : 3,
      th: 2.1,
      finished: heightAt ? 1 : 9,
    }).top + P
  column(u, ...m(M + 3, 0), y, P, E(M + 4.5, 0), 3.5)
  const k =
    addShrine(u, p(-4, P, 0), {
      s: x ? 5.6 : 4.8,
      bh: 4.2,
      tiers: heightAt ? 2 : x ? 5 : 4,
      th: 1.9,
    }).top + P
  if (!heightAt)
    addPavilion(u, p(3.2, P, 0, Math.PI / 2), {
      w: 4.2,
      d: 4.4,
      h: 2.6,
      cols: 3,
      rows: 3,
      full: true,
    })
  else {
    for (const [J, st] of [
      [1.6, -1.6],
      [1.6, 1.6],
      [4.6, -1.6],
    ]) {
      const [pt, B] = m(J, st)
      u.push([box(0.45, 2.6, 0.45), granite, transform(pt, P + 1.3, B)])
    }
    for (let J = 0; J < 4; J++) {
      const [st, pt] = m(2 + d() * 4, (d() - 0.5) * 6)
      u.push([
        box(2.6, 0.45, 0.45),
        graniteDark,
        transform(st, P + 0.25, pt, 0, d() * tau, 0),
      ])
    }
  }
  const _ = d() < 0.5 ? -1 : 1
  const D = x ? 5 : 4
  const [C, L] = m(-1, _ * (R + D + 2.5))
  if (Math.hypot(C, L) + D < group) {
    const J = Math.max(
      c(C - D, L - D),
      c(C + D, L + D),
      c(C + D, L - D),
      c(C - D, L + D)
    )
    addWall(u, transform(C, J, L, 0, -y, 0), D, 4, 1.2, granite, graniteDark)
  }
  if (!heightAt) {
    const [J, st] = m(M + 4.5, -_ * (R + 2.5))
    const pt = c(J, st)
    for (const [B, W] of [
      [-2.6, -2.2],
      [2.6, -2.2],
      [-2.6, 2.2],
      [2.6, 2.2],
    ]) {
      const [Y, z] = m(B, W)
      u.push([
        box(0.3, 8.2, 0.3),
        colors.woodDark,
        transform(J + Y, pt + 4.1, st + z),
      ])
    }
    u.push([
      hipRoof(6.6, 5.6, 2.2),
      colors.roofDark,
      p(...[M + 4.5, pt + 8.2, -_ * (R + 2.5)]),
    ])
    localPoint(
      u,
      templeParts(),
      p(M + 4.5, pt, -_ * (R + 2.5), 0).multiply(
        transform(0, 0, 0, 0, 0, 0, 0.55)
      )
    )
  }
  a.add(buildModel(u, { hatch: 1.05 }))
  const [V, K] = m(M, 0)
  const [et, nt] = m(-4, 0)
  if (!heightAt) context.flags.add(l(V, b + 1, K), d() * tau, 1.1)
  context.flags.add(
    l(et, k + 0.8, nt),
    d() * tau,
    heightAt ? 0.8 : 1.2,
    heightAt ? colors.paper : colors.red
  )
  for (let J = 0; J < (heightAt ? 2 : 5); J++) {
    const [st, pt] = m(M + 4 + d() * 3, (d() - 0.5) * 8)
    context.people.add({
      p: l(st, c(st, pt), pt),
      rot: d() * tau,
      tunic: [colors.paper, '#e9e0cb', colors.red, '#7a6a57'][J % 4],
      scale: 0.95,
    })
  }
  if (pointAt) {
    const [J, st] = m(M + 6.5, _ * 4.5)
    const [pt, B] = m(0, -_)
    context.herd.add({
      p: l(J, c(J, st), st),
      rot: Math.atan2(-B, pt),
      kind: 'plain',
      rate: 0,
      phase: n * 0.01,
    })
    const [W, Y] = m(M + 8.5, _ * 2.2)
    context.people.add({
      p: l(W, c(W, Y), Y),
      rot: d() * tau,
      tunic: '#7a6a57',
    })
  }
  if (heightAt) {
    const J = new Mesh(
      palmModel(1),
      inkMaterial(null, { vertexColors: true, hatch: 1.15, rim: 1, ao: 1 })
    )
    J.position.copy(l(V, b - 0.4, K))
    J.scale.setScalar(1.25)
    J.rotation.y = d() * tau
    J.castShadow = true
    J.receiveShadow = true
    parent.add(J)
    const st = []
    for (let pt = 0; pt < 7; pt++) {
      const B = (pt / 7) * tau + d() * 0.4
      const W = 2.2 + d() * 0.8
      const [Y, z] = [V + Math.cos(B) * W, K + Math.sin(B) * W]
      st.push([
        cylinder(0.08, 0.13, b - P + 0.3, 5),
        '#8d7759',
        transform(
          Y,
          P + (b - P) / 2 - 0.2,
          z,
          Math.sin(B) * 0.08,
          0,
          Math.cos(B) * 0.08
        ),
      ])
    }
    a.add(buildModel(st, { hatch: 1 }))
    for (let pt = 0; pt < 3; pt++) {
      const [B, W] = m(-1 + d() * 8, (d() - 0.5) * 8)
      context.people.add({
        p: l(B, P, W),
        rot: d() * tau,
        tunic: ['#7a6a57', colors.red, colors.paper][pt],
        scale: 0.62,
      })
    }
  }
}
function rotatePoint(t, e, n) {
  const i = Math.cos(n)
  const s = Math.sin(n)
  const o = (r, a) => [r * i - a * s, r * s + a * i]
  return {
    L: o,
    T: (r, a, c, l = 0) => {
      const [u, d] = o(r, c)
      return transform(u, a, d, 0, -n + l, 0)
    },
    ghL: (r, a) => t(...o(r, a)),
    W: (r, a, c) => {
      const [l, u] = o(r, c)
      return e(l, a, u)
    },
    yaw: (r, a) => {
      const [c, l] = o(r, a)
      return Math.atan2(-l, c)
    },
  }
}
function addStepsAt(t, e, n, i, s, o, r, a, c = '#e2d8bf') {
  const l = Math.ceil((r - s) / 2)
  const u = Math.ceil((a - o) / 2)
  const d = new PlaneGeometry(1, 1, l, u)
  d.rotateX(-Math.PI / 2)
  const f = d.attributes.position
  for (let g = 0; g < f.count; g++) {
    const [v, y] = n(
      s + (f.getX(g) + 0.5) * (r - s),
      o + (f.getZ(g) + 0.5) * (a - o)
    )
    f.setXYZ(g, v, e(v, y) + 0.26, y)
  }
  d.computeVertexNormals()
  t.push([d, c, new Matrix4()])
}
function addStoneRow(t, e, n, i, s, o, r = colors.stone, a = graniteDark) {
  for (let c = 0; c < o; c++) {
    const l = s * (1 - c * 0.2)
    t(box(l, 0.5, l), c % 2 ? a : r, transform(e, n + 0.25 + c * 0.5, i))
  }
  return n + o * 0.5
}
function elephantStables(parent, context) {
  const [n, i] = sites.gajashalaW
  const [group, heightAt] = sites.gajashalaE
  const pointAt = (n + group) / 2
  const a = (i + heightAt) / 2
  const c = Math.atan2(heightAt - i, group - n)
  const { g: l, gh: u, wp: d } = placeGroup(parent, pointAt, a)
  const { L: f, T: g, ghL: v, W: y, yaw: m } = rotatePoint(u, d, c)
  const p = []
  const E = seededRandom(31)
  const x = (B, W, Y) => p.push([B, W, Y])
  addStepsAt(p, u, f, c, -35, -11, 35, 24)
  const M = [
    [-36, -12],
    [36, -12],
    [36, 24],
    [3.4, 24],
    [-3.4, 24],
    [-36, 24],
  ]
  for (const [B, W] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [4, 5],
    [5, 0],
  ])
    placeModel(
      p,
      u,
      f(...M[B]),
      f(...M[W]),
      3,
      1.1,
      { color: granite, merlons: false },
      4
    )
  const R =
    addTempleTower(p, g(0, v(0, 24), 24), {
      w: 6.2,
      d: 3.6,
      bh: 4.6,
      tiers: 2,
      th: 1.8,
    }).top + v(0, 24)
  const P = 11
  const S = 5.4
  const F = 7
  const T = 7.2
  const b = -6
  const k = b + F / 2
  const [_, D] = f(0, b + 1)
  const C = platform(p, u, _, D, P * S + 4, F + 5, graniteDark, 0.5, c)
  x(box(P * S, T, F), colors.stone, g(0, C + T / 2, b))
  x(box(P * S + 0.6, 0.5, F + 0.6), graniteDark, g(0, C + T + 0.1, b))
  x(box(P * S + 0.3, 0.35, F + 0.3), graniteDark, g(0, C + 0.2, b))
  const L = []
  for (let B = 0; B < P; B++) {
    const W = (B - (P - 1) / 2) * S
    L.push(W)
    if (B > 0)
      x(box(0.5, T - 0.4, 0.3), graniteDark, g(W - S / 2, C + T / 2, k + 0.1))
    if (B === 5) continue
    x(box(3, 4.3, 0.14), colors.ink, g(W, C + 2.15, k + 0.02))
    x(
      box(2.12, 2.12, 0.14),
      colors.ink,
      g(W, C + 4.2, k + 0.02).multiply(transform(0, 0, 0, 0, 0, Math.PI / 4))
    )
    const Y = C + T + 0.35
    x(cylinder(2.05, 2.2, 1.1, 12), colors.stone, g(W, Y + 0.55, b))
    const z = Math.abs(B - 5) % 3
    if (z === 1) {
      x(dome(2.05, 2.5, 14), colors.stone, g(W, Y + 1.1, b))
      addFinial(p, 0, 0, 0, 0.7, graniteDark, g(W, Y + 3.55, b))
    } else if (z === 2) {
      x(dome(2.05, 2.2, 8), granite, g(W, Y + 1.1, b, Math.PI / 8))
      x(cylinder(0.3, 0.45, 0.6, 8), graniteDark, g(W, Y + 3.4, b))
    } else {
      for (let G = 0; G < 3; G++)
        x(
          cylinder(1.9 - G * 0.5, 2.05 - G * 0.5, 0.75, 8),
          G % 2 ? graniteDark : colors.stone,
          g(W, Y + 1.45 + G * 0.75, b, Math.PI / 8)
        )
      x(dome(0.65, 0.8, 8), colors.stone, g(W, Y + 3.35, b))
    }
  }
  x(box(S + 1.2, T + 4.2, F + 1), colors.stone, g(0, C + (T + 4.2) / 2, b))
  x(box(3.4, 5, 0.14), colors.ink, g(0, C + 2.5, k + 0.52))
  x(
    box(2.4, 2.4, 0.14),
    colors.ink,
    g(0, C + 4.9, k + 0.52).multiply(transform(0, 0, 0, 0, 0, Math.PI / 4))
  )
  for (let B = -1; B <= 1; B++)
    x(box(1, 1.6, 0.14), colors.ink, g(B * 1.8, C + T + 2.2, k + 0.52))
  x(box(S + 1.8, 0.5, F + 1.6), graniteDark, g(0, C + T + 4.3, b))
  addSpire(p, g(0, C + T + 4.55, b), {
    r: 2.2,
    h: 2.6,
    n: 8,
    color: colors.stone,
    crown: granite,
  })
  const V = Math.max(v(-6, 15), v(6, 15))
  x(box(12, 1.3, 2.2), graniteDark, g(0, V + 0.35, 15))
  x(box(11.2, 0.2, 1.5), '#3b3a36', g(0, V + 0.95, 15))
  {
    const Y = Math.max(v(-31, 8), v(-21, 18), v(-21, 8), v(-31, 18)) + 0.3
    const z = g(-26, Y, 13)
    const G = (rt, O, I) => p.push([rt, O, z.clone().multiply(I)])
    G(box(11, 2.4, 11), graniteDark, transform(0, -0.7, 0))
    const ht = 3.8
    const at = 3
    G(box(9.4, ht, 9.4), colors.stone, transform(0, 0.5 + ht / 2, 0))
    G(box(10.4, 0.4, 10.4), graniteDark, transform(0, 0.5 + ht + 0.15, 0))
    G(
      box(8.2, at, 8.2),
      colors.stone,
      transform(0, 0.5 + ht + 0.35 + at / 2, 0)
    )
    G(
      box(9.2, 0.4, 9.2),
      graniteDark,
      transform(0, 0.5 + ht + 0.35 + at + 0.15, 0)
    )
    for (let rt = 0; rt < 4; rt++) {
      const O = transform(0, 0, 0, 0, (rt * Math.PI) / 2, 0)
      for (let I = -1; I <= 1; I++) {
        G(
          box(1.9, 2.5, 0.12),
          colors.ink,
          O.clone().multiply(transform(I * 2.9, 1.75, 4.72))
        )
        G(
          box(1.34, 1.34, 0.12),
          colors.ink,
          O.clone().multiply(transform(I * 2.9, 3, 4.72, 0, 0, Math.PI / 4))
        )
        G(
          box(1.4, 1.7, 0.12),
          colors.ink,
          O.clone().multiply(transform(I * 2.5, 0.5 + ht + 0.35 + 1, 4.12))
        )
        G(
          box(0.99, 0.99, 0.12),
          colors.ink,
          O.clone().multiply(
            transform(I * 2.5, 0.5 + ht + 0.35 + 1.85, 4.12, 0, 0, Math.PI / 4)
          )
        )
      }
    }
    const ft = 0.5 + ht + 0.35 + at + 0.35
    for (const [rt, O, I, ct] of [
      [0, 0, 3.4, 5],
      [-3, -3, 2, 4],
      [3, -3, 2, 4],
      [-3, 3, 2, 4],
      [3, 3, 2, 4],
      [0, -3.1, 1.7, 3],
      [0, 3.1, 1.7, 3],
      [-3.1, 0, 1.7, 3],
      [3.1, 0, 1.7, 3],
    ]) {
      const Q = addStoneRow(G, rt, ft, O, I, ct)
      addFinial(p, rt, Q, O, I * 0.28, graniteDark, z)
    }
  }
  {
    const Y = Math.max(v(22, 9.5), v(30, 15.5), v(26, 12.5)) + 0.2
    const z = g(26, Y, 12.5, Math.PI)
    const G = (at, ft, rt) => p.push([at, ft, z.clone().multiply(rt)])
    G(box(6.4, 1.4, 5), graniteDark, transform(0, -0.4, 0))
    G(box(5.2, 1.5, 3.8), granite, transform(0, 1.05, 0))
    for (const at of [-1, 1])
      for (let ft = 0; ft < 4; ft++)
        G(
          box(0.8, 0.7, 0.1),
          colors.ink,
          transform(-1.8 + ft * 1.2, 1.05, at * 1.92)
        )
    G(box(5.6, 0.35, 4.2), graniteDark, transform(0, 1.95, 0))
    for (const at of [-1.5, 1.5])
      for (const ft of [-1, 1]) {
        G(
          cylinder(1.1, 1.1, 0.4, 18),
          granite,
          transform(at, 1, ft * 2.15, Math.PI / 2, 0, 0)
        )
        G(
          cylinder(0.72, 0.72, 0.44, 18),
          graniteDark,
          transform(at, 1, ft * 2.15, Math.PI / 2, 0, 0)
        )
        G(
          cylinder(0.22, 0.22, 0.5, 8),
          colors.ink,
          transform(at, 1, ft * 2.15, Math.PI / 2, 0, 0)
        )
      }
    G(box(3.6, 2.8, 3.2), granite, transform(0, 3.5, 0))
    G(box(1, 1.8, 0.12), colors.ink, transform(1.82, 3.1, 0, 0, Math.PI / 2, 0))
    G(box(4, 0.35, 3.6), graniteDark, transform(0, 5.05, 0))
    const ht = addStoneRow(G, 0, 5.2, 0, 3.4, 4, granite, graniteDark)
    G(dome(0.9, 0.9, 10), granite, transform(0, ht, 0))
    addFinial(p, 0, ht + 0.85, 0, 0.6, graniteDark, z)
    for (const at of [-1, 1])
      addTempleParts(
        p,
        z.clone().multiply(transform(4.6, -0.3, at * 1.1)),
        0.42
      )
    for (let at = 0; at < 4; at++)
      G(
        box(0.5, 0.3 + at * 0.4, 1.6),
        graniteDark,
        transform(-3.4 - (3 - at) * 0.5, -0.45 + (0.3 + at * 0.4) / 2, 0)
      )
  }
  const K = [1, 3, 7, 9]
  const et = [0, 2, 8, 10]
  for (const B of K) {
    const W = L[B]
    x(
      cylinder(0.18, 0.22, 1.6, 6),
      colors.woodDark,
      g(W + 1.6, v(W + 1.6, 0.6) + 0.6, 0.6)
    )
    x(cone(1.3, 1.1, 7), colors.thatch, g(W - 0.4, v(W, 7.6) + 0.75, 7.6))
  }
  l.add(buildModel(p, { hatch: 1.05 }))
  const { herd: nt, people: J } = context
  for (const B of et)
    nt.add({
      p: y(L[B], C, k - 1.6),
      rot: m(0, 1),
      kind: 'plain',
      rate: 0,
      phase: B * 1.3,
    })
  for (const B of K) {
    nt.add({
      p: y(L[B], v(L[B], 3.8), 3.8),
      rot: m(0.25 * (B % 2 ? 1 : -1), 1),
      kind: 'plain',
      rate: 0,
      phase: B * 2.1,
    })
    J.add({
      p: y(L[B] + 2.4, v(L[B] + 2.4, 5), 5),
      rot: E() * tau,
      tunic: [colors.paper, '#7a6a57'][B % 2],
    })
  }
  nt.add({
    p: y(0, v(0, 4.6), 4.6),
    rot: m(0, 1),
    kind: 'royal',
    rate: 0,
    phase: 0.7,
  })
  for (const [B, W, Y] of [
    [2.6, 3.4, colors.red],
    [-2.4, 5.4, colors.paper],
    [1.6, 7.6, '#e9e0cb'],
  ])
    J.add({ p: y(B, v(B, W), W), rot: E() * tau, tunic: Y })
  for (const B of [-1, 1])
    J.add({
      p: y(B * 2.2, v(B * 2.2, 26.5), 26.5),
      rot: m(0, 1),
      tunic: colors.paper,
      spear: true,
    })
  const st = [0, 1].map((B) => ({
    it: nt.add({ p: y(0, 0, 0), kind: 'haul', rate: 3.4, phase: B * 3 }),
    ph: B * Math.PI,
  }))
  for (const B of [
    [0, 2],
    [2, 0],
  ])
    context.flags.add(y(B[0] * 0, C + T + 4.55 + 5.5, b), B[1], 1.4)
  context.flags.add(y(0, R + 0.8, 24), 0.3, 1)
  let pt = 0
  context.anim.push((B) => {
    pt += Math.min(B, 0.1) * 0.055
    for (const Y of st) {
      const z = pt + Y.ph
      const G = z + 0.02
      const ht = Math.cos(z) * 13
      const at = 15 + Math.sin(z) * 4.6
      const ft = Math.cos(G) * 13
      const rt = 15 + Math.sin(G) * 4.6
      Y.it.p.copy(y(ht, v(ht, at), at))
      Y.it.rot = m(ft - ht, rt - at)
      nt.write(Y.it)
    }
  })
}
function largeStatue(t, e) {
  return [
    [sphere(1, 8, 6), t, transform(0, 1.25, 0, 0, 0, 0, 0.95, 0.42, 0.36)],
    [cylinder(0.12, 0.16, 0.8, 6), t, transform(0.85, 1.65, 0, 0, 0, -0.7)],
    [sphere(0.22, 6, 5), t, transform(1.15, 1.98, 0, 0, 0, 0, 1.5, 0.9, 0.9)],
    ...[-1, 1].flatMap((n) => [
      [cone(0.05, 0.6, 4), e, transform(1.05, 2.4, n * 0.12, n * 0.3, 0, 0.3)],
      [cylinder(0.05, 0.06, 1.1, 4), t, transform(0.55, 0.55, n * 0.18)],
      [cylinder(0.05, 0.06, 1.1, 4), t, transform(-0.6, 0.55, n * 0.18)],
    ]),
  ]
}
function smallStatue(t, e) {
  return [
    [cylinder(0.32, 0.4, 1.3, 8), t, transform(0, 1, 0)],
    [sphere(0.33, 8, 6), t, transform(0, 1.85, 0)],
    [cone(0.12, 0.3, 4), t, transform(0.05, 2.2, 0.18)],
    [cone(0.12, 0.3, 4), t, transform(0.05, 2.2, -0.18)],
    [cylinder(0.07, 0.07, 0.8, 5), t, transform(0.1, 2.15, 0.2, 0.15, 0, 0)],
    [cylinder(0.07, 0.07, 0.8, 5), t, transform(0.1, 2.15, -0.2, -0.15, 0, 0)],
    [cylinder(0.1, 0.12, 0.6, 5), t, transform(0, 0.3, 0.16)],
    [cylinder(0.1, 0.12, 0.6, 5), t, transform(0, 0.3, -0.16)],
    [
      new TorusGeometry(0.5, 0.06, 4, 10, Math.PI),
      e,
      transform(-0.4, 0.55, 0, 0, 0, Math.PI / 2),
    ],
  ]
}
function appendParts(t, e, n, i = 0.5) {
  for (const [s, o, r] of e)
    t.push([
      s,
      o,
      n
        .clone()
        .multiply(transform(0, 0, 0, 0, 0, 0, 1, 1, i))
        .multiply(r),
    ])
}
function rockTemples(parent, context) {
  const [n, i] = sites.rathas
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, n, i)
  const a = []
  const c = seededRandom(55)
  const f = (E, x, M) => a.push([E, x, M])
  addStepsAt(a, heightAt, (E, x) => [E, x], 0, -17, -21, 12, 22, '#e8dfc6')
  const v = (E, x, M, R) => platform(a, heightAt, E, x, M, R, '#bdb196', 0.6)
  {
    const E = v(-4, -16, 6, 6)
    f(box(3.4, 3.4, 3.4), '#d3c8ad', transform(-4, E + 1.7, -16))
    f(box(0.12, 2.1, 1.1), colors.ink, transform(-5.72, E + 1.2, -16))
    f(
      new SphereGeometry(2.8, 4, 5, Math.PI / 4, tau, 0, Math.PI / 2).scale(
        1,
        1.25,
        1
      ),
      '#d3c8ad',
      transform(-4, E + 3.4, -16)
    )
    f(
      cone(0.35, 0.8, 4),
      '#bdb196',
      transform(-4, E + 3.4 + 3.4, -16, 0, Math.PI / 4, 0)
    )
    localPoint(
      a,
      stoneModel('#d3c8ad', '#bdb196'),
      transform(-9.2, E - 0.3, -16, 0, Math.PI, 0, 0.72)
    )
  }
  {
    const E = v(-4, -9.2, 6.4, 6.4)
    addShrine(a, transform(-4, E, -9.2), {
      s: 3.4,
      bh: 3.2,
      tiers: 2,
      th: 1.5,
      color: '#d3c8ad',
      color2: '#bdb196',
      crown: '#bdb196',
    })
  }
  {
    const E = v(-4, 0.5, 7, 11)
    f(box(4.4, 3.6, 8.6), '#d3c8ad', transform(-4, E + 1.8, 0.5))
    f(box(0.14, 2.6, 7.2), colors.ink, transform(-6.15, E + 1.5, 0.5))
    for (let M = 0; M < 5; M++)
      f(
        box(0.45, 2.8, 0.45),
        '#d3c8ad',
        transform(-6.3, E + 1.4, -2.7 + M * 1.6)
      )
    f(box(5.2, 0.45, 9.4), '#bdb196', transform(-4, E + 3.8, 0.5))
    f(box(3.8, 1.5, 8), '#d3c8ad', transform(-4, E + 4.75, 0.5))
    const x = new CylinderGeometry(
      2.1,
      2.1,
      8.4,
      14,
      1,
      false,
      Math.PI / 2,
      Math.PI
    )
    x.rotateX(Math.PI / 2)
    f(x, '#d3c8ad', transform(-4, E + 5.5, 0.5, 0, 0, 0, 1, 1.15, 1))
    for (let M = 0; M < 5; M++)
      addFinial(a, -4, E + 7.85, -2.6 + M * 1.55, 0.7, '#bdb196')
  }
  {
    const E = v(-4, 12, 8, 8)
    addShrine(a, transform(-4, E, 12), {
      s: 5.6,
      bh: 4.6,
      tiers: 3,
      th: 2.1,
      color: '#d3c8ad',
      color2: '#bdb196',
      crown: '#bdb196',
    })
  }
  {
    const E = v(-11.5, -3.4, 6, 8.4)
    f(box(3.4, 3.2, 3.6), '#d3c8ad', transform(-11.5, E + 1.6, -4.2))
    f(
      new CylinderGeometry(1.7, 1.7, 3.2, 12, 1, false, -Math.PI / 2, Math.PI),
      '#d3c8ad',
      transform(-11.5, E + 1.6, -2.4)
    )
    f(box(1, 2, 0.12), colors.ink, transform(-11.5, E + 1.1, -6.02))
    const M = new CylinderGeometry(
      1.9,
      1.9,
      3.6,
      12,
      1,
      false,
      Math.PI / 2,
      Math.PI
    )
    M.rotateX(Math.PI / 2)
    f(M, '#d3c8ad', transform(-11.5, E + 3.2, -4.2, 0, 0, 0, 1, 1.2, 1))
    f(
      new SphereGeometry(1.9, 12, 6, 0, Math.PI, 0, Math.PI / 2),
      '#d3c8ad',
      transform(-11.5, E + 3.2, -2.4, 0, 0, 0, 1, 1.2, 1)
    )
    f(box(4, 0.3, 4.2), '#bdb196', transform(-11.5, E + 3.25, -4.2))
    for (let R = 0; R < 3; R++)
      addFinial(a, -11.5, E + 5.45, -5.4 + R * 1.2, 0.55, '#bdb196')
    addTempleParts(
      a,
      transform(-11.6, E - 0.1, 3.4, 0, -Math.PI / 2, 0),
      0.95,
      '#d3c8ad',
      '#bdb196'
    )
  }
  const y = 13
  const m = Math.min(heightAt(y, -12), heightAt(y, 0), heightAt(y, 12)) - 0.6
  for (let E = 0; E < 7; E++) {
    const x = -13 + E * 4.3
    f(
      sphere(1, 10, 8),
      E % 2 ? '#d3c8ad' : '#bdb196',
      transform(y + 4.4, m + 4.6, x, 0, c() * 0.4, 0, 2.6, 6.8 + c() * 1.2, 3.1)
    )
  }
  f(box(3, 12, 30), '#bdb196', transform(y + 1.3, m + 4.6, 0))
  f(box(0.6, 10.5, 1.4), colors.ink, transform(y - 0.05, m + 5.2, -0.6))
  f(box(1.4, 0.2, 3), '#3b3a36', transform(y - 0.9, m + 0.75, -0.6))
  const p = y - 0.15
  appendParts(
    a,
    elephant({ kind: 'plain', color: '#d3c8ad', dark: '#bdb196' }),
    transform(p, m + 0.9, 7.2, 0, Math.PI / 2, 0, 1.15)
  )
  appendParts(
    a,
    elephant({ kind: 'plain', color: '#d3c8ad', dark: '#bdb196' }),
    transform(p + 0.25, m + 0.9, 3, 0, Math.PI / 2, 0, 0.5)
  )
  appendParts(
    a,
    elephant({ kind: 'plain', color: '#d3c8ad', dark: '#bdb196' }),
    transform(p + 0.25, m + 0.9, 9.4, 0, Math.PI / 2, 0, 0.42)
  )
  appendParts(
    a,
    elephant({ kind: 'plain', color: '#d3c8ad', dark: '#bdb196' }),
    transform(p + 0.1, m + 5.6, 11.2, 0, Math.PI / 2, 0, 0.62)
  )
  for (let E = 0; E < 3; E++)
    appendParts(
      a,
      largeStatue('#d3c8ad', '#bdb196'),
      transform(
        p + 0.15,
        m + 5.2 + (E % 2) * 0.4,
        -3.6 - E * 2.6,
        0,
        -Math.PI / 2,
        0,
        0.95
      )
    )
  appendParts(
    a,
    towerModel().map(([E, , M]) => [E, '#d3c8ad', M]),
    transform(p + 0.15, m + 1, -6, 0, -Math.PI / 2, 0, 1.4)
  )
  appendParts(
    a,
    towerModel().map(([E, , M]) => [E, '#bdb196', M]),
    transform(p + 0.15, m + 1, -7.4, 0, Math.PI / 2, 0, 1.2)
  )
  appendParts(
    a,
    smallStatue('#d3c8ad', '#bdb196'),
    transform(p + 0.15, m + 0.9, -3.2, 0, -Math.PI / 2, 0, 1.25),
    0.6
  )
  for (const E of [-12.5, -9])
    for (const x of [-0.6, -2.6])
      f(cylinder(0.08, 0.08, 9, 5), colors.wood, transform(p + x, m + 4.5, E))
  for (const E of [3.6, 7.2]) {
    f(box(2.4, 0.14, 4.2), colors.woodDark, transform(p - 1.6, m + E, -10.75))
    f(box(0.06, 0.06, 4), colors.wood, transform(p - 2.6, m + E + 1, -10.75))
  }
  for (let E = 0; E < 5; E++)
    f(
      box(1 + c(), 0.7, 0.8 + c() * 0.6),
      '#bdb196',
      transform(
        p - 3 - c() * 4,
        heightAt(p - 4, -12) + 0.2,
        -14 + c() * 6,
        0,
        c() * tau,
        0
      )
    )
  group.add(buildModel(a, { hatch: 1.1 }))
  for (const [E, x] of [
    [3.6, -11.6],
    [7.2, -10],
  ])
    context.people.add({
      p: pointAt(p - 1.3, m + E + 0.07, x),
      rot: -Math.PI / 2,
      tunic: '#7a6a57',
      scale: 0.95,
    })
  context.puffs.emitter(pointAt(p - 0.6, m + 5.5, -10.5), {
    kind: 0,
    size: 0.8,
    rate: 1.6,
    life: 2.2,
    rise: 0.4,
    spread: 0.6,
    drift: vector(-0.5, 0, 0),
  })
  for (let E = 0; E < 6; E++)
    context.people.add({
      p: pointAt(-9 + c() * 6, heightAt(-9, 6) + 0.1, 5 + c() * 12),
      rot: c() * tau,
      tunic: [colors.paper, '#e9e0cb', colors.red][E % 3],
      scale: 0.95,
    })
}
function shoreTemple(parent, context) {
  const [, n] = sites.shoreTemple
  let i = 590
  for (let d = 700; d > 520; d -= 0.5)
    if (shoreDistance(d, n) < 0.5) {
      i = d
      break
    }
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, i + 6.5, n)
  const a = []
  const c = seededRandom(19)
  const l = (d, f, g) => a.push([d, f, g])
  const u = platform(a, heightAt, 0, 0, 19, 13, graniteDark, 0.6)
  for (let d = 0; d < 9; d++)
    l(
      sphere(1, 7, 5),
      d % 2 ? granite : graniteDark,
      transform(
        -10 - c() * 2,
        u - 1.4 - c(),
        -6 + d * 1.5,
        c(),
        c(),
        0,
        1.6 + c(),
        1.4 + c() * 0.8,
        1.4
      )
    )
  wall(a, [-8.6, -5.6], [8.6, -5.6], 1.6, 0.7, u)
  wall(a, [-8.6, 5.6], [8.6, 5.6], 1.6, 0.7, u)
  wall(a, [8.6, -5.6], [8.6, -1.6], 1.6, 0.7, u)
  wall(a, [8.6, 1.6], [8.6, 5.6], 1.6, 0.7, u)
  wall(a, [-8.6, -5.6], [-8.6, 5.6], 1.6, 0.7, u)
  addShrine(a, transform(-3.2, u, 0), {
    s: 4.4,
    bh: 3.8,
    tiers: 5,
    th: 2.3,
    color: granite,
    color2: graniteDark,
    crown: graniteDark,
  })
  addShrine(a, transform(4.2, u, 0), {
    s: 3.2,
    bh: 3.2,
    tiers: 3,
    th: 2,
    color: granite,
    color2: graniteDark,
    crown: graniteDark,
  })
  l(box(3, 2.8, 3.4), granite, transform(0.6, u + 1.4, 0))
  group.add(buildModel(a, { hatch: 1.1 }))
  for (let d = 0; d < 3; d++) {
    const f = d * 2.3
    context.puffs.emitter(pointAt(-11.5, u - 1.5, -4 + d * 4), {
      kind: 2,
      size: 3.2,
      rate: 26,
      life: 1.8,
      rise: 3.2,
      spread: 3.5,
      drift: vector(1.2, 0, 0),
      on: () => (((performance.now() / 1000 + f) % 7) / 7 < 0.12 ? 1 : 0),
    })
  }
  for (let d = 0; d < 4; d++)
    context.people.add({
      p: pointAt(7 + c() * 4, u, -3 + c() * 6),
      rot: c() * tau,
      tunic: [colors.paper, '#e9e0cb', '#7a6a57'][d % 3],
      scale: 0.95,
    })
}
function hillFort(parent, context) {
  const [n, i] = sites.fortTop
  const { g: group, gh: heightAt, wp: pointAt } = placeGroup(parent, n, i)
  const a = []
  const l = (z, G, ht) => a.push([z, G, ht])
  const u = (z, G) => [z - n, G - i]
  const f = Array.from({ length: 9 }, (z, G) => {
    const ht = (G / 9) * tau + 0.2
    return [Math.cos(ht) * 11.5, Math.sin(ht) * 9.5]
  })
  for (let z = 0; z < 9; z++) {
    const G = f[z]
    const ht = f[(z + 1) % 9]
    if (z === 0) {
      const at = [G[0] + (ht[0] - G[0]) * 0.35, G[1] + (ht[1] - G[1]) * 0.35]
      const ft = [G[0] + (ht[0] - G[0]) * 0.65, G[1] + (ht[1] - G[1]) * 0.65]
      placeModel(a, heightAt, G, at, 4.2, 1.3, { color: granite }, 2.6)
      placeModel(a, heightAt, ft, ht, 4.2, 1.3, { color: granite }, 2.6)
    } else placeModel(a, heightAt, G, ht, 4.2, 1.3, { color: granite }, 2.6)
    if (z % 3 === 1)
      addTower(a, G[0], G[1], 2, 5.2, {
        roof: false,
        base: heightAt(...G),
        color: granite,
      })
  }
  const v = (z, G, ht) => {
    let at = null
    for (const [ft, rt] of ht) {
      let O = -1e9
      let I = 1e9
      for (let ct = 0; ct <= 4; ct++)
        for (let Q = 0; Q <= 4; Q++) {
          const lt = heightAt(ft + (ct / 4 - 0.5) * z, rt + (Q / 4 - 0.5) * G)
          O = Math.max(O, lt)
          I = Math.min(I, lt)
        }
      if (!at || O - I < at.hi - at.lo) at = { x: ft, z: rt, hi: O, lo: I }
    }
    return at
  }
  const y = []
  for (let z = -9; z <= 7; z += 1)
    for (let G = -5; G <= 4; G += 1) y.push([z, G])
  let m = { x: 0, z: 0, h: -1e9 }
  for (const [z, G] of y) {
    const ht = heightAt(z, G)
    if (ht > m.h) m = { x: z, z: G, h: ht }
  }
  const p = v(
    7,
    3.6,
    y.filter(([z, G]) => Math.hypot(z - m.x, G - m.z) > 6)
  )
  l(
    box(7, p.hi - p.lo + 3.4, 3.6),
    colors.stone,
    transform(p.x, (p.hi + 2.8 + p.lo - 0.6) / 2, p.z)
  )
  {
    const z = new CylinderGeometry(
      1.8,
      1.8,
      7.2,
      14,
      1,
      false,
      Math.PI / 2,
      Math.PI
    )
    z.rotateZ(Math.PI / 2)
    l(z, colors.stone, transform(p.x, p.hi + 2.8, p.z))
  }
  for (let z = 0; z < 2; z++)
    l(
      box(0.8, 1.4, 0.12),
      colors.ink,
      transform(p.x - 1.6 + z * 3.2, p.hi + 1, p.z + 1.82)
    )
  const E = v(
    3.6,
    3.6,
    y.filter(
      ([z, G]) =>
        Math.hypot(z - m.x, G - m.z) > 5 && Math.hypot(z - p.x, G - p.z) > 6
    )
  )
  l(
    box(3.6, E.hi - E.lo + 1, 3.6),
    graniteDark,
    transform(E.x, (E.hi + 0.4 + E.lo - 0.6) / 2, E.z)
  )
  addSpire(a, transform(E.x, E.hi + 0.4, E.z), {
    r: 1.5,
    h: 2.2,
    n: 6,
    color: colors.stone,
    crown: colors.roofDark,
  })
  const x = m.h - 0.3
  addTower(a, m.x, m.z, 2.2, 7, {
    roof: 'stepped',
    base: x,
    color: granite,
    roofColor: colors.roofDark,
  })
  const [M, R] = [f[0], f[1]]
  const P = (M[0] + R[0]) / 2
  const S = (M[1] + R[1]) / 2
  const F = heightAt(P, S)
  l(
    box(4.2, 3, 2),
    '#2f2a24',
    transform(P + 4, F - 1.6, S, 0, -Math.atan2(S, P), 0)
  )
  l(
    box(6.2, 0.28, 1.6),
    colors.woodDark,
    transform(P + 3.4, F + 0.2, S, 0, -Math.atan2(S, P), 0)
  )
  for (const z of [-1, 1])
    l(
      box(6.2, 0.5, 0.08),
      colors.wood,
      transform(
        P + 3.4 - z * 0,
        F + 0.65,
        S + z * 0.78,
        0,
        -Math.atan2(S, P),
        0
      )
    )
  const T = [
    [1359, 260],
    [1348, 252],
    [1334, 248],
    [1320, 246],
    [1308, 245],
  ].map(([z, G]) => u(z, G))
  const b = [
    [1359, 280],
    [1347, 272],
    [1333, 265],
    [1318, 260],
    [1307, 256],
  ].map(([z, G]) => u(z, G))
  for (const z of [T, b])
    for (let G = 0; G < z.length - 1; G++) {
      placeModel(a, heightAt, z[G], z[G + 1], 4.6, 1.4, { color: granite }, 2.4)
      if (G > 0)
        addTower(a, z[G][0], z[G][1], 2.1, 5.6, {
          roof: G === 2,
          base: heightAt(...z[G]),
          color: granite,
          roofColor: colors.roofDark,
        })
    }
  const k = [
    [1359, 270],
    [1347, 262],
    [1334, 256.5],
    [1320, 253],
    [1308, 250.5],
  ].map(([z, G]) => u(z, G))
  const _ = []
  for (let z = 0; z < k.length - 1; z++) {
    const [G, ht] = [k[z], k[z + 1]]
    const at = Math.hypot(ht[0] - G[0], ht[1] - G[1])
    const ft = Math.ceil(at / 1.1)
    for (let rt = 0; rt < ft; rt++) {
      const O = rt / ft
      const I = G[0] + (ht[0] - G[0]) * O
      const ct = G[1] + (ht[1] - G[1]) * O
      _.push([I, ct])
      l(
        box(1.15, 0.7, 2.4),
        graniteDark,
        transform(
          I,
          heightAt(I, ct) - 0.15,
          ct,
          0,
          -Math.atan2(ht[1] - G[1], ht[0] - G[0]),
          0
        )
      )
    }
  }
  const [D, C] = u(...sites.fortFoot)
  const L = 13
  const V = 10
  const K = [
    [D - L, C - V],
    [D + L, C - V],
    [D + L, C + V],
    [D - L, C + V],
  ]
  placeModel(a, heightAt, K[0], K[1], 6.5, 1.6, { color: granite }, 3)
  placeModel(
    a,
    heightAt,
    K[1],
    [D + L, C - 2.6],
    6.5,
    1.6,
    { color: granite },
    3
  )
  placeModel(
    a,
    heightAt,
    [D + L, C + 2.6],
    K[2],
    6.5,
    1.6,
    { color: granite },
    3
  )
  placeModel(a, heightAt, K[2], K[3], 6.5, 1.6, { color: granite }, 3)
  placeModel(a, heightAt, K[3], K[0], 6.5, 1.6, { color: granite }, 3)
  for (const [z, G] of K)
    addTower(a, z, G, 2.5, 8.2, {
      roof: false,
      base: heightAt(z, G),
      color: granite,
    })
  for (const z of [-1, 1])
    addTower(a, D + L, C + z * 3.6, 2.2, 8.6, {
      roof: true,
      base: heightAt(D + L, C + z * 3.6),
      color: granite,
      roofColor: colors.roofDark,
    })
  l(box(1.4, 4.2, 4.4), colors.ink, transform(D + L, heightAt(D + L, C) + 2, C))
  l(
    box(0.6, 0.9, 6.6),
    graniteDark,
    transform(D + L + 0.4, heightAt(D + L, C) + 4.6, C)
  )
  {
    const z = D - 5.6
    const G = C - 2.5
    let at = platform(a, heightAt, z, G, 8, 8, graniteDark, 0.3)
    for (let ft = 0; ft < 8; ft++) {
      const rt = 5.6 - ft * 0.22
      l(
        box(rt, 2.2, rt),
        ft % 2 ? colors.stone : '#e9dfc6',
        transform(z, at + 1.1, G)
      )
      l(
        box(rt + 0.5, 0.25, rt + 0.5),
        graniteDark,
        transform(z, at + 2.2 - 0.05, G)
      )
      for (let I = 0; I < 4; I++)
        for (let ct = -1; ct <= 1; ct++) {
          const Q = transform(z, 0, G, 0, (I * Math.PI) / 2, 0)
          l(
            box(0.7, 1.2, 0.12),
            colors.ink,
            Q.clone().multiply(
              transform(ct * (rt / 3.2), at + 0.95, rt / 2 + 0.02)
            )
          )
          l(
            box(0.5, 0.5, 0.12),
            colors.ink,
            Q.clone().multiply(
              transform(
                ct * (rt / 3.2),
                at + 1.55,
                rt / 2 + 0.02,
                0,
                0,
                Math.PI / 4
              )
            )
          )
        }
      at += 2.2
    }
    l(hipRoof(4.6, 4.6, 4.2), colors.roofDark, transform(z, at + 0.1, G))
    addFinial(a, z, at + 4.2, G, 0.9, colors.roofDark)
    for (const [ft, rt] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      addSpire(a, transform(z + ft * 2.2, at + 0.1, G + rt * 2.2), {
        r: 0.6,
        h: 1,
        color: colors.stone,
        crown: colors.roofDark,
      })
    context.flags.add(pointAt(z, at + 6.2, G), 0.5, 1.4)
  }
  {
    const z = D + 5
    const G = C - 6
    const ht = platform(a, heightAt, z, G, 9, 4.6, graniteDark, 0.3)
    l(box(8.2, 2.6, 4), colors.stone, transform(z, ht + 1.3, G))
    const at = new CylinderGeometry(
      2,
      2,
      8.4,
      14,
      1,
      false,
      Math.PI / 2,
      Math.PI
    )
    at.rotateZ(Math.PI / 2)
    l(at, colors.stone, transform(z, ht + 2.6, G))
  }
  const et = D + 5
  const nt = C + 3
  const J = Math.max(
    heightAt(et - 6, nt - 6),
    heightAt(et + 6, nt + 6),
    heightAt(et + 6, nt - 6),
    heightAt(et - 6, nt + 6)
  )
  addWall(a, transform(et, J, nt), 6, 2, 1.4, granite, graniteDark)
  group.add(buildModel(a, { hatch: 1.05 }))
  context.flags.add(pointAt(m.x, x + 7 + 3.6, m.z), 0.2, 1.6)
  for (const z of [T, b])
    context.flags.add(
      pointAt(z[2][0], heightAt(...z[2]) + 5.6 + 4.2, z[2][1]),
      0.4,
      1
    )
  const st = J + 0.16799999999999998 + 0.1
  const pt = context.herd.add({
    p: pointAt(et - 1, st - 1.4, nt - 0.8),
    rot: 0.6,
    kind: 'plain',
    rate: 0,
    phase: 1.1,
  })
  context.herd.add({
    p: pointAt(et + 2, st - 0.9, nt + 2.2),
    rot: 2.6,
    kind: 'plain',
    rate: 0,
    phase: 4.2,
    scale: 0.5,
  })
  const B = vector(Math.cos(0.6), 0, -Math.sin(0.6))
  context.puffs.emitter(
    pt.p
      .clone()
      .addScaledVector(B, 2.1)
      .add(vector(0, 4.3, 0)),
    {
      kind: 2,
      size: 1.4,
      rate: 50,
      life: 1.3,
      rise: 4.5,
      spread: 0.4,
      drift: B.clone().multiplyScalar(-3.4),
      on: () => ((performance.now() / 1000) % 11 < 1.5 ? 1 : 0),
    }
  )
  for (const z of [-1, 1])
    context.people.add({
      p: pointAt(D + L + 2.2, heightAt(D + L + 2.2, C + z * 1.6), C + z * 1.6),
      rot: Math.PI / 2,
      tunic: colors.paper,
      spear: true,
    })
  context.people.add({
    p: pointAt(P + 6.6, heightAt(P + 6.6, S), S),
    rot: 0,
    tunic: colors.paper,
    spear: true,
  })
  const W = Array.from({ length: 7 }, (z, G) => ({
    it: context.people.add({
      p: vector(0, 0, 0),
      tunic: [colors.paper, '#7a6a57', colors.red, '#e9e0cb'][G % 4],
      scale: 0.95,
    }),
    u: G / 7,
    dir: G % 2 ? 1 : -1,
  }))
  const Y = _.length
  context.anim.push((z) => {
    for (const G of W) {
      G.u = (G.u + G.dir * Math.min(z, 0.1) * 0.006 + 1) % 1
      const ht = G.u * (Y - 1)
      const at = Math.floor(ht)
      const ft = ht - at
      const rt = _[at]
      const O = _[Math.min(Y - 1, at + 1)]
      const I = rt[0] + (O[0] - rt[0]) * ft
      const ct = rt[1] + (O[1] - rt[1]) * ft
      G.it.p.copy(pointAt(I, heightAt(I, ct) + 0.2, ct))
      G.it.rot = Math.atan2((O[0] - rt[0]) * G.dir, (O[1] - rt[1]) * G.dir)
      G.it.bob = Math.abs(Math.sin(performance.now() / 160 + G.u * 40)) * 0.08
      context.people.write(G.it)
    }
  })
}
function isClear(t, e, n) {
  if (nearSite(t, e, n)) return false
  for (const [i, s] of world.houses)
    if (Math.hypot(i - t, s - e) < n + 5) return false
  for (const i of [world.farms, world.chapels, world.windmills])
    for (const [s, o] of i) if (Math.hypot(s - t, o - e) < n + 12) return false
  for (const [i, s] of world.trees)
    if (Math.hypot(i - t, s - e) < n + 3) return false
  return true
}
function riverTemples(parent, context) {
  const n = []
  const i = seededRandom(12)
  const group = new Group()
  parent.add(group)
  const heightAt = (l, u, d) => n.push([l, u, d])
  const pointAt = (l, u, d = 0) =>
    vector(worldX(l), groundHeight(l, u) + d, worldZ(u))
  const a = (l, u, d, f, g) => [
    l + Math.cos(d) * f - Math.sin(d) * g,
    u + Math.sin(d) * f + Math.cos(d) * g,
  ]
  let c = 0
  for (const [, u] of Object.entries(world.roads)) {
    let d = 60 + i() * 40
    let f = i() < 0.5 ? -1 : 1
    for (let g = 1; g < u.length; g++) {
      const [v, y] = u[g - 1]
      const [m, p] = u[g]
      const E = Math.hypot(m - v, p - y)
      d += E
      if (d < 120) continue
      const x = Math.atan2(p - y, m - v)
      const M = -Math.sin(x) * f
      const R = Math.cos(x) * f
      const P = m + M * 10.5
      const S = p + R * 10.5
      if (
        world.bridges.some(
          ({ x, y, half }) => Math.hypot(x - P, y - S) < half + 10
        )
      )
        continue
      if (
        world.wards.some(
          ({ center: [x, y], radius }) => Math.hypot(x - P, y - S) < radius + 8
        )
      )
        continue
      if (!isClear(P, S, 7)) continue
      d = 0
      f = -f
      c++
      const F = Math.atan2(-R, -M)
      const T = Math.max(
        groundHeight(...a(P, S, F, -3, -4)),
        groundHeight(...a(P, S, F, 3, 4)),
        groundHeight(P, S)
      )
      const b = (C, L, V, K = 0) => {
        const [et, nt] = a(P, S, F, C, V)
        return transform(worldX(et), T + L, worldZ(nt), 0, -F + K, 0)
      }
      addPavilion(n, b(0, -0.3, 0, Math.PI / 2), {
        w: 7.2,
        d: 4.6,
        h: 2.5,
        cols: 4,
        rows: 2,
        full: true,
        parapet: false,
      })
      heightAt(hipRoof(9.2, 6.6, 2), colors.roof, b(0, 3.6, 0, Math.PI / 2))
      heightAt(box(9.3, 0.12, 6.7), colors.ink, b(0, 3.6, 0, Math.PI / 2))
      for (const [C, L] of [
        [-1.2, 6.2],
        [1.2, 6.2],
        [-1.2, 8.6],
        [1.2, 8.6],
      ])
        heightAt(box(0.14, 2.3, 0.14), colors.woodDark, b(L - 4.2, 1, C))
      heightAt(
        box(3.4, 0.1, 3.4),
        colors.thatch,
        b(3.2, 2.2, 0, 0).multiply(transform(0, 0, 0, 0, 0, 0.18))
      )
      for (let C = 0; C < 3; C++)
        heightAt(
          sphere(0.42, 8, 6),
          '#8a6f55',
          b(3.2, 0.4, -1 + C, 0).multiply(
            transform(0, 0, 0, 0, 0, 0, 1, 1.15, 1)
          )
        )
      const [k, _] = [m + M * 4.6, p + R * 4.6]
      const D = groundHeight(k, _)
      for (const C of [-1, 1])
        heightAt(
          box(0.45, 1.7, 0.45),
          colors.granite,
          transform(
            worldX(k) + Math.cos(x) * C * 0.9,
            D + 0.75,
            worldZ(_) + Math.sin(x) * C * 0.9
          )
        )
      heightAt(
        box(2.6, 0.35, 0.7),
        colors.granite2,
        transform(worldX(k), D + 1.65, worldZ(_), 0, -x, 0)
      )
      heightAt(
        box(1, 0.5, 0.6),
        colors.wood,
        transform(
          worldX(k) + Math.cos(x) * 0.4,
          D + 2.05,
          worldZ(_) + Math.sin(x) * 0.4,
          0,
          -x,
          0
        )
      )
      context.people.add({
        p: pointAt(...a(P, S, F, 0.5, -1.2), 0.6),
        rot: i() * tau,
        tunic: [colors.paper, '#7a6a57', '#e9e0cb'][c % 3],
        scale: 0.92,
      })
      context.people.add({
        p: pointAt(k + Math.cos(x) * 1.8, _ + Math.sin(x) * 1.8),
        rot: -x,
        tunic: '#7a6a57',
        scale: 0.92,
      })
    }
  }
  for (const [l, u, d] of riverSites) {
    const f = world.rivers[l]
    const g = f[u]
    const v = f[u + 2]
    const y = Math.atan2(v[1] - g[1], v[0] - g[0])
    const m = -Math.sin(y) * d
    const p = Math.cos(y) * d
    const E = g[0] + m * (g[3] + 1.2)
    const x = g[1] + p * (g[3] + 1.2)
    const M = Math.max(g[2], 0) + 0.1
    const R = Math.max(groundHeight(E + m * 6, x + p * 6), M + 1)
    const P = Math.atan2(p, m)
    const S = (b, k, _, D = 0) => {
      const [C, L] = a(E, x, P, b, _)
      return transform(worldX(C), k, worldZ(L), 0, -P + D, 0)
    }
    const F = Math.max(3, Math.ceil((R - M) / 0.45))
    for (let b = 0; b < F; b++) {
      const k = M + ((b + 1) * (R - M)) / F
      heightAt(
        box(0.9, k - M + 1.2, 9),
        b % 2 ? colors.stone : colors.stone2,
        S(b * 0.85 + 0.45, (k + M - 1.2) / 2, 0)
      )
    }
    const T = F * 0.85 + 1.8
    addSpire(n, S(T, R, -2.6), {
      r: 1.4,
      h: 2.2,
      n: 4,
      color: colors.granite,
      crown: colors.roofDark,
    })
    for (let b = 0; b < 3; b++) {
      const [k, _] = a(E, x, P, 0.3 + b * 0.9, -2.5 + b * 2.4)
      context.people.add({
        p: vector(worldX(k), M + b * 0.35 - 0.6, worldZ(_)),
        rot: i() * tau,
        tunic: [colors.paper, '#e9e0cb', colors.red][b],
        scale: 0.92,
      })
    }
  }
  group.add(buildModel(n, { hatch: 1 }))
}
export { buildTemples }
