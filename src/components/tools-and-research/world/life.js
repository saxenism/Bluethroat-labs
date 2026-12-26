import { speed, shuttle, path, tidePeriod } from './motion'
import { buildHarbor } from './harbor'
import {
  Vector3,
  Matrix4,
  ShapeGeometry,
  Shape,
  Vector2,
  Quaternion,
  SphereGeometry,
  Color,
  MathUtils,
  BufferAttribute,
  ConeGeometry,
  TorusGeometry,
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Euler,
  ExtrudeGeometry,
  CylinderGeometry,
  Mesh,
  Group,
} from 'three'
import {
  worldX,
  groundHeight,
  roadHeight,
  worldZ,
  seededRandom,
  world,
  mapX,
  mapY,
  sampleHeight,
} from './world'
import {
  cylinder,
  sphere,
  colors,
  box,
  cone,
  dome,
  addFinial,
} from './architecture'
import { transform, mergeParts } from './models'
import { sea } from './terrain'
import { Particles, Herd, elephant, cattle } from './actors'
import { buildWar } from './war'
import { inkMaterial, uniforms } from './materials'
const tau = Math.PI * 2
const vector = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const groundPoint = (t, e, n = 0) =>
  vector(worldX(t), Math.max(groundHeight(t, e), 0) + n, worldZ(e))
const umber = '#4a4035'
const darkWood = '#2f2821'
const linen = '#e2d4b4'
const ivory = '#f3ead8'
const tan = '#a08870'
const canvasWhite = '#efe6cd'
const flatMatrix = (t = 0) =>
  new Matrix4().set(0, 1, 0, 0, 0, 0, 1, t, 1, 0, 0, 0, 0, 0, 0, 1)
const shapePart = (t, e, n = 0) => [
  new ShapeGeometry(new Shape(t.map(([i, s]) => new Vector2(i, s)))),
  e,
  flatMatrix(n),
]
function rotatePoint(t, e, n, i, s, o, r = 0) {
  const a = Math.cos(n)
  const c = Math.sin(n)
  const l = [
    [0, -s / 2],
    [i * 0.72, -s / 2],
    [i, 0],
    [i * 0.72, s / 2],
    [0, s / 2],
  ]
  return shapePart(
    l.map(([u, d]) => [t + u * a - d * c, e + u * c + d * a]),
    o,
    r
  )
}
const up = vector(0, 1, 0)
function spanBetween(t, e, n, i, s, o = 1) {
  const r = vector().subVectors(i, n)
  const a = r.length()
  const c = new Quaternion().setFromUnitVectors(up, r.clone().normalize())
  s.push([
    t(a * o),
    e,
    new Matrix4().compose(
      vector().addVectors(n, i).multiplyScalar(0.5),
      c,
      vector(1, 1, 1)
    ),
  ])
}
function addFigure(t, e, n, i, s = 1, o = ivory) {
  t.push([
    cylinder(0.2 * s, 0.3 * s, 0.8 * s, 7),
    o,
    transform(e, n + 0.4 * s, i),
  ])
  t.push([sphere(0.17 * s, 8, 6), tan, transform(e, n + 0.95 * s, i)])
  t.push([
    sphere(0.21 * s, 8, 6),
    canvasWhite,
    transform(e, n + 1.1 * s, i, 0, 0, 0, 1, 0.6, 1),
  ])
}
function* buildLife(parent, camera, quality, places) {
  const animations = []
  const ripples = sea.mat.uniforms.uRipples.value
  let cursor = 0
  const addRipple = (b, k, _, D) => {
    const C = ripples[cursor % ripples.length]
    cursor++
    C.set(b, k, _, D)
    return C
  }
  world.icons
    .filter((b) => b.kind === 'wreck')
    .forEach((b) => addRipple(b.x, b.y, 0, 0))
  buildCraft(parent)
  const particles = new Particles(parent, 2400)
  const creature = seaCreature(
    parent,
    animations,
    addRipple(-9999, 0, 0, 0),
    particles
  )
  const d = Array.from({ length: 4 }, () => addRipple(-9999, 0, 0, 0))
  const f = Array.from({ length: 5 }, () => addRipple(-9999, 0, 0, 1))
  let g = 0
  const v = Array.from({ length: 5 }, () =>
    particles.emitter(vector(0, -999, 0), {
      kind: 2,
      size: 3.6,
      rate: 90,
      life: 1.7,
      rise: 6,
      spread: 4,
      drift: vector(),
    })
  )
  v.forEach((b) => {
    b.burst = 0
    b.on = () => (b.burst > 0 ? 1 : 0)
  })
  const y = (b, k, _) => {
    const D = g++
    f[D % f.length].set(b, k, _, 1)
    const C = v[D % v.length]
    C.p.set(worldX(b), sea.y + 0.4, worldZ(k))
    C.burst = 0.14
  }
  yield 'life:sea'
  const fleet = ships(parent, animations, d)
  animateCraft(parent, animations)
  buildHarbor(parent, animations, places, traderModel, addRipple)
  const cannons = batteries(parent, animations, fleet, y, particles, places)
  yield 'life:rockets'
  rockets(parent, animations, places?.puffs)
  const flock = birds(parent, animations, places)
  const raptor = eagle(parent, animations)
  const herd = new Herd(parent, 12)
  const reserveHerd = (b, k) => {
    const _ = places?.herd
    return _ && (_.kinds[b]?.im.count ?? 0) + k <= _.max ? _ : herd
  }
  yield 'life:air'
  const procession = parade(parent, animations, places, reserveHerd)
  buildFolk(parent, animations)
  const bathing = bath(parent, animations, places, particles, reserveHerd)
  yield 'life:folk'
  const battle = buildWar(parent, animations, places, particles)
  yield 'life:war'
  const puffs = places?.puffs
  if (puffs) {
    const b = seededRandom(61)
    for (let k = 0; k < 9; k++) {
      const _ = 740 + b() * 200
      const D = 830 + b() * 140
      puffs.emitter(vector(worldX(_), 1.5, worldZ(D)), {
        kind: 2,
        size: 22,
        rate: 0.22,
        life: 34,
        rise: 0.12,
        spread: 30,
        drift: vector(0.9, 0, 0.25),
      })
    }
    for (let k = 0; k < 12; k++) {
      const _ = 1790 + b() * 190
      const D = 140 + b() * 860
      puffs.emitter(
        vector(
          worldX(_),
          Math.max(groundHeight(_, D), 0) + 8 + b() * 20,
          worldZ(D)
        ),
        {
          kind: 2,
          size: 46,
          rate: 0.12,
          life: 40,
          rise: 0.25,
          spread: 50,
          drift: vector(-0.8, 0, 0.2),
        }
      )
    }
  }
  if (places?.walker) animateWalker(animations, places)
  return {
    birds: flock,
    batteries: cannons,
    ships: fleet,
    eagle: raptor,
    parade: procession,
    bath: bathing,
    mak: creature,
    craft,
    war: battle,
    update(b, k, _, D) {
      for (const L of animations) L(b, k, _, D)
      for (const L of v) L.burst -= b
      const C = _.isPerspectiveCamera
        ? (innerHeight * Math.min(devicePixelRatio || 1, 2)) /
          (2 * Math.tan((_.fov * Math.PI) / 360))
        : 800
      particles.update(b, C)
    },
  }
}
function birdGeometry() {
  const e = new SphereGeometry(0.5, 12, 8)
  const n = e.attributes.position
  const i = new Float32Array(n.count * 3)
  const s = new Color('#6d5f4e')
  const o = new Color('#efe4cc')
  for (let g = 0; g < n.count; g++) {
    const v = MathUtils.smoothstep(n.getY(g), -0.12, 0.12)
    const y = o.clone().lerp(s, v)
    i.set([y.r, y.g, y.b], g * 3)
  }
  e.setAttribute('color', new BufferAttribute(i, 3))
  const r = []
  const a = (g, v, y, m = 0) => {
    const p = g.index ? g.toNonIndexed() : g.clone()
    for (const E of Object.keys(p.attributes))
      if (!['position', 'normal', 'color'].includes(E)) p.deleteAttribute(E)
    p.applyMatrix4(y)
    if (!p.attributes.color) {
      const E = new Color(v)
      const x = new Float32Array(p.attributes.position.count * 3)
      for (let M = 0; M < x.length; M += 3) x.set([E.r, E.g, E.b], M)
      p.setAttribute('color', new BufferAttribute(x, 3))
    }
    p.setAttribute(
      'aWing',
      new BufferAttribute(
        new Float32Array(p.attributes.position.count).fill(m),
        1
      )
    )
    r.push(p)
  }
  a(e, null, transform(0, 0, 0, 0, 0, 0, 1.1, 0.5, 0.46))
  a(new SphereGeometry(0.24, 10, 8), '#6d5f4e', transform(0.5, 0.12, 0))
  a(
    new ConeGeometry(0.055, 0.26, 6),
    '#2a241e',
    transform(0.77, 0.1, 0, 0, 0, -Math.PI / 2)
  )
  a(
    new SphereGeometry(0.2, 10, 8),
    '#2f56b0',
    transform(0.56, -0.03, 0, 0, 0, 0, 0.5, 0.85, 0.85)
  )
  a(
    new SphereGeometry(0.07, 8, 6),
    '#b4412d',
    transform(0.66, -0.02, 0, 0, 0, 0, 0.6, 1, 1)
  )
  a(
    new TorusGeometry(0.17, 0.03, 4, 14, Math.PI * 1.2),
    '#2a241e',
    transform(0.56, -0.12, 0, 0, Math.PI / 2, -0.4)
  )
  a(
    new TorusGeometry(0.18, 0.035, 4, 14, Math.PI * 1.2),
    '#c0623a',
    transform(0.54, -0.16, 0, 0, Math.PI / 2, -0.4)
  )
  a(
    new BoxGeometry(0.2, 0.025, 0.025),
    '#f3ead8',
    transform(0.55, 0.22, 0.13, 0, 0.2, 0)
  )
  a(
    new BoxGeometry(0.2, 0.025, 0.025),
    '#f3ead8',
    transform(0.55, 0.22, -0.13, 0, -0.2, 0)
  )
  const c = new Shape()
  c.moveTo(0, -0.07)
  c.lineTo(-0.5, -0.17)
  c.lineTo(-0.46, 0)
  c.lineTo(-0.5, 0.17)
  c.lineTo(0, 0.07)
  c.lineTo(0, -0.07)
  const l = new ShapeGeometry(c)
  l.rotateX(Math.PI / 2)
  a(l, '#3a3027', transform(-0.42, 0.07, 0, 0, 0, 0.1))
  const u = new Shape()
  u.moveTo(0, 0.02)
  u.lineTo(-0.28, 0.08)
  u.lineTo(-0.28, 0.15)
  u.lineTo(0, 0.07)
  for (const g of [1, -1]) {
    const v = new ShapeGeometry(u)
    v.rotateX(Math.PI / 2)
    a(v, '#c0623a', transform(-0.42, 0.075, 0, 0, 0, 0.1, 1, 1, g))
  }
  const d = new Shape()
  d.moveTo(0.26, 0)
  d.quadraticCurveTo(0.12, 0.85, -0.45, 1.5)
  d.quadraticCurveTo(-0.3, 0.75, -0.3, 0)
  d.lineTo(0.26, 0)
  for (const g of [-1, 1]) {
    const v = new ShapeGeometry(d, 6)
    v.rotateX(Math.PI / 2)
    a(v, '#5f5242', transform(0.02, 0.12, g * 0.18, 0, 0, 0, 1, 1, -g), g)
  }
  const f = birdMaterial(r)
  f.computeVertexNormals()
  return f
}
function birdMaterial(t) {
  const e = new BufferGeometry()
  for (const n of ['position', 'normal', 'color', 'aWing']) {
    const i = t[0].attributes[n].itemSize
    const s = new Float32Array(
      t.reduce((r, a) => r + a.attributes[n].count * i, 0)
    )
    let o = 0
    for (const r of t) {
      s.set(r.attributes[n].array, o)
      o += r.attributes[n].array.length
    }
    e.setAttribute(n, new BufferAttribute(s, i))
  }
  return e
}
function flockMaterial() {
  const t = inkMaterial(null, {
    vertexColors: true,
    hatch: 0.5,
    side: DoubleSide,
  })
  const e = t.clone()
  e.onBeforeCompile = (n) => {
    t.onBeforeCompile(n)
    n.uniforms.uTime = uniforms.uTime
    n.vertexShader = n.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aWing;
attribute vec2 aFlap;
uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (aWing != 0.0) {
          float th = (sin(uTime * aFlap.y + aFlap.x) * 0.95 + 0.15) * aWing;
          float z = transformed.z - aWing * 0.18;
          float y = transformed.y - 0.12;
          float c = cos(th), s = sin(th);
          transformed.y = 0.12 + y * c + z * s * aWing * aWing;
          transformed.z = aWing * 0.18 + z * c - y * s;
        }`
      )
  }
  e.customProgramCacheKey = () => 'bird'
  return e
}
function birds(parent, animations, n) {
  const i = birdGeometry()
  const destinations = world.regions.filter(
    (region) => region.id !== 'bluethroat'
  )
  const perched = 170 + destinations.length
  const count = perched + 26
  const c = new Float32Array(count * 2)
  const l = seededRandom(31)
  for (let V = 0; V < count; V++) {
    c[V * 2] = l() * tau
    c[V * 2 + 1] = V >= perched ? 0 : 16 + l() * 8
  }
  i.setAttribute('aFlap', new InstancedBufferAttribute(c, 2))
  const u = new InstancedMesh(i, flockMaterial(), count)
  u.castShadow = true
  u.frustumCulled = false
  parent.add(u)
  const d = n?.aviary ?? groundPoint(1018, 580, 50)
  const f = 0.62
  const g = []
  const v = []
  for (let V = 0; V < 170; V++) {
    g.push(
      d.clone().add(vector((l() - 0.5) * 80, 10 + l() * 40, (l() - 0.5) * 80))
    )
    v.push(
      vector(l() - 0.5, 0, l() - 0.5)
        .normalize()
        .multiplyScalar(14)
    )
  }
  const y = vector()
  const m = vector()
  const p = vector()
  const E = vector()
  const x = vector()
  const M = vector()
  const R = new Matrix4()
  const P = new Quaternion()
  const S = new Euler(0, 0, 0, 'YZX')
  const F = vector(f, f, f)
  const T = (V, K, et, nt = 0, J = f) => {
    const st = et.length() || 1
    S.set(
      nt,
      Math.atan2(-et.z, et.x),
      Math.asin(MathUtils.clamp(et.y / st, -1, 1))
    )
    P.setFromEuler(S)
    F.setScalar(J)
    R.compose(K, P, F)
    u.setMatrixAt(V, R)
  }
  const b = destinations.map((V) =>
    groundPoint(V.anchor[0], V.anchor[1], V.id === 'tee-handbook' ? 44 : 22)
  )
  const k = Array.from({ length: b.length }, (V, K) => ({
    d: b[K % b.length],
    t: K / b.length,
    speed:
      (speed.eagle * (0.8 + l() * 0.25)) /
      (2 * Math.max(1, d.distanceTo(b[K]))),
  }))
  const _ = new InstancedMesh(
    mergeParts([
      [
        cylinder(0.12, 0.12, 0.6, 8),
        colors.red,
        transform(0, 0, 0, Math.PI / 2, 0, 0),
      ],
      [
        cylinder(0.13, 0.13, 0.1, 8),
        '#f3ead8',
        transform(0, 0, 0.32, Math.PI / 2, 0, 0),
      ],
    ]),
    inkMaterial(null, { vertexColors: true, hatch: 0 }),
    b.length
  )
  _.frustumCulled = false
  parent.add(_)
  const D = []
  for (let V = 0; V < 26; V++) {
    const K = (V / 26) * tau
    if (V < 16)
      D.push([
        d.clone().add(vector(Math.cos(K) * 3.6, -1.6, Math.sin(K) * 3.6)),
        K + Math.PI / 2,
      ])
    else
      D.push([
        d.clone().add(vector(Math.cos(K) * 5.4, -2.1, Math.sin(K) * 5.4)),
        K,
      ])
  }
  D.forEach(([V, K], et) => {
    T(perched + et, V, vector(Math.cos(K), 0.15, -Math.sin(K)), 0, f * 0.9)
  })
  let C = 0
  const L = (V, K, et, nt) =>
    vector()
      .copy(V)
      .multiplyScalar((1 - nt) * (1 - nt))
      .addScaledVector(K, 2 * (1 - nt) * nt)
      .addScaledVector(et, nt * nt)
  animations.push((V) => {
    V = Math.min(V, 0.05)
    C += V
    const et = 55 + 35 * Math.sin(C * 0.11)
    const nt = vector(
      d.x + Math.cos(C * 0.23) * et,
      d.y + 12 + 14 * Math.sin(C * 0.31),
      d.z + Math.sin(C * 0.23) * et * 0.8
    )
    y.set(0, 0, 0)
    for (const J of g) y.add(J)
    y.multiplyScalar(0.0058823529411764705)
    for (let J = 0; J < 170; J++) {
      const st = g[J]
      const pt = v[J]
      E.set(0, 0, 0)
      x.set(0, 0, 0)
      M.set(0, 0, 0)
      let B = 0
      for (let G = 0; G < 170; G++) {
        if (G === J) continue
        m.subVectors(g[G], st)
        const ht = m.lengthSq()
        if (ht < 220) {
          B++
          x.add(v[G])
          M.add(g[G])
          if (ht < 30) E.addScaledVector(m, -1 / (ht + 0.5))
        }
      }
      p.set(0, 0, 0)
      if (B) {
        x.multiplyScalar(1 / B)
          .sub(pt)
          .multiplyScalar(0.8)
        M.multiplyScalar(1 / B)
          .sub(st)
          .multiplyScalar(0.18)
        p.add(x).add(M)
      }
      p.addScaledVector(E, 60)
      p.addScaledVector(m.subVectors(nt, st), 0.07)
      const W = groundHeight(mapX(st.x), mapY(st.z))
      if (st.y < W + 14) p.y += (W + 14 - st.y) * 2
      pt.addScaledVector(p, V)
      const Y = pt.length()
      const z = MathUtils.clamp(Y, speed.eagle, speed.eagle * 1.8)
      pt.multiplyScalar(z / Y)
      st.addScaledVector(pt, V)
      T(J, st, pt, MathUtils.clamp(-p.x * 0, -0.6, 0.6))
    }
    k.forEach((J, st) => {
      J.t = (J.t + V * J.speed) % 1
      const pt = J.t < 0.5
      const B = pt ? J.t * 2 : 2 - J.t * 2
      const W = d
      const Y = J.d
      const z = vector().addVectors(W, Y).multiplyScalar(0.5)
      z.y = Math.max(W.y, Y.y) + 30 + W.distanceTo(Y) * 0.12
      const G = L(W, z, Y, B)
      const at = L(W, z, Y, Math.min(1, B + (pt ? 0.01 : -0.01))).sub(G)
      if (at.lengthSq() < 0.000001) at.set(1, 0, 0)
      T(170 + st, G, at, 0, f * 1.15)
      if (pt) R.compose(G.clone().add(vector(0, -0.55, 0)), P, vector(1, 1, 1))
      else R.makeScale(0, 0, 0)
      _.setMatrixAt(st, R)
    })
    _.instanceMatrix.needsUpdate = true
    u.instanceMatrix.needsUpdate = true
  })
  return { im: u, home: d }
}
function addRigging(t, e, n, i, s, o, r, a, c = colors.woodDark) {
  for (let l = 0; l < r; l++) {
    const u = -s + ((l + 0.5) * 2 * s) / r
    const d = u / s
    const f = e + o * (1 - d * d)
    const g = Math.atan((2 * o * d) / s)
    const v = ((2 * s) / r) * 1.14
    let y = n
    for (const [m, p] of a) {
      t.push([box(0.1, i * m, v), p, transform(f, y + (i * m) / 2, u, 0, g, 0)])
      y += i * m
    }
  }
  t.push([box(0.22, 0.22, 2 * s + 0.6), c, transform(e + 0.1, n + i + 0.05, 0)])
  t.push([box(0.18, 0.18, 2 * s + 0.3), c, transform(e + 0.1, n - 0.05, 0)])
}
function pennant(t, e, n = colors.red) {
  const i = new Shape([
    new Vector2(0, 0),
    new Vector2(0, e),
    new Vector2(-t, e * 0.45),
  ])
  return [new ExtrudeGeometry(i, { depth: 0.05, bevelEnabled: false }), n]
}
function shipModel() {
  const t = []
  const e = new SphereGeometry(1, 22, 8, 0, tau, Math.PI / 2, Math.PI / 2)
  t.push([e, colors.woodDark, transform(0, 1.7, 0, 0, 0, 0, 8.4, 2, 2.5)])
  t.push([
    cylinder(1, 1, 0.22, 28),
    colors.wood,
    transform(0, 1.66, 0, 0, 0, 0, 8.2, 1, 2.42),
  ])
  t.push([
    new CylinderGeometry(1, 1, 0.55, 28, 1, true),
    colors.wood,
    transform(0, 1.95, 0, 0, 0, 0, 8.45, 1, 2.52),
  ])
  t.push([
    new CylinderGeometry(1, 1, 0.12, 28, 1, true),
    darkWood,
    transform(0, 1.45, 0, 0, 0, 0, 8.5, 1, 2.55),
  ])
  for (let o = 0; o < 7; o++) {
    const r = o / 6
    t.push([
      box(0.62, 0.75, 0.5),
      colors.woodDark,
      transform(7.9 + Math.sin(r * 1.4) * 1.3, 1.9 + r * 3, 0, 0, 0, -r * 1.1),
    ])
  }
  t.push([
    sphere(0.62, 8, 6),
    colors.woodDark,
    transform(9.35, 5.2, 0, 0, 0, 0, 1.2, 0.9, 0.9),
  ])
  t.push([
    cone(0.32, 1.1, 6),
    colors.woodDark,
    transform(10.2, 5, 0, 0, 0, -Math.PI / 2 - 0.25),
  ])
  for (const o of [-1, 1])
    t.push([
      cone(0.14, 0.7, 5),
      colors.woodDark,
      transform(9.1, 5.85, o * 0.3, o * 0.3, 0, 0.6),
    ])
  for (let o = 0; o < 5; o++) {
    const r = o / 4
    t.push([
      box(0.55, 0.65, 0.45),
      colors.woodDark,
      transform(
        -7.8 - Math.sin(r * 1.6) * 1.1,
        1.9 + r * 2.6,
        0,
        0,
        0,
        r * 1.5
      ),
    ])
  }
  for (const o of [-1, 1]) {
    t.push([
      sphere(1, 12, 6),
      colors.red,
      transform(6.55, 1.22, o * 1.5, 0, -o * 0.36, 0, 0.66, 0.4, 0.06),
    ])
    t.push([
      sphere(1, 12, 6),
      ivory,
      transform(6.58, 1.22, o * 1.54, 0, -o * 0.36, 0, 0.54, 0.3, 0.06),
    ])
    t.push([
      sphere(1, 8, 6),
      darkWood,
      transform(6.65, 1.22, o * 1.6, 0, -o * 0.36, 0, 0.17, 0.2, 0.05),
    ])
  }
  t.push([box(2.8, 1.3, 2.6), colors.wood, transform(-4.9, 2.5, 0)])
  const n = new CylinderGeometry(1.5, 1.5, 3.4, 10, 1, false, 0, Math.PI)
  n.rotateZ(Math.PI / 2)
  t.push([n, colors.thatch, transform(-4.9, 3.1, 0, 0, 0, 0, 1, 0.8, 1)])
  t.push([
    box(0.5, 1, 0.12),
    darkWood,
    transform(-3.48, 2.4, 0, 0, Math.PI / 2, 0),
  ])
  for (const o of [-1, 1]) {
    t.push([
      box(0.22, 5.4, 0.22),
      colors.wood,
      transform(-7, 1.6, o * 1.9, o * 0.18, 0, 0.55),
    ])
    t.push([
      box(0.12, 1.7, 0.85),
      colors.woodDark,
      transform(-8.25, -0.45, o * 2.25, o * 0.18, 0, 0.55),
    ])
  }
  for (let o = 0; o < 7; o++)
    for (const r of [-1, 1])
      t.push([
        box(0.12, 0.12, 4.6),
        colors.wood,
        transform(-3.2 + o * 1.35, 1.35, r * 3.45, r * 0.35, 0, 0),
      ])
  t.push([
    cylinder(0.18, 0.24, 12.5, 6),
    colors.woodDark,
    transform(0.4, 7.9, 0),
  ])
  t.push([
    cylinder(0.13, 0.17, 7.5, 6),
    colors.woodDark,
    transform(5.3, 5.3, 0, 0, 0, -0.16),
  ])
  addRigging(t, 0.55, 4.2, 6.8, 3.6, 0.75, 8, [
    [0.13, colors.red],
    [0.06, ivory],
    [0.08, colors.red],
    [0.73, ivory],
  ])
  addRigging(t, 5.75, 4, 3.4, 1.9, 0.45, 5, [[1, ivory]])
  const [i, s] = pennant(3.2, 1.1)
  t.push([i, s, transform(0.42, 13.4, -0.02)])
  t.push([
    cylinder(0.05, 0.05, 1.6, 4),
    colors.woodDark,
    transform(0.4, 14.3, 0),
  ])
  t.push([
    cylinder(0.03, 0.03, 13, 3),
    darkWood,
    transform(4.6, 7.8, 0, 0, 0, 0.64),
  ])
  t.push([
    cylinder(0.03, 0.03, 12, 3),
    darkWood,
    transform(-3.5, 7.7, 0, 0, 0, -0.55),
  ])
  return mergeParts(t)
}
function ships(parent, animations, n) {
  const i = shipModel()
  const s = inkMaterial(null, { vertexColors: true, hatch: 0.9 })
  const o = []
  ;[
    [974, 0],
    [1004, 0.33],
    [1072, 0.66],
    [1039, 0.5],
  ].forEach(([a, c], l) => {
    const u = new Mesh(i, s)
    u.castShadow = true
    parent.add(u)
    o.push({
      m: u,
      y0: a,
      ph: c,
      speed: (speed.patrol * (0.85 + l * 0.05)) / (tau * 53),
      x: 0,
      y: 0,
      slot: n[l],
    })
  })
  animations.push((a, c) => {
    for (const l of o) {
      const u = (c * l.speed + l.ph) % 1
      const phase = u * Math.PI * 2
      const d = 246 + Math.sin(phase) * 53
      const f = l.y0 - Math.cos(phase) * 12
      const { x: g, y: v } = l
      l.x = d
      l.y = f
      const y = Math.atan2(f - v, d - g)
      l.m.position.set(
        worldX(d),
        sea.y - 1.2 + Math.sin(c * 1.3 + l.ph * 9) * 0.25,
        worldZ(f)
      )
      l.m.rotation.set(
        Math.sin(c * 1.1 + l.ph * 5) * 0.03,
        -y,
        Math.sin(c * 0.9 + l.ph) * 0.05
      )
      if (l.slot) l.slot.set(d, f, 0, 0)
      l.alive = true
    }
  })
  return o
}
function boatModel() {
  const t = []
  for (let n = -2; n <= 2; n++) {
    const i = 6.2 - Math.abs(n) * 0.8
    t.push([
      cylinder(0.27, 0.3, i, 7),
      n % 2 ? colors.wood : '#9a7f5c',
      transform(-Math.abs(n) * 0.2, 0.3, n * 0.52, 0, 0, Math.PI / 2),
    ])
  }
  t.push([
    cylinder(0.22, 0.26, 1.4, 6),
    colors.wood,
    transform(3.45, 0.62, 0, 0, 0, Math.PI / 2 + 0.5),
  ])
  for (const n of [-1.6, 0.4, 2])
    t.push([box(0.14, 0.12, 2.6), darkWood, transform(n, 0.62, 0)])
  t.push([
    cylinder(0.06, 0.08, 5.2, 5),
    colors.woodDark,
    transform(0.9, 2.9, 0, 0, 0, -0.22),
  ])
  const e = new Shape([
    new Vector2(0, 0),
    new Vector2(0.6, 4.6),
    new Vector2(-3.6, 0.5),
  ])
  t.push([
    new ExtrudeGeometry(e, { depth: 0.05, bevelEnabled: false }),
    ivory,
    transform(1.3, 0.9, 0.1, 0, 0, -0.12),
  ])
  t.push([
    box(0.08, 0.08, 4.6),
    colors.woodDark,
    transform(-0.6, 0.95, 0.1, 0, 0, 0.08),
  ])
  addFigure(t, -1.8, 0.55, 0, 1, '#d9ccad')
  t.push([
    box(0.06, 0.06, 2.2),
    colors.woodDark,
    transform(-2.2, 0.9, 0.6, 0.8, 0, 0),
  ])
  return mergeParts(t)
}
function traderModel(squareRig = false, size = 0) {
  const t = []
  const e = new SphereGeometry(1, 18, 8, 0, tau, Math.PI / 2, Math.PI / 2)
  t.push([e, '#8a7058', transform(0, 1.4, 0, 0, 0, 0, 6.4, 1.7, 1.9)])
  t.push([
    cylinder(1, 1, 0.2, 24),
    colors.wood,
    transform(0, 1.38, 0, 0, 0, 0, 6.2, 1, 1.85),
  ])
  t.push([
    new CylinderGeometry(1, 1, 0.45, 24, 1, true),
    colors.wood,
    transform(0, 1.6, 0, 0, 0, 0, 6.45, 1, 1.92),
  ])
  for (const i of [0.55, 1])
    t.push([
      new CylinderGeometry(1, 1, 0.07, 24, 1, true),
      darkWood,
      transform(
        0,
        i,
        0,
        0,
        0,
        0,
        6.4 * Math.sqrt(1 - ((1.4 - i) / 1.7) ** 2) + 0.03,
        1,
        1.9 * Math.sqrt(1 - ((1.4 - i) / 1.7) ** 2) + 0.03
      ),
    ])
  t.push([box(2.6, 1.4, 3), colors.wood, transform(-4.2, 2.2, 0)])
  t.push([box(1.4, 0.6, 0.5), colors.woodDark, transform(6.4, 2, 0, 0, 0, 0.5)])
  t.push([
    cylinder(0.15, 0.2, 10, 6),
    colors.woodDark,
    transform(0.8, 6.3, 0, 0, 0, -0.12),
  ])
  if (squareRig) {
    addRigging(t, 0.6, 3.8, 4.25, 3.25, 0.78, 10, [
      [0.1, colors.red],
      [0.9, ivory],
    ])
    addRigging(t, 1.1, 8.35, 2.65, 2.35, 0.52, 8, [[1, ivory]])
    const [cloth, color] = pennant(2.9, 1)
    t.push([cloth, color, transform(1.35, 11, 0)])
    for (const side of [-1, 1]) {
      t.push([
        cylinder(0.035, 0.035, 8, 4),
        colors.woodDark,
        transform(1, 5.45, side * 0.92, side * -0.22),
      ])
    }
  } else {
    t.push([
      cylinder(0.1, 0.12, 15, 5),
      colors.woodDark,
      transform(0.6, 8.6, 0.25, 0, 0, -1.08),
    ])
    const n = new Shape([
      new Vector2(6.6, 12.4),
      new Vector2(-6.2, 5.2),
      new Vector2(3.8, 2),
    ])
    t.push([
      new ExtrudeGeometry(n, { depth: 0.06, bevelEnabled: false }),
      ivory,
      transform(0, 0, 0.3),
    ])
  }
  if (size) {
    // Raised stern cabin and two rows of strapped cargo abaft the mast.
    t.push([box(2.2, 1.25, 2.6), colors.wood, transform(-4.35, 3.45, 0)])
    t.push([box(2.5, 0.2, 2.85), darkWood, transform(-4.35, 4.12, 0)])
    for (const side of [-1, 1]) {
      for (const x of [-4.9, -4.25, -3.6])
        t.push([
          box(0.36, 0.5, 0.1),
          colors.ink,
          transform(x, 3.57, side * 1.31),
        ])
      for (let i = 0; i < 2 + size; i++) {
        const x = -2.85 + i * 0.8
        for (let row = 0; row < (size === 2 && i < 3 ? 2 : 1); row++) {
          t.push([
            box(0.76, 0.69, 0.78),
            colors.thatch,
            transform(x, 1.83 + row * 0.7, side * 0.66),
          ])
          t.push([
            box(0.1, 0.73, 0.81),
            darkWood,
            transform(x, 1.83 + row * 0.7, side * 0.66),
          ])
        }
      }
    }
    if (size === 2) {
      t.push([
        cylinder(0.09, 0.14, 5.8, 6),
        darkWood,
        transform(-4.35, 6.85, 0),
      ])
      addRigging(t, -4.35, 5.2, 3.7, 2.25, 0.5, 8, [
        [0.85, ivory],
        [0.15, colors.red],
      ])
    } else {
      const sail = new Shape([
        new Vector2(-4.35, 4.35),
        new Vector2(0.7, 10.2),
        new Vector2(-0.35, 4.35),
      ])
      t.push([
        new ExtrudeGeometry(sail, { depth: 0.06, bevelEnabled: false }),
        ivory,
        transform(0, 0, 0),
      ])
    }
  }
  for (let i = 0; i < 3; i++)
    addFigure(
      t,
      size ? 1.6 + i * 0.65 : -4.8 + i * 1.6,
      1.5,
      size ? -0.92 : (i - 1) * 0.6,
      0.95,
      i % 2 ? '#d9ccad' : ivory
    )
  for (let i = 0; i < 4; i++)
    t.push([
      box(0.8, 0.7, 0.8),
      '#cdb48a',
      transform(
        (squareRig ? 0 : 2.4) + (i % 2) * 0.9,
        1.75,
        i < 2 ? -0.5 : 0.5
      ),
    ])
  return mergeParts(t)
}
let craft = {}
export function clearCraft() {
  craft = {}
}
function animateCraft(parent, animations) {
  const n = inkMaterial(null, { vertexColors: true, hatch: 0.8 })
  const s = boatModel()
  const o = [
    [638, 0, 120],
    [674, 0.37, 63],
    [726, 0.71, 51],
  ].map(([c, l, u]) => {
    const d = new Mesh(s, n)
    d.castShadow = true
    parent.add(d)
    const start = l ? 472 : 205
    const track = path([
      [start, c],
      [start - u * 0.6, c + 5],
      [start - u, c],
      [start - u - 8, c + 8],
      [start - u, c + 16],
      [start - u * 0.55, c + 12],
      [start, c],
    ])
    return { m: d, track, ph: l }
  })
  const r = new Mesh(traderModel(), n)
  r.castShadow = true
  parent.add(r)
  const a = { m: r, x: 0, y: 0 }
  craft.trader = a
  const voyage = shuttle(440, speed.merchant, 4, 0.2, 14)
  const pt = vector(),
    dir = vector()
  animations.push((c, l) => {
    for (const v of o) {
      const fraction = ((l * speed.boat) / v.track.getLength() + v.ph) % 1
      v.track.getPointAt(fraction, pt)
      v.track.getTangentAt(fraction, dir)
      const { x: m, z: p } = pt
      const E = Math.atan2(dir.z, dir.x)
      v.m.position.set(
        worldX(m),
        sea.y - 0.15 + Math.sin(l * 1.7 + v.ph * 7) * 0.18,
        worldZ(p)
      )
      v.m.rotation.set(
        Math.sin(l * 1.3 + v.ph * 3) * 0.06,
        -E,
        Math.sin(l * 1.1 + v.ph) * 0.05
      )
    }
    const { u: d } = voyage(l)
    const f = 30 + d * 440
    const g = 1192 + Math.sin(d * 6) * 12
    if (Math.hypot(f - a.x, g - a.y) > 0.0001)
      a.hdg = Math.atan2(g - a.y, f - a.x)
    a.x = f
    a.y = g
    a.m.position.set(
      worldX(f),
      sea.y - 0.9 + Math.sin(l * 1.2) * 0.2,
      worldZ(g)
    )
    a.m.rotation.set(
      Math.sin(l * 0.9) * 0.04,
      -(a.hdg ?? 0),
      Math.sin(l * 0.7) * 0.05
    )
  })
}
function buildCraft(t) {
  const e = []
  const n = new SphereGeometry(
    1,
    14,
    6,
    0,
    Math.PI * 1.3,
    Math.PI / 2,
    Math.PI / 2
  )
  e.push([n, colors.woodDark, transform(0, 0, 0, 0, 0, 0, 7, 1.8, 1.9)])
  for (let o = 0; o < 7; o++)
    e.push([
      box(0.3, 2.4, 0.3),
      colors.woodDark,
      transform(
        -4 + o * 1.3,
        1.1,
        1.6 * (o % 2 ? 1 : -1),
        0.3 * (o % 2 ? 1 : -1),
        0,
        0
      ),
    ])
  e.push([
    cylinder(0.15, 0.18, 6, 6),
    colors.woodDark,
    transform(0.6, 2.6, 0, 0.4, 0, 0.5),
  ])
  const i = new Shape([
    new Vector2(0, 0),
    new Vector2(0.4, 3.2),
    new Vector2(-1.6, 1.4),
    new Vector2(-2.6, 0.9),
    new Vector2(-1.2, 0.5),
  ])
  e.push([
    new ExtrudeGeometry(i, { depth: 0.06, bevelEnabled: false }),
    colors.paper,
    transform(1.2, 2.4, 1, 0.4, 0.2, 0.3),
  ])
  const s = mergeParts(e)
  world.icons
    .filter((o) => o.kind === 'wreck')
    .forEach((o, r) => {
      const a = new Mesh(
        s,
        inkMaterial(null, { vertexColors: true, hatch: 0.9 })
      )
      a.position.set(worldX(o.x), -0.4, worldZ(o.y))
      a.rotation.set(0.25, r * 2.1, 0.32)
      a.castShadow = true
      t.add(a)
    })
}
function rocketModel() {
  return mergeParts([
    [
      cylinder(0.15, 0.15, 0.95, 8),
      '#5a5047',
      transform(0, 0, 0, 0, 0, -Math.PI / 2),
    ],
    [cone(0.15, 0.4, 8), darkWood, transform(0.67, 0, 0, 0, 0, -Math.PI / 2)],
    [
      cylinder(0.04, 0.04, 3.2, 4),
      '#b8a27c',
      transform(-2, 0, 0, 0, 0, -Math.PI / 2),
    ],
    [
      cylinder(0.17, 0.17, 0.08, 8),
      darkWood,
      transform(-0.35, 0, 0, 0, 0, -Math.PI / 2),
    ],
  ])
}
function batteries(parent, animations, n, i, s, o) {
  const r = [
    [368, 937],
    [401, 974],
    [428, 993],
  ]
  const l = vector(-Math.cos(0.62), Math.sin(0.62), 0)
  const u = vector(Math.sin(0.62), Math.cos(0.62), 0)
  const d = vector(-0.35, 2.35, 0)
  const f = []
  f.push([box(3.8, 0.3, 2), colors.woodDark, transform(0.25, 1.05, 0)])
  for (const _ of [-1, 1]) {
    f.push([
      new TorusGeometry(0.95, 0.1, 5, 16),
      colors.woodDark,
      transform(0.6, 0.98, _ * 1.2),
    ])
    for (let D = 0; D < 5; D++)
      f.push([
        box(0.07, 1.9, 0.07),
        colors.woodDark,
        transform(0.6, 0.98, _ * 1.2, 0, 0, (D * Math.PI) / 5),
      ])
    f.push([
      box(4.2, 0.16, 0.16),
      colors.wood,
      transform(d.x, d.y, _ * 0.9, 0, 0, -0.62),
    ])
    f.push([
      box(0.18, 2.3, 0.18),
      colors.woodDark,
      transform(-1.75, 2.2, _ * 0.9),
    ])
  }
  f.push([
    cylinder(0.1, 0.1, 2.6, 5),
    darkWood,
    transform(0.6, 0.98, 0, Math.PI / 2, 0, 0),
  ])
  f.push([
    box(2.8, 0.2, 0.25),
    colors.woodDark,
    transform(2.45, 0.6, 0, 0, 0, 0.32),
  ])
  f.push([box(0.2, 0.2, 2), colors.wood, transform(-1.75, 3.3, 0)])
  const g = []
  for (let _ = 0; _ < 2; _++)
    for (let D = 0; D < 4; D++) {
      const C = d
        .clone()
        .addScaledVector(u, 0.2 + _ * 0.32)
        .add(vector(0, 0, -0.6 + D * 0.4 + _ * 0.2 - 0.1))
      f.push([
        cylinder(0.13, 0.13, 3.6, 7),
        '#6b6157',
        transform(C.x, C.y, C.z, 0, 0, Math.PI / 2 - 0.62),
      ])
      g.push(C.clone().addScaledVector(l, 1.25))
    }
  for (let _ = 0; _ < 6; _++)
    f.push([
      cylinder(0.04, 0.04, 3.4, 4),
      '#b8a27c',
      transform(
        1.4,
        0.12 + (_ % 2) * 0.1,
        -2 + _ * 0.14,
        0,
        0.1 * _,
        Math.PI / 2
      ),
    ])
  for (let _ = 0; _ < 6; _++)
    f.push([
      cylinder(0.15, 0.15, 0.9, 7),
      '#5a5047',
      transform(
        3,
        0.16 + (_ % 2) * 0.12,
        -2 + _ * 0.14,
        0,
        0.1 * _,
        Math.PI / 2
      ),
    ])
  f.push([box(1.1, 0.8, 0.8), colors.wood, transform(-0.8, 0.4, 2.3)])
  const v = mergeParts(f)
  const y = inkMaterial(null, { vertexColors: true, hatch: 0.9 })
  const m = new InstancedMesh(
    rocketModel(),
    inkMaterial(null, { vertexColors: true, hatch: 0.4 }),
    r.length * 8
  )
  m.castShadow = true
  m.frustumCulled = false
  parent.add(m)
  const p = new Matrix4()
  const E = new Quaternion()
  const x = vector(1, 1, 1)
  const M = vector(1, 0, 0)
  const R = new Matrix4().makeScale(0, 0, 0)
  const P = new Quaternion().setFromUnitVectors(M, l)
  const S = o?.people
  const F = r.map(([_, D], C) => {
    const L = new Group()
    L.position.copy(groundPoint(_, D))
    parent.add(L)
    const V = new Mesh(v, y)
    V.castShadow = true
    V.receiveShadow = true
    L.add(V)
    L.updateMatrixWorld(true)
    const K = { g: L, x: _, y: D, ph: C * 4.3, cyc: -1, blast: 0, rockets: [] }
    for (let nt = 0; nt < 8; nt++) {
      const J = {
        i: C * 8 + nt,
        slot: L.localToWorld(g[nt].clone()),
        flying: false,
        gone: false,
        fired: false,
        pos: vector(),
        fwd: vector(1, 0, 0),
      }
      J.smoke = s.emitter(vector(0, -999, 0), {
        kind: 0,
        size: 3,
        rate: 64,
        life: 1.7,
        rise: 0.3,
        spread: 0.3,
        drift: vector(0.3, 0, 0.12),
        on: () => (J.flying ? 1 : 0),
      })
      J.flame = s.emitter(vector(0, -999, 0), {
        kind: 1,
        size: 1.1,
        rate: 30,
        life: 0.22,
        rise: 0,
        spread: 0.05,
        drift: vector(),
        on: () => (J.flying ? 1 : 0),
      })
      K.rockets.push(J)
    }
    const et = L.localToWorld(d.clone().addScaledVector(l, 2.4))
    s.emitter(et, {
      kind: 0,
      size: 3.4,
      rate: 60,
      life: 1.9,
      rise: 1.2,
      spread: 1.4,
      drift: vector(0.4, 0, 0.2),
      on: () => (K.blast > 0 ? 1 : 0),
    })
    if (S) {
      S.add({
        p: L.localToWorld(vector(-0.2, 0, 2)).setY(
          groundHeight(_ - 0.2, D + 2)
        ),
        rot: Math.PI,
        tunic: colors.red,
        scale: 0.95,
      })
      S.add({
        p: L.localToWorld(vector(2.3, 0, -1.5)).setY(
          groundHeight(_ + 2.3, D - 1.5)
        ),
        rot: -0.6,
        tunic: ivory,
        scale: 0.95,
      })
      s.emitter(L.localToWorld(vector(0.1, 1.55, 1.6)), {
        kind: 1,
        size: 0.6,
        rate: 9,
        life: 0.35,
        rise: 0.6,
        spread: 0.05,
        drift: vector(),
      })
    }
    return K
  })
  const T = vector()
  const b = vector()
  const k = (_, D, C) => {
    C.lerpVectors(_.from, _.to, D)
    C.y = MathUtils.lerp(_.from.y, _.to.y, D) + Math.sin(D * Math.PI) * _.H
    const L = _.stray
      ? Math.sin(D * Math.PI) * (18 * Math.sin(D * 7.5) + 10)
      : Math.sin(D * Math.PI) * 2.2 * Math.sin(D * 23 + _.i)
    C.x += _.side.x * L
    C.z += _.side.z * L
    if (_.stray) C.y += Math.sin(D * 11) * 4 * Math.sin(D * Math.PI)
    return C
  }
  animations.push((_, D) => {
    for (const C of F) {
      const V = D + C.ph
      const K = Math.floor(V / 13)
      const et = V - K * 13
      C.blast -= _
      if (K !== C.cyc) {
        C.cyc = K
        const nt = n.filter((st) => st.alive)
        const J = nt.length ? nt[Math.floor((D * 7) % nt.length)] : null
        C.aim = J ? [J.x + 4, J.y] : [C.x - 240, C.y + 20]
        for (const st of C.rockets) {
          st.fired = false
          st.flying = false
        }
      }
      C.rockets.forEach((nt, J) => {
        const st = 1.69 + J * 0.17
        if (!nt.fired && et < st) {
          m.setMatrixAt(nt.i, p.compose(nt.slot, P, x))
          return
        }
        if (!nt.fired) {
          nt.fired = true
          nt.flying = true
          nt.gone = false
          nt.stray = J === 7
          const [pt, B] = C.aim
          const W = pt + Math.sin(J * 12.9 + C.cyc * 3.1) * 22
          const Y = B + Math.sin(J * 7.7 + C.cyc * 5.3) * 26
          nt.tgt = nt.stray
            ? [
                C.x - 90 - ((J * 13 + C.cyc * 17) % 60),
                C.y + (C.cyc % 2 ? 70 : -60),
              ]
            : [W, Y]
          nt.from = nt.slot.clone()
          nt.to = vector(worldX(nt.tgt[0]), sea.y, worldZ(nt.tgt[1]))
          const z = Math.hypot(nt.to.x - nt.from.x, nt.to.z - nt.from.z)
          nt.T = 1.5 + z / 420
          nt.H = 22 + z * 0.13
          nt.side = vector(
            -(nt.to.z - nt.from.z),
            0,
            nt.to.x - nt.from.x
          ).normalize()
          nt.t0 = st
          C.blast = 0.1
        }
        if (nt.flying) {
          const pt = (et - nt.t0) / nt.T
          if (pt >= 1) {
            nt.flying = false
            if (!nt.gone) {
              nt.gone = true
              i(nt.tgt[0], nt.tgt[1], D)
            }
          } else {
            k(nt, pt, nt.pos)
            k(nt, Math.min(1, pt + 0.01), T)
            nt.fwd.subVectors(T, nt.pos).normalize()
            E.setFromUnitVectors(M, nt.fwd)
            m.setMatrixAt(nt.i, p.compose(nt.pos, E, x))
            b.copy(nt.pos).addScaledVector(nt.fwd, -0.55)
            nt.smoke.p.copy(b)
            nt.flame.p.copy(b)
            return
          }
        }
        m.setMatrixAt(nt.i, et > 8.06 ? p.compose(nt.slot, P, x) : R)
      })
    }
    m.instanceMatrix.needsUpdate = true
  })
  return F
}
function rockets(parent, animations, n) {
  const i = []
  i.push([box(4.8, 0.8, 4.8), colors.granite2, transform(0, 0.1, 0)])
  i.push([box(3.6, 0.7, 3.6), colors.granite, transform(0, 0.85, 0)])
  i.push([cylinder(0.72, 0.88, 3.8, 8), colors.granite, transform(0, 3.1, 0)])
  for (const c of [1.9, 3.7])
    i.push([cylinder(0.88, 0.88, 0.24, 8), colors.granite2, transform(0, c, 0)])
  i.push([
    cylinder(1.05, 0.72, 0.42, 8),
    colors.granite2,
    transform(0, 5.15, 0),
  ])
  i.push([cylinder(1.6, 0.75, 1, 12), '#6b5a48', transform(0, 5.85, 0)])
  i.push([
    new TorusGeometry(1.6, 0.1, 4, 16),
    darkWood,
    transform(0, 6.33, 0, Math.PI / 2, 0, 0),
  ])
  for (let c = 0; c < 6; c++) {
    const l = (c / 6) * tau
    i.push([
      cylinder(0.14, 0.14, 1.9, 5),
      colors.woodDark,
      transform(
        Math.cos(l) * 0.45,
        6.6,
        Math.sin(l) * 0.45,
        Math.sin(l) * 0.45,
        0,
        -Math.cos(l) * 0.45
      ),
    ])
  }
  const s = mergeParts(i)
  const o = inkMaterial(null, { vertexColors: true, hatch: 0.8 })
  const r = world.beacons.map(([c, l]) => ({
    p: groundPoint(c, l),
    x: c,
    y: l,
  }))
  const a = r.reduce((c, l) => (l.x < c.x ? l : c))
  r.forEach((c) => (c.delay = Math.hypot(c.x - a.x, c.y - a.y) / 180))
  for (const c of r) {
    const l = new Mesh(s, o)
    l.position.copy(c.p)
    l.castShadow = true
    parent.add(l)
    if (n) {
      c.level = 0.15
      n.emitter(c.p.clone().add(vector(0, 6.6, 0)), {
        kind: 1,
        size: 2.4,
        rate: 22,
        life: 0.9,
        rise: 4,
        spread: 1.4,
        drift: vector(),
        on: () => c.level,
      })
      n.emitter(c.p.clone().add(vector(0, 9.8, 0)), {
        size: 5,
        rate: 2.2,
        life: 9,
        rise: 4.5,
        spread: 1.4,
        on: () => (c.level > 0.5 ? 1 : 0),
      })
    }
  }
  animations.push((c, l) => {
    const d = l % 46
    for (const f of r) {
      const g = d - 3 - f.delay * 3.2
      f.level =
        g > 0 && g < 16
          ? Math.min(1, g * 2) * (g > 13 ? (16 - g) / 3 : 1)
          : 0.12
    }
  })
}
function mirrorWing(t) {
  const e = t.clone()
  e.scale(1, 1, -1)
  for (const n of ['position', 'normal', 'color']) {
    const i = e.attributes[n]
    if (!i) continue
    const { itemSize: s, array: o } = i
    for (let r = 0; r < i.count; r += 3)
      for (let a = 0; a < s; a++) {
        const c = o[(r + 1) * s + a]
        o[(r + 1) * s + a] = o[(r + 2) * s + a]
        o[(r + 2) * s + a] = c
      }
    i.needsUpdate = true
  }
  return e
}
function eagle(parent, animations) {
  const n = inkMaterial(null, { vertexColors: true, hatch: 1 })
  const i = inkMaterial(null, {
    vertexColors: true,
    hatch: 0.8,
    side: DoubleSide,
  })
  const c = []
  c.push([
    sphere(1, 16, 10),
    umber,
    transform(0, 0, 0, 0, 0, 0, 3.2, 1.45, 1.7),
  ])
  c.push([
    sphere(1, 14, 10),
    '#8a7d6a',
    transform(0.8, -0.38, 0, 0, 0, 0, 2.5, 1.12, 1.35),
  ])
  for (let _ = 0; _ < 4; _++)
    for (let D = -2; D <= 2; D++) {
      const C = 1.9 - _ * 0.95
      const L = D * 0.36 + (_ % 2) * 0.18
      const V =
        1.45 * Math.sqrt(Math.max(0.05, 1 - (C / 3.2) ** 2 - (L / 1.7) ** 2))
      c.push([
        sphere(1, 8, 5),
        _ % 2 ? '#8a7d6a' : '#a89880',
        transform(C, V - 0.05, L, 0, 0, 0.2, 0.42, 0.12, 0.3),
      ])
    }
  for (const _ of [-1, 1]) {
    const D = vector(2.5, 0.55, 0.42 * _)
    const C = vector(1, 0.5, 0.9 * _).normalize()
    const L = D.clone().addScaledVector(C, 3)
    spanBetween((nt) => cylinder(0.48, 0.8, nt, 9), umber, D, L, c, 1.15)
    for (let nt = 0; nt < 5; nt++) {
      const J = D.clone().addScaledVector(C, 0.6 + nt * 0.45)
      c.push([
        sphere(1, 7, 5),
        nt % 2 ? '#a89880' : '#8a7d6a',
        transform(
          J.x,
          J.y + 0.35,
          J.z,
          0,
          -Math.atan2(C.z, C.x),
          0,
          0.45,
          0.18,
          0.5
        ),
      ])
    }
    const V = L.clone().addScaledVector(C, 0.65)
    const K = new Matrix4().compose(
      V,
      new Quaternion().setFromEuler(new Euler(0, -Math.atan2(C.z, C.x), 0)),
      vector(1, 1, 1)
    )
    const et = (nt, J, st) => c.push([nt, J, K.clone().multiply(st)])
    et(sphere(1, 12, 9), umber, transform(0, 0, 0, 0, 0, 0, 1.15, 0.92, 0.85))
    et(
      cone(0.4, 1.5, 7),
      '#d6c6a2',
      transform(1.15, -0.05, 0, 0, 0, -Math.PI / 2)
    )
    et(
      cone(0.21, 0.8, 6),
      '#d6c6a2',
      transform(1.85, -0.38, 0, 0, 0, -Math.PI + 0.5)
    )
    et(
      cone(0.24, 0.9, 6),
      '#b8a88a',
      transform(0.95, -0.42, 0, 0, 0, -Math.PI / 2 - 0.2)
    )
    for (const nt of [-1, 1]) {
      et(sphere(0.21, 8, 6), ivory, transform(0.45, 0.28, nt * 0.6))
      et(sphere(0.1, 6, 4), darkWood, transform(0.55, 0.3, nt * 0.72))
    }
    for (let nt = 0; nt < 3; nt++)
      et(
        cone(0.17, 1.4 - nt * 0.25, 5),
        '#5a4e40',
        transform(
          -0.55 - nt * 0.22,
          0.6 - nt * 0.1,
          (nt - 1) * 0.28,
          0,
          0,
          Math.PI / 2 + 0.75
        )
      )
  }
  for (const _ of [-1, 1]) {
    c.push([
      sphere(1, 10, 8),
      '#5a4e40',
      transform(0.5, -1.15, _ * 0.75, 0, 0, 0, 0.78, 1, 0.62),
    ])
    spanBetween(
      (D) => cylinder(0.2, 0.25, D, 6),
      '#d6c6a2',
      vector(0.7, -1.9, _ * 0.72),
      vector(0.85, -3.05, _ * 0.6),
      c
    )
    for (let D = 0; D < 3; D++)
      c.push([
        cone(0.1, 0.75, 4),
        darkWood,
        transform(
          0.55 + D * 0.35,
          -3.35,
          _ * 0.6 + (D - 1) * 0.12,
          0,
          0,
          Math.PI + (D - 1) * 0.35
        ),
      ])
    c.push([
      cone(0.1, 0.7, 4),
      darkWood,
      transform(0.4, -3.3, _ * 0.6, 0, 0, Math.PI - 0.6),
    ])
  }
  const l = new Mesh(mergeParts(c), n)
  l.castShadow = true
  l.scale.setScalar(1.4)
  const u = []
  for (let _ = 0; _ < 9; _++)
    u.push(
      rotatePoint(
        0,
        -2.7,
        -Math.PI / 2 + (_ - 4) * 0.15,
        6.4 - Math.abs(_ - 4) * 0.35,
        1.3,
        _ % 2 ? '#5a4e40' : umber,
        0.1 + _ * 0.004
      )
    )
  for (let _ = 0; _ < 5; _++)
    u.push(
      rotatePoint(
        0,
        -2.6,
        -Math.PI / 2 + (_ - 2) * 0.2,
        3.2,
        1.1,
        _ % 2 ? '#a89880' : '#8a7d6a',
        0.2 + _ * 0.004
      )
    )
  const d = new Mesh(mergeParts(u), i)
  d.castShadow = true
  d.scale.setScalar(1.3)
  const f = [
    shapePart(
      [
        [0, 1.5],
        [4, 2.3],
        [10, 2.15],
        [10.3, -2.4],
        [6, -3.2],
        [2, -3.4],
        [0, -2.4],
      ],
      umber
    ),
  ]
  for (let _ = 0; _ < 8; _++)
    f.push(
      rotatePoint(
        0.9 + _ * 1.25,
        -1.5,
        -Math.PI / 2 + 0.1 + _ * 0.012,
        3.8,
        1.35,
        _ % 2 ? '#5a4e40' : umber,
        0.02 + _ * 0.002
      )
    )
  for (let _ = 0; _ < 8; _++)
    f.push(
      rotatePoint(
        0.7 + _ * 1.22,
        1.6,
        -Math.PI / 2 + 0.08,
        2.1,
        1.15,
        '#a89880',
        0.05 + _ * 0.001
      )
    )
  for (let _ = 0; _ < 8; _++)
    f.push(
      rotatePoint(
        1.3 + _ * 1.15,
        0.2,
        -Math.PI / 2 + 0.1,
        2.3,
        1.2,
        '#8a7d6a',
        0.04 + _ * 0.001
      )
    )
  spanBetween(
    (_) => cylinder(0.22, 0.32, _, 6),
    '#5a4e40',
    vector(1.6, 0, 0),
    vector(2, 0, 10.2),
    f
  )
  const g = [
    shapePart(
      [
        [0, 2.15],
        [3.5, 1.7],
        [6, 0.8],
        [6.2, -1.4],
        [3, -2.6],
        [0, -2.4],
      ],
      umber
    ),
  ]
  for (let _ = 0; _ < 7; _++)
    g.push(
      rotatePoint(
        5.6 - _ * 0.73,
        0.6 - _ * 0.48,
        0.18 - _ * 0.19,
        10 - Math.abs(_ - 2) * 0.8,
        1.05,
        _ % 2 ? darkWood : umber,
        0.01 + _ * 0.003
      )
    )
  for (let _ = 0; _ < 5; _++)
    g.push(
      rotatePoint(
        0.5 + _ * 1.1,
        1.6,
        -Math.PI / 2 + 0.15 + _ * 0.06,
        2.4,
        1.1,
        '#8a7d6a',
        0.05 + _ * 0.001
      )
    )
  spanBetween(
    (_) => cylinder(0.18, 0.22, _, 6),
    '#5a4e40',
    vector(2, 0, 0),
    vector(0.9, 0, 6),
    g
  )
  const v = mergeParts(f)
  const y = mergeParts(g)
  const m = mirrorWing(v)
  const p = mirrorWing(y)
  const E = new Group()
  E.add(l, d)
  const x = [
    [1, v, y],
    [-1, m, p],
  ].map(([_, D, C]) => {
    const L = new Group()
    L.position.set(0.9, 0.95, _ * 1.5)
    const V = new Mesh(D, i)
    V.castShadow = true
    L.add(V)
    const K = new Group()
    K.position.set(0, 0, _ * 10.2)
    L.add(K)
    const et = new Mesh(C, i)
    et.castShadow = true
    K.add(et)
    E.add(L)
    return { s: _, piv: L, wr: K }
  })
  const M = new Group()
  M.position.set(1.05, -4.6, 0)
  E.add(M)
  const R = new Mesh(mergeParts(elephant({ kind: 'plain' })), n)
  R.scale.setScalar(0.7)
  R.position.set(-0.15, -3.01, 0)
  R.castShadow = true
  M.add(R)
  E.scale.setScalar(1.1)
  parent.add(E)
  const P = { x: 1880, y: 560 }
  const S = (_, D) => {
    const C = (_ * speed.eagle) / 340
    const L = Math.max(0, Math.sin(C * 0.64)) ** 6
    const V = P.x + Math.sin(C) * 95 - L * 120
    const K = P.y + Math.sin(C * 2) * 170
    const et = Math.max(sampleHeight(V, K), 0)
    return D.set(worldX(V), et + 64 + Math.sin(C * 3) * 14 + L * 30, worldZ(K))
  }
  const F = vector()
  const T = vector()
  const b = vector()
  let k = null
  animations.push((_, D) => {
    S(D, F)
    S(D + 0.15, T)
    S(D + 0.9, b)
    k = k === null ? F.y : k + (F.y - k) * Math.min(1, _ * 1.2)
    const C = Math.atan2(-(T.z - F.z), T.x - F.x)
    let V = Math.atan2(-(b.z - T.z), b.x - T.x) - C
    V = ((((V + Math.PI) % tau) + tau) % tau) - Math.PI
    const K = MathUtils.clamp(-V * 0.9, -0.5, 0.5)
    const et = 0.16 + 0.4 * (0.5 + 0.5 * Math.sin(D * 0.27))
    const nt = Math.sin(D * 1.9) * et + 0.05
    const J = Math.sin(D * 1.9 - 0.7) * et * 0.75
    E.position.set(F.x, k - nt * 0.7, F.z)
    E.rotation.set(K, C, MathUtils.clamp((T.y - F.y) * 0.4, -0.25, 0.25), 'YZX')
    for (const st of x) {
      st.piv.rotation.x = st.s * nt
      st.wr.rotation.x = st.s * J
    }
    d.rotation.z = Math.sin(D * 0.8) * 0.06
    M.rotation.set(Math.sin(D * 1.1) * 0.1, 0, Math.sin(D * 1.4 + 1) * 0.14)
  })
  return E
}
function seaCreature(parent, animations, n, i) {
  const s = inkMaterial(null, { vertexColors: true, hatch: 1 })
  const o = [[new TorusGeometry(3.4, 1, 8, 18, Math.PI), umber, transform()]]
  for (const M of [-1, 1])
    o.push([
      new TorusGeometry(3.4, 0.36, 4, 18, Math.PI),
      linen,
      transform(0, 0, M * 0.88),
    ])
  for (let M = 1; M < 9; M++) {
    const R = (M / 9) * Math.PI
    o.push([
      cone(0.34, 1, 4),
      darkWood,
      transform(
        Math.cos(R) * 4.35,
        Math.sin(R) * 4.35,
        0,
        0,
        0,
        R - Math.PI / 2
      ),
    ])
  }
  for (let M = 1; M < 8; M++)
    for (const R of [-1, 1]) {
      const P = (M / 8) * Math.PI
      o.push([
        sphere(1, 6, 4),
        bark,
        transform(
          Math.cos(P) * 3.55,
          Math.sin(P) * 3.55,
          R * 0.62,
          0,
          0,
          P,
          0.42,
          0.2,
          0.1
        ),
      ])
    }
  const r = mergeParts(o)
  const a = Array.from({ length: 4 }, () => {
    const M = new Mesh(r, s)
    M.castShadow = true
    parent.add(M)
    return M
  })
  const c = []
  c.push([cylinder(0.95, 1.3, 8, 10), umber, transform(0, 2.6, 0)])
  for (let M = 0; M < 5; M++)
    c.push([
      cylinder(1 + M * 0.04, 1 + M * 0.04, 0.22, 10),
      linen,
      transform(0.25, 0.8 + M * 1.2, 0, 0, 0, 0.08),
    ])
  c.push([
    sphere(1, 12, 8),
    umber,
    transform(0.6, 6.7, 0, 0, 0, 0, 1.5, 1, 1.05),
  ])
  c.push([box(3.3, 0.6, 1.3), umber, transform(2.6, 6.8, 0)])
  c.push([box(3, 0.42, 1.12), linen, transform(2.35, 6, 0, 0, 0, -0.2)])
  for (let M = 0; M < 6; M++)
    for (const R of [-1, 1]) {
      c.push([
        cone(0.1, 0.45, 4),
        colors.ivory,
        transform(1.4 + M * 0.52, 6.32, R * 0.52, Math.PI, 0, 0),
      ])
      c.push([
        cone(0.09, 0.38, 4),
        colors.ivory,
        transform(
          1.3 + M * 0.48,
          6.38 - (1.3 + M * 0.48 - 2.35) * 0.2,
          R * 0.44
        ),
      ])
    }
  for (const M of [-1, 1])
    c.push([
      cone(0.17, 1.7, 6),
      colors.ivory,
      transform(1.55, 6.55, M * 0.78, M * 0.22, 0, -0.5),
    ])
  const l = [
    [4.1, 6.85],
    [4.95, 7.35],
    [5.45, 8.25],
    [5.35, 9.25],
    [4.75, 9.95],
    [4.05, 10],
    [3.75, 9.5],
  ]
  const u = [0.46, 0.4, 0.34, 0.28, 0.23, 0.19, 0.15]
  for (let M = 0; M < l.length - 1; M++) {
    const [R, P] = l[M]
    const [S, F] = l[M + 1]
    const T = Math.hypot(S - R, F - P)
    c.push([
      cylinder(u[M + 1], u[M], T * 1.2, 8),
      umber,
      transform(
        (R + S) / 2,
        (P + F) / 2,
        0,
        0,
        0,
        Math.atan2(F - P, S - R) - Math.PI / 2
      ),
    ])
    if (M < 4)
      c.push([
        cylinder(u[M + 1] + 0.03, u[M + 1] + 0.03, 0.08, 8),
        linen,
        transform(S, F, 0, 0, 0, Math.atan2(F - P, S - R) - Math.PI / 2),
      ])
  }
  for (const M of [-1, 1]) {
    c.push([sphere(0.42, 10, 8), umber, transform(0.95, 7.4, M * 0.6)])
    c.push([sphere(0.2, 8, 6), colors.red, transform(1.2, 7.5, M * 0.8)])
    c.push([
      sphere(1, 10, 8),
      darkWood,
      transform(-0.15, 6.9, M * 1, 0, M * 0.3, 0, 0.62, 0.85, 0.1),
    ])
  }
  for (let M = 0; M < 6; M++)
    for (const R of [-1, 0, 1]) {
      if (R && M > 3) continue
      c.push([
        cone(0.24 - M * 0.02, 1.45 - M * 0.14, 5),
        R ? bark : darkWood,
        transform(
          -0.55 - M * 0.12,
          7.35 - M * 0.95,
          R * 0.5,
          R * 0.3,
          0,
          Math.PI / 2 + 0.55
        ),
      ])
    }
  const d = new Mesh(mergeParts(c), s)
  d.castShadow = true
  parent.add(d)
  const f = new Shape()
  f.moveTo(-0.7, 0)
  f.lineTo(-0.55, 2.6)
  f.quadraticCurveTo(-1.8, 3.6, -3, 5.6)
  f.quadraticCurveTo(-1.2, 4.6, 0, 4)
  f.quadraticCurveTo(1.2, 4.6, 3, 5.6)
  f.quadraticCurveTo(1.8, 3.6, 0.55, 2.6)
  f.lineTo(0.7, 0)
  f.lineTo(-0.7, 0)
  const g = [
    [
      new ExtrudeGeometry(f, {
        depth: 0.35,
        bevelEnabled: false,
        curveSegments: 8,
      }),
      umber,
      transform(0, 0, -0.17),
    ],
  ]
  for (let M = 0; M < 4; M++)
    g.push([
      cylinder(0.6 - M * 0.04, 0.6 - M * 0.04, 0.14, 8),
      linen,
      transform(0, 0.5 + M * 0.55, 0),
    ])
  for (const M of [-1, 1])
    for (let R = 0; R < 4; R++)
      g.push([
        box(0.06, 1.6, 0.4),
        darkWood,
        transform(
          M * (0.8 + R * 0.55),
          3.8 + R * 0.4,
          0,
          0,
          0,
          M * (0.5 + R * 0.08)
        ),
      ])
  const v = new Mesh(mergeParts(g), s)
  v.castShadow = true
  parent.add(v)
  const y = i.emitter(vector(0, -999, 0), {
    kind: 2,
    size: 3.4,
    rate: 80,
    life: 1.6,
    rise: 5,
    spread: 3,
    drift: vector(),
  })
  y.burst = 0
  y.on = () => (y.burst > 0 ? 1 : 0)
  let m = -99
  const { x: p, y: E } = world.icons.find((icon) => icon.kind === 'serpent')
  const x = -0.4
  animations.push((M, R) => {
    const phase = (R * speed.serpent) / 30
    const P = p + Math.sin(phase) * 30
    const S = E + Math.cos(phase) * 20
    const F = Math.cos(x)
    const T = Math.sin(x)
    a.forEach((K, et) => {
      const nt = et * 9 - ((R * 2.2) % 9)
      const J = P - F * nt
      const st = S - T * nt
      const pt = Math.sin((((R * 2.2) % 9) / 9) * Math.PI) * 0.9
      K.position.set(
        worldX(J),
        sea.y - 3.4 + pt * 2.6 + (et === 0 ? 0.5 : 0),
        worldZ(st)
      )
      K.rotation.set(0, -x, 0)
      K.scale.setScalar(1 - et * 0.12)
    })
    const b = P + F * 9
    const k = S + T * 9
    const _ = Math.max(0, Math.sin(R * 0.21)) ** 0.5
    d.position.set(worldX(b), sea.y - 10 + _ * 9.5, worldZ(k))
    d.rotation.set(0, -x, Math.sin(R * 0.7) * 0.08)
    const D = Math.max(0, Math.sin(R * 0.21 + Math.PI + 0.6)) ** 0.7
    const C = P - F * 34
    const L = S - T * 34
    const V = sea.y - 6.2 + D * 7.2
    v.position.set(worldX(C), V, worldZ(L))
    v.rotation.set(0, -x, Math.sin(R * 1.3) * 0.12)
    if (m > sea.y + 0.2 && V <= sea.y + 0.2) {
      y.p.set(worldX(C), sea.y + 0.4, worldZ(L))
      y.burst = 0.25
    }
    m = V
    y.burst -= M
    n.set(P, S, 0, 0)
  })
  return { head: d, tail: v }
}
const bark = '#5a4e40'
function parade(parent, animations, n, i) {
  if (!n?.people) return
  const s = n.people
  const o = mergeParts([
    [cylinder(0.55, 0.38, 0.7, 12), '#8a6a4c', transform(0, 0, 0)],
    [cylinder(0.57, 0.57, 0.06, 12), '#e6dcc4', transform(0, 0.36, 0)],
    [
      new TorusGeometry(0.5, 0.04, 4, 14),
      darkWood,
      transform(0, 0.05, 0, Math.PI / 2, 0, 0),
    ],
    [
      cylinder(0.03, 0.03, 0.7, 4),
      colors.woodDark,
      transform(-0.22, 0.6, -0.15, 0.5, 0, 0.5),
    ],
    [
      cylinder(0.03, 0.03, 0.7, 4),
      colors.woodDark,
      transform(0.22, 0.6, -0.15, 0.5, 0, -0.5),
    ],
  ])
  const r = (() => {
    const J = []
    J.push([
      cylinder(0.045, 0.05, 6.4, 5),
      colors.woodDark,
      transform(0.3, 3.4, 0.15),
    ])
    J.push([dome(1.45, 0.6, 16), ivory, transform(0.3, 6.5, 0.15)])
    J.push([
      new TorusGeometry(1.45, 0.08, 4, 24),
      colors.red,
      transform(0.3, 6.5, 0.15, Math.PI / 2, 0, 0),
    ])
    for (let st = 0; st < 12; st++) {
      const pt = (st / 12) * tau
      J.push([
        box(0.08, 0.38, 0.08),
        colors.red,
        transform(0.3 + Math.cos(pt) * 1.42, 6.28, 0.15 + Math.sin(pt) * 1.42),
      ])
    }
    addFinial(J, 0.3, 7.05, 0.15, 0.55, colors.gold)
    return mergeParts(J)
  })()
  const a = Object.entries(world.roads)
  const c = new InstancedMesh(
    o,
    inkMaterial(null, { vertexColors: true, hatch: 0.6 }),
    a.length
  )
  const l = new InstancedMesh(
    r,
    inkMaterial(null, { vertexColors: true, hatch: 0.5 }),
    a.length
  )
  for (const J of [c, l]) {
    J.castShadow = true
    J.frustumCulled = false
    parent.add(J)
  }
  const u = new Matrix4()
  const d = new Quaternion()
  const f = new Euler()
  const g = vector(1, 1, 1)
  const v = vector()
  const y = speed.walk
  const m = [
    ['drum', 0, 0],
    ['foot', 2.6, -0.9],
    ['foot', 2.6, 0.9],
    ['foot', 5, -0.9],
    ['foot', 5, 0.9],
    ['ele', 11, 0],
    ['para', 11.5, 2.9],
    ['foot', 17, -0.9],
    ['foot', 17, 0.9],
    ['foot', 19.4, -0.9],
    ['foot', 19.4, 0.9],
  ]
  const p = 19.4
  const E = a.map(([J, st], pt) => {
    const B = [0]
    for (let I = 1; I < st.length; I++)
      B.push(
        B[I - 1] + Math.hypot(st[I][0] - st[I - 1][0], st[I][1] - st[I - 1][1])
      )
    const W = (I) => {
      I = Math.max(0, Math.min(B[B.length - 1], I))
      let ct = 1
      while (ct < B.length - 1 && B[ct] < I) ct++
      const Q = (I - B[ct - 1]) / (B[ct] - B[ct - 1] || 1)
      return [
        st[ct - 1][0] + (st[ct][0] - st[ct - 1][0]) * Q,
        st[ct - 1][1] + (st[ct][1] - st[ct - 1][1]) * Q,
        Math.atan2(st[ct][1] - st[ct - 1][1], st[ct][0] - st[ct - 1][0]),
      ]
    }
    const Y = B[B.length - 1]
    const z = 50 + p
    const G = Y - 40
    const ht = pt % 3 === 1 ? 'royal' : 'war'
    const at = i(ht, 1)
    let ft = 0
    const rt = m.map(([I, ct, Q], lt) => {
      const dt = { type: I, o: ct, side: Q }
      if (I === 'ele') {
        dt.herd = at
        dt.it = at.add({ p: vector(), kind: ht, rate: 5.5, phase: pt * 1.3 })
      } else
        dt.it = s.add({
          p: vector(),
          tunic:
            I === 'drum'
              ? colors.red
              : I === 'para'
                ? ivory
                : lt % 4 < 2
                  ? ivory
                  : '#d9ccad',
          spear: I === 'foot',
          shield:
            I === 'foot'
              ? [colors.red, colors.paper, '#d9ccad'][ft++ % 3]
              : null,
        })
      return dt
    })
    return {
      name: J,
      at: W,
      total: Y,
      lo: z,
      hi: G,
      members: rt,
      ri: pt,
      s: z + ((pt * 0.37 + 0.15) % 1) * Math.max(1, G - z),
      dir: pt % 2 ? -1 : 1,
      moving: true,
    }
  })
  const x = E.find((J) => J.name === 'east') ?? E[0]
  const M = new Herd(parent, 3, cattle)
  const R = (x.lo + x.hi) / 2 + 20
  const [P, S, F] = x.at(R)
  const T = vector(worldX(P), groundHeight(P, S), worldZ(S))
  const b = P - Math.sin(F) * 11
  const k = S + Math.cos(F) * 11
  const _ = vector(worldX(b), groundHeight(b, k), worldZ(k))
  const D = M.add({ p: T, rot: -(F + Math.PI / 2), kind: 'sit' })
  const C = M.add({ p: T, rot: -(F + Math.PI / 2), kind: 'cow', scale: 0.0001 })
  const L = { state: 'sit', t: 0, p: T.clone() }
  x.s = Math.max(x.lo, R - 70)
  x.dir = 1
  const V = () =>
    L.state === 'sit' || L.state === 'rise' || L.p.distanceTo(T) < 2.6
  const K = (J) => {
    if (J !== x || !V()) return false
    const st = J.dir > 0 ? J.s : J.s - p
    const pt = (R - st) * J.dir
    return pt > 0 && pt < 6.5
  }
  const et = (J, st, pt = 1) => {
    J.scale = st ? pt : 0.0001
    M.write(J)
  }
  const nt = (J, st) => {
    const pt = vector().subVectors(J, L.p)
    pt.y = 0
    const B = pt.length()
    if (B < 0.15) return true
    L.p.addScaledVector(pt.normalize(), Math.min(B, 1.3 * st))
    L.p.y = groundHeight(mapX(L.p.x), mapY(L.p.z))
    C.rot = Math.atan2(-pt.z, pt.x)
    return false
  }
  animations.push((J, st) => {
    L.t += J
    if (L.state === 'sit' && L.t > 34) {
      L.state = 'rise'
      L.t = 0
      et(D, false)
      C.p.copy(L.p)
      et(C, true)
    } else if (L.state === 'rise' && L.t > 1.4) {
      L.state = 'leave'
      L.t = 0
      M.rate(C, 5)
    } else if (L.state === 'leave') {
      if (nt(_, J)) {
        L.state = 'graze'
        L.t = 0
        M.rate(C, 0)
      }
    } else if (L.state === 'graze' && L.t > 16) {
      if (R < x.s - p - 14 || R > x.s + 14) {
        L.state = 'back'
        L.t = 0
        M.rate(C, 5)
      }
    } else if (L.state === 'back') {
      if (nt(T, J)) {
        L.state = 'sit'
        L.t = 0
        M.rate(C, 0)
        et(C, false)
        D.rot = -(F + Math.PI / 2)
        et(D, true)
      }
    }
    if (L.state === 'leave' || L.state === 'back' || L.state === 'graze') {
      C.p.copy(L.p)
      M.write(C)
    }
    let pt = 0
    let B = 0
    for (const W of E) {
      const Y = K(W)
      if (!Y) {
        W.s += W.dir * y * J
        if (W.s > W.hi) {
          W.s = W.hi
          W.dir = -1
        }
        if (W.s < W.lo) {
          W.s = W.lo
          W.dir = 1
        }
      }
      W.members.forEach((z, G) => {
        const [ht, at, ft] = W.at(W.s - z.o)
        const rt = W.dir > 0 ? ft : ft + Math.PI
        const O = ht - Math.sin(ft) * z.side
        const I = at + Math.cos(ft) * z.side
        const ct = roadHeight(O, I)
        if (z.type === 'ele') {
          z.it.p.set(worldX(O), ct, worldZ(I))
          z.it.rot = -rt
          if (W.moving !== !Y) z.herd.rate(z.it, Y ? 0 : 5.5)
          z.herd.write(z.it)
          return
        }
        const Q = z.it
        Q.p.set(worldX(O), ct, worldZ(I))
        Q.rot = -rt + Math.PI / 2
        Q.bob = Y ? 0 : Math.abs(Math.sin(st * 7 + G)) * 0.12
        s.write(Q)
        if (z.type === 'drum' || z.type === 'para') {
          f.set(0, Q.rot, 0)
          d.setFromEuler(f)
          if (z.type === 'drum') {
            v.set(0, 1 + (Y ? 0 : Math.abs(Math.sin(st * 9)) * 0.05), 0.62)
              .applyQuaternion(d)
              .add(Q.p)
            c.setMatrixAt(pt++, u.compose(v, d, g))
          } else {
            v.set(0, Q.bob, 0).add(Q.p)
            l.setMatrixAt(B++, u.compose(v, d, g))
          }
        }
      })
      W.moving = !Y
      W.stopped = Y
    }
    c.instanceMatrix.needsUpdate = true
    l.instanceMatrix.needsUpdate = true
  })
  return { cols: E, cow: L, east: x, cowS: R }
}
function buildFolk(parent, animations) {
  const n = []
  n.push([
    new SphereGeometry(1, 16, 6, 0, tau, Math.PI / 2, Math.PI / 2),
    '#8f7a5c',
    transform(0, 0.36, 0, 0, 0, 0, 1, 0.5, 1),
  ])
  for (let y = 1; y <= 2; y++)
    n.push([
      new TorusGeometry(
        Math.sqrt(1 - ((y * 0.15) ** 2 / 0.25) * 0.25) * 0.98,
        0.03,
        3,
        20
      ),
      '#5e4f3e',
      transform(0, 0.36 - y * 0.15, 0, Math.PI / 2, 0, 0),
    ])
  n.push([
    new TorusGeometry(1, 0.08, 4, 20),
    '#5e4f3e',
    transform(0, 0.36, 0, Math.PI / 2, 0, 0),
  ])
  n.push([cylinder(0.93, 0.93, 0.04, 16), '#6b5a48', transform(0, 0.2, 0)])
  addFigure(n, -0.15, 0.2, 0, 0.85, '#d9ccad')
  n.push([
    cylinder(0.035, 0.035, 2, 4),
    colors.woodDark,
    transform(0.35, 0.8, 0.35, 0.9, 0, 0.5),
  ])
  n.push([
    box(0.05, 0.5, 0.24),
    colors.woodDark,
    transform(0.75, 0.15, 1.05, 0.9, 0, 0.5),
  ])
  const i = mergeParts(n)
  const s = (y, m, p) => {
    const E = world.rivers[y]
    if (!E) return null
    const x = E.filter((R) => R[1] >= m && R[1] <= p)
    const M = [0]
    for (let R = 1; R < x.length; R++)
      M.push(
        M[R - 1] + Math.hypot(x[R][0] - x[R - 1][0], x[R][1] - x[R - 1][1])
      )
    return { pts: x, L: M, total: M[M.length - 1] }
  }
  const o = s('millrace', 470, 700)
  const r = s('blot', 770, 950)
  const a = [
    [o, 0.05],
    [o, 0.55],
    [r, 0.25],
    [r, 0.75],
  ].filter(([y]) => y && y.pts.length > 4)
  const c = world.lakes?.[0]
  const l = new InstancedMesh(
    i,
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    a.length + (c ? 1 : 0)
  )
  l.castShadow = true
  l.frustumCulled = false
  parent.add(l)
  const u = new Matrix4()
  const d = new Quaternion()
  const f = new Euler()
  const g = vector()
  const v = vector()
  animations.push((y, m) => {
    a.forEach(([p, E], x) => {
      const M = ((m * 1.5) / p.total + E) % 1
      const R = M * p.total
      let P = 1
      while (P < p.L.length - 1 && p.L[P] < R) P++
      const S = (R - p.L[P - 1]) / (p.L[P] - p.L[P - 1] || 1)
      const F = p.pts[P - 1]
      const T = p.pts[P]
      const b = F[0] + (T[0] - F[0]) * S
      const k = F[1] + (T[1] - F[1]) * S
      const _ = F[3] + (T[3] - F[3]) * S
      const D = Math.atan2(T[1] - F[1], T[0] - F[0])
      const C = Math.sin(m * 0.23 + E * 9) * Math.max(0, _ - 1.1) * 0.8
      const L = b - Math.sin(D) * C
      const V = k + Math.cos(D) * C
      const K = Math.max(F[2] + (T[2] - F[2]) * S, 0.42)
      v.set(worldX(L), K - 0.12 + Math.sin(m * 2.1 + x) * 0.05, worldZ(V))
      f.set(
        Math.sin(m * 1.6 + x) * 0.05,
        m * 0.3 * (x % 2 ? 1 : -1) + E * 6,
        Math.sin(m * 1.3 + x * 2) * 0.05
      )
      d.setFromEuler(f)
      g.setScalar(Math.min(1, M * 25, (1 - M) * 25))
      l.setMatrixAt(x, u.compose(v, d, g))
    })
    if (c) {
      const p = m * 0.05
      v.set(
        worldX(1128 + Math.cos(p) * 9),
        c.level + 0.55 - 0.12 + Math.sin(m * 2) * 0.04,
        worldZ(340 + Math.sin(p) * 6)
      )
      f.set(0, -p + m * 0.15, 0)
      d.setFromEuler(f)
      l.setMatrixAt(a.length, u.compose(v, d, g.setScalar(1)))
    }
    l.instanceMatrix.needsUpdate = true
  })
}
function bath(parent, animations, n, i, s) {
  const o = world.lakes?.[0]
  if (!o) return
  const r = o.level + 0.55
  const a = s('plain', 2)
  const c = a.add({
    p: vector(worldX(1146), r - 1.9, worldZ(352)),
    rot: 2.5,
    kind: 'plain',
    rate: 0,
    phase: 0.4,
  })
  const l = a.add({
    p: vector(worldX(1157), r - 1.8, worldZ(344)),
    rot: 0.9,
    kind: 'plain',
    rate: 0,
    phase: 2.9,
  })
  const u = vector(Math.cos(c.rot), 0, -Math.sin(c.rot))
  const d = i.emitter(
    c.p
      .clone()
      .addScaledVector(u, 2.4)
      .add(vector(0, 4.6, 0)),
    {
      kind: 2,
      size: 2,
      rate: 70,
      life: 1.5,
      rise: 5.5,
      spread: 0.5,
      drift: u.clone().multiplyScalar(-4.2),
      on: () => ((animations.t ?? 0) % 9 < 1.4 ? 1 : 0),
    }
  )
  const f = new Mesh(
    mergeParts(elephant({ kind: 'plain' })),
    inkMaterial(null, { vertexColors: true, hatch: 0.9 })
  )
  f.scale.setScalar(0.92)
  f.position.set(worldX(1131), r - 1, worldZ(355))
  f.rotation.set(1.42, 0.35, 0, 'YXZ')
  f.castShadow = true
  parent.add(f)
  const g = n?.people
  let v = null
  if (g) {
    g.add({
      p: l.p.clone().add(vector(0.2, 3.75, 0)),
      rot: l.rot + Math.PI / 2,
      tunic: ivory,
      scale: 0.9,
    })
    v = g.add({
      p: vector(worldX(1129.5), r - 0.95, worldZ(352.3)),
      rot: 0.2,
      tunic: '#d9ccad',
      scale: 0.95,
    })
  }
  animations.push((y, m) => {
    animations.t = m
    if (v) {
      v.bob = Math.abs(Math.sin(m * 3.2)) * 0.18
      v.rot = 0.2 + Math.sin(m * 1.6) * 0.3
      g.write(v)
    }
  })
  return { spray: d, a: c, b: l }
}
function animateWalker(t, e) {
  const { people: n, walker: i } = e
  const s = world.footprints
  const period = tidePeriod()
  t.push((o, r) => {
    const a = (r / period) % 1
    const l = Math.min(1, a * 1.6) * (s.length - 1)
    const u = Math.min(s.length - 2, Math.floor(l))
    const d = l - u
    const f = s[u][0] + (s[u + 1][0] - s[u][0]) * d
    const g = s[u][1] + (s[u + 1][1] - s[u][1]) * d
    i.p.set(worldX(f), Math.max(groundHeight(f, g), 0), worldZ(g))
    i.rot =
      -Math.atan2(s[u + 1][1] - s[u][1], s[u + 1][0] - s[u][0]) + Math.PI / 2
    i.scale = a < 0.66 ? 1 : 0.0001
    i.bob = Math.abs(Math.sin(r * 6)) * 0.12
    n.write(i)
  })
}
export { buildLife }
