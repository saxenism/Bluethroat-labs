import {
  PlaneGeometry,
  DoubleSide,
  InstancedMesh,
  InstancedBufferAttribute,
  Matrix4,
  Quaternion,
  Euler,
  Color,
  TorusGeometry,
  CylinderGeometry,
  BufferAttribute,
  BufferGeometry,
  ShaderMaterial,
  Points,
  Vector3,
} from 'three'
import { inkMaterial, uniforms, commonGLSL } from './materials'
import {
  colors,
  vector,
  cylinder,
  sphere,
  cone,
  box,
  dome,
  addFinial,
} from './architecture'
import { mergeParts, transform } from './models'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seededRandom } from './world'
class Flags {
  constructor(t, e = 400) {
    const n = new PlaneGeometry(1, 0.62, 8, 3)
    n.translate(0.5, -0.31, 0)
    {
      const o = n.attributes.position
      for (let r = 0; r < o.count; r++) {
        const a = o.getX(r)
        o.setY(r, -0.31 + (o.getY(r) + 0.31) * (1 - 0.82 * a))
      }
    }
    const i = inkMaterial(null, { hatch: 0.6, side: DoubleSide })
    const s = i.clone()
    s.side = DoubleSide
    s.onBeforeCompile = (o) => {
      i.onBeforeCompile(o)
      o.vertexShader = o.vertexShader
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        float ph = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.21;
        float k = position.x;
        transformed.z += (sin(k * 4.2 - uTime * 5.5 + ph) * 0.16 + sin(k * 7.0 - uTime * 8.3 + ph) * 0.05) * k;
        transformed.y += sin(k * 3.0 - uTime * 4.0 + ph) * 0.04 * k;`
        )
        .replace(
          '#include <common>',
          `#include <common>
uniform float uTime;`
        )
      o.uniforms.uTime = uniforms.uTime
    }
    s.customProgramCacheKey = () => 'flag'
    this.mesh = new InstancedMesh(n, s, e)
    this.mesh.count = 0
    this.mesh.castShadow = true
    this.mesh.frustumCulled = false
    this.mesh.instanceColor = new InstancedBufferAttribute(
      new Float32Array(e * 3),
      3
    )
    t.add(this.mesh)
    this.m4 = new Matrix4()
  }
  add(t, e, n, i = colors.red) {
    const s = this.mesh.count++
    this.m4.compose(
      t,
      new Quaternion().setFromEuler(new Euler(0, e, 0)),
      vector(n, n, n)
    )
    this.mesh.setMatrixAt(s, this.m4)
    this.mesh.setColorAt(s, new Color(i))
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor.needsUpdate = true
    return s
  }
}
class Crowd {
  constructor(t, e = 1200) {
    const n = mergeParts([
      [cylinder(0.24, 0.36, 1, 7), '#ffffff', transform(0, 0.95, 0)],
      [cylinder(0.3, 0.3, 0.12, 7), '#ffffff', transform(0, 1.42, 0)],
    ])
    const i = mergeParts([
      [sphere(0.2, 8, 6), '#a08870', transform(0, 1.7, 0)],
      [
        sphere(0.25, 8, 6),
        '#efe6cd',
        transform(0, 1.86, 0, 0, 0, 0, 1, 0.62, 1),
      ],
      [sphere(0.11, 6, 4), '#efe6cd', transform(-0.05, 2, 0)],
      [cylinder(0.08, 0.08, 0.5, 5), colors.ink, transform(-0.12, 0.25, 0)],
      [cylinder(0.08, 0.08, 0.5, 5), colors.ink, transform(0.12, 0.25, 0)],
    ])
    const s = mergeParts([
      [
        cylinder(0.035, 0.035, 3, 4),
        colors.woodDark,
        transform(0.35, 1.5, 0.05),
      ],
      [cone(0.08, 0.3, 4), colors.iron, transform(0.35, 3.1, 0.05)],
    ])
    const o = mergeParts([
      [
        cylinder(0.42, 0.42, 0.08, 10),
        '#ffffff',
        transform(0, 1, 0.36, Math.PI / 2, 0, 0),
      ],
    ])
    const r = (a, c, l) => {
      const u = new InstancedMesh(
        a,
        inkMaterial(null, { vertexColors: true, hatch: c }),
        e
      )
      u.count = 0
      u.castShadow = true
      u.frustumCulled = false
      if (l)
        u.instanceColor = new InstancedBufferAttribute(
          new Float32Array(e * 3).fill(1),
          3
        )
      t.add(u)
      return u
    }
    this.body = r(n, 0.8, true)
    this.fixed = r(i, 0.6, false)
    this.spear = r(s, 0, false)
    this.shield = r(o, 0.6, true)
    this.items = []
    this.m4 = new Matrix4()
    this.q = new Quaternion()
  }
  add({
    p: t,
    rot: e = 0,
    tunic: n = colors.paper,
    spear: i = false,
    shield: s = null,
    scale: o = 1,
  }) {
    const r = {
      p: t.clone(),
      rot: e,
      scale: o,
      i: this.body.count++,
      s: i ? this.spear.count++ : -1,
      h: s ? this.shield.count++ : -1,
      bob: 0,
    }
    this.fixed.count = this.body.count
    this.body.setColorAt(r.i, new Color(n))
    if (r.h >= 0) this.shield.setColorAt(r.h, new Color(s))
    this.items.push(r)
    this.write(r)
    return r
  }
  write(t) {
    this.q.setFromEuler(new Euler(0, t.rot, 0))
    const e = t.bob ? t.p.clone().setY(t.p.y + t.bob) : t.p
    this.m4.compose(e, this.q, vector(t.scale, t.scale, t.scale))
    this.body.setMatrixAt(t.i, this.m4)
    this.fixed.setMatrixAt(t.i, this.m4)
    if (t.s >= 0) this.spear.setMatrixAt(t.s, this.m4)
    if (t.h >= 0) this.shield.setMatrixAt(t.h, this.m4)
  }
  flush() {
    for (const t of [this.body, this.fixed, this.spear, this.shield]) {
      t.instanceMatrix.needsUpdate = true
      if (t.instanceColor) t.instanceColor.needsUpdate = true
    }
  }
}
function elephant({
  kind: t = 'plain',
  color: e = colors.ele,
  dark: n = colors.eleD,
} = {}) {
  const i = []
  const s = (c, l, u, d = [0, 0, 0, 0]) => i.push([c, l, u, d])
  s(sphere(1, 14, 10), e, transform(0.1, 2.85, 0, 0, 0, 0, 2.25, 1.5, 1.42))
  s(
    sphere(1, 12, 8),
    e,
    transform(-1.25, 2.72, 0, 0, 0, 0.15, 1.35, 1.38, 1.36)
  )
  s(sphere(1, 12, 10), e, transform(2.3, 3.45, 0, 0, 0, -0.25, 1.05, 1.2, 0.98))
  for (const c of [-1, 1]) {
    s(sphere(0.52, 10, 8), e, transform(2.12, 4.35, c * 0.36))
    s(sphere(0.1, 6, 4), colors.ink, transform(2.97, 3.72, c * 0.6))
    s(
      sphere(1, 10, 8),
      n,
      transform(1.92, 3.32, c * 0.97, 0, c * 0.28, 0, 0.78, 0.98, 0.1),
      [c, 2.25, 0, 3]
    )
    s(
      cone(0.11, 1.5, 6),
      colors.ivory,
      transform(3.25, 2.36, c * 0.4, c * -0.12, 0, -Math.PI / 2 - 0.25)
    )
  }
  const o = [
    [3, 3.2],
    [3.42, 2.45],
    [3.6, 1.7],
    [3.56, 1],
    [3.42, 0.55],
    [3.66, 0.3],
  ]
  const r = [0.44, 0.35, 0.28, 0.22, 0.18, 0.14]
  for (let c = 0; c < 5; c++) {
    const [l, u] = o[c]
    const [d, f] = o[c + 1]
    const g = Math.hypot(d - l, f - u)
    s(
      cylinder(r[c + 1], r[c], g * 1.18, 8),
      e,
      transform(
        (l + d) / 2,
        (u + f) / 2,
        0,
        0,
        0,
        Math.atan2(f - u, d - l) - Math.PI / 2
      ),
      [0, 3, 3.2, 2]
    )
  }
  for (const [c, l, u] of [
    [1.25, 0.72, 1],
    [1.25, -0.72, -1],
    [-1.45, 0.72, -1],
    [-1.45, -0.72, 1],
  ]) {
    s(cylinder(0.5, 0.45, 2.5, 10), e, transform(c, 1.25, l), [u, c, 2.4, 1])
    s(cylinder(0.52, 0.56, 0.24, 10), n, transform(c, 0.12, l), [u, c, 2.4, 1])
    for (const d of [-0.25, 0, 0.25])
      s(sphere(0.09, 5, 4), colors.ivory, transform(c + 0.5, 0.16, l + d), [
        u,
        c,
        2.4,
        1,
      ])
  }
  s(
    cylinder(0.05, 0.07, 1.7, 5),
    n,
    transform(-2.62, 2.35, 0, 0, 0, -0.25),
    [0, -2.5, 3.1, 4]
  )
  s(sphere(0.14, 6, 4), colors.ink, transform(-2.82, 1.5, 0), [0, -2.5, 3.1, 4])
  const a = () => {
    s(cylinder(0.18, 0.26, 0.75, 7), colors.paper, transform(1.72, 4.68, 0))
    s(sphere(0.17, 8, 6), '#a08870', transform(1.72, 5.2, 0))
    s(
      sphere(0.22, 8, 6),
      '#efe6cd',
      transform(1.72, 5.35, 0, 0, 0, 0, 1, 0.6, 1)
    )
    for (const c of [-1, 1])
      s(
        box(0.16, 0.8, 0.16),
        colors.paper,
        transform(1.82, 4.2, c * 0.5, c * 0.5, 0, 0)
      )
    s(
      cylinder(0.03, 0.03, 1.1, 4),
      colors.woodDark,
      transform(2.05, 4.9, 0.25, 0, 0, -0.9)
    )
  }
  if (t === 'war' || t === 'royal') {
    for (const c of [-1, 1]) {
      s(box(2.5, 1.7, 0.08), colors.red, transform(0.05, 3.45, c * 1.47))
      s(box(2.55, 0.18, 0.1), colors.gold, transform(0.05, 2.62, c * 1.5))
      for (let l = 0; l < 5; l++)
        s(
          sphere(0.09, 5, 4),
          colors.gold,
          transform(-1.05 + l * 0.55, 2.48, c * 1.5)
        )
    }
    s(box(0.12, 1.35, 0.85), colors.gold, transform(3.2, 3.62, 0, 0, 0, 0.3))
    s(sphere(0.16, 6, 4), colors.gold, transform(3.42, 2.95, 0))
    s(box(1.9, 0.45, 1.9), colors.woodDark, transform(-0.15, 4.55, 0))
    for (const c of [-1, 1]) {
      s(box(1.9, 0.75, 0.09), colors.wood, transform(-0.15, 5.15, c * 0.92))
      s(box(0.09, 0.75, 1.9), colors.wood, transform(-0.15 + c * 0.92, 5.15, 0))
    }
    for (const [c, l] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      s(
        box(0.09, 1.5, 0.09),
        colors.woodDark,
        transform(-0.15 + c * 0.85, 5.6, l * 0.85)
      )
    s(box(2.1, 0.12, 2.1), colors.woodDark, transform(-0.15, 6.38, 0))
    s(
      dome(1.1, 0.95, 10),
      t === 'royal' ? colors.red : colors.roofDark,
      transform(-0.15, 6.42, 0)
    )
    addFinial(i, -0.15, 7.3, 0, 0.6, colors.gold)
    a()
  }
  if (t === 'haul') {
    for (const c of [1.15, -1])
      s(
        new TorusGeometry(1.48, 0.09, 4, 18),
        colors.woodDark,
        transform(c, 2.95, 0, 0, Math.PI / 2, 0, 1, 1.02, 1)
      )
    s(box(2.5, 0.12, 0.12), colors.woodDark, transform(0, 3.5, 1.46))
    s(box(2.5, 0.12, 0.12), colors.woodDark, transform(0, 3.5, -1.46))
    s(box(1.7, 0.12, 1.1), colors.red, transform(0, 4.38, 0))
    for (const c of [-1, 1])
      s(
        box(1.7, 1.3, 0.08),
        colors.red,
        transform(0, 3.92, c * 0.98, c * 0.72, 0, 0)
      )
    a()
  }
  return i
}
function cattle({ kind: t = 'cow' } = {}) {
  const e = []
  const n = (r, a, c, l = [0, 0, 0, 0]) => e.push([r, a, c, l])
  const i = t === 'grey' ? '#9c968b' : t === 'bullock' ? '#d9d2c3' : '#ece6d9'
  const o = t === 'sit' ? -0.62 : 0
  n(sphere(1, 12, 8), i, transform(0, 1.22 + o, 0, 0, 0, 0, 1.05, 0.5, 0.46))
  n(
    sphere(0.3, 10, 8),
    i,
    transform(0.5, 1.68 + o, 0, 0, 0, -0.2, 1, 1.15, 0.8)
  )
  n(cylinder(0.2, 0.26, 0.6, 8), i, transform(1.02, 1.45 + o, 0, 0, 0, -1))
  n(
    sphere(1, 10, 8),
    i,
    transform(1.36, 1.38 + o, 0, 0, 0, -0.75, 0.36, 0.17, 0.17)
  )
  n(sphere(0.12, 6, 4), '#4a4339', transform(1.62, 1.12 + o, 0))
  n(box(0.42, 0.42, 0.05), i, transform(1, 1.05 + o, 0, 0, 0, 0.3))
  for (const r of [-1, 1]) {
    n(
      cone(0.055, 0.5, 5),
      t === 'bullock' ? colors.red : '#cfc6b0',
      transform(1.22, 1.78 + o, r * 0.17, r * 0.45, 0, 0.25)
    )
    n(
      box(0.22, 0.06, 0.12),
      i,
      transform(1.18, 1.52 + o, r * 0.2, r * 0.6, 0, 0)
    )
    n(sphere(0.05, 5, 4), '#4a4339', transform(1.5, 1.35 + o, r * 0.12))
  }
  if (t !== 'sit')
    for (const [r, a, c] of [
      [0.62, 0.2, 1],
      [0.62, -0.2, -1],
      [-0.66, 0.2, -1],
      [-0.66, -0.2, 1],
    ]) {
      n(cylinder(0.09, 0.07, 1.02, 6), i, transform(r, 0.5, a), [c, r, 1, 1])
      n(cylinder(0.075, 0.08, 0.1, 6), '#4a4339', transform(r, 0.04, a), [
        c,
        r,
        1,
        1,
      ])
    }
  else
    for (const r of [-1, 1])
      n(box(1.1, 0.16, 0.16), i, transform(0.15, 0.12, r * 0.38))
  n(
    cylinder(0.02, 0.025, 0.95, 4),
    i,
    transform(-1.06, 0.82 + o, 0, 0, 0, -0.12),
    [0, -1, 1.3 + o, 4]
  )
  n(sphere(0.07, 5, 4), '#4a4339', transform(-1.12, 0.34 + o, 0), [
    0,
    -1,
    1.3 + o,
    4,
  ])
  return e
}
function cart({ hood: t = true, load: e = null } = {}) {
  const n = []
  n.push([box(3.4, 0.22, 1.7), colors.wood, transform(0, 1.3, 0)])
  for (const i of [-1, 1]) {
    n.push([
      new TorusGeometry(0.95, 0.09, 5, 18),
      colors.woodDark,
      transform(-0.2, 0.98, i * 1),
    ])
    for (let s = 0; s < 6; s++)
      n.push([
        box(0.06, 1.9, 0.06),
        colors.woodDark,
        transform(-0.2, 0.98, i * 1, 0, 0, (s * Math.PI) / 6),
      ])
    n.push([box(3.4, 0.4, 0.07), colors.woodDark, transform(0, 1.6, i * 0.84)])
  }
  n.push([
    cylinder(0.09, 0.09, 2.3, 5),
    colors.woodDark,
    transform(-0.2, 0.98, 0, Math.PI / 2, 0, 0),
  ])
  n.push([
    box(3.2, 0.1, 0.1),
    colors.woodDark,
    transform(2.9, 1.1, 0, 0, 0, -0.1),
  ])
  n.push([box(0.1, 0.1, 1.5), colors.woodDark, transform(4.3, 1.25, 0)])
  if (t) {
    const i = new CylinderGeometry(
      0.92,
      0.92,
      2.4,
      12,
      1,
      true,
      -Math.PI / 2,
      Math.PI
    )
    i.rotateZ(Math.PI / 2)
    n.push([i, colors.thatch, transform(-0.3, 1.42, 0, 0, 0, 0, 1, 1.15, 1)])
  }
  if (e === 'stone') {
    n.push([box(1.4, 1, 1.2), colors.granite, transform(0.4, 1.9, 0)])
    n.push([
      box(1, 0.8, 1),
      colors.granite2,
      transform(-0.9, 1.8, 0.1, 0, 0.3, 0),
    ])
  }
  if (e === 'sacks')
    for (let i = 0; i < 5; i++)
      n.push([
        sphere(0.42, 8, 6),
        '#d9ccad',
        transform(
          -1 + i * 0.5,
          1.75 + (i % 2) * 0.25,
          i % 2 ? 0.3 : -0.3,
          0,
          0,
          0,
          1.2,
          0.7,
          0.8
        ),
      ])
  return n
}
function animalModel(t = 'bullock') {
  const e = []
  for (const n of [-1, 1])
    for (const [i, s, o] of cattle({ kind: t }))
      e.push([i, s, transform(3.45, 0, n * 0.48).multiply(o)])
  return e
}
function animalParts(t) {
  const e = t.map(([n, i, s, o]) => {
    const r = n.index ? n.toNonIndexed() : n.clone()
    for (const d of Object.keys(r.attributes))
      if (d !== 'position' && d !== 'normal') r.deleteAttribute(d)
    if (s) r.applyMatrix4(s)
    if (!r.attributes.normal) r.computeVertexNormals()
    const a = r.attributes.position.count
    const c = new Color(i)
    const l = new Float32Array(a * 3)
    const u = new Float32Array(a * 4)
    for (let d = 0; d < a; d++) {
      l.set([c.r, c.g, c.b], d * 3)
      u.set(o || [0, 0, 0, 0], d * 4)
    }
    r.setAttribute('color', new BufferAttribute(l, 3))
    r.setAttribute('aAnim', new BufferAttribute(u, 4))
    return r
  })
  return mergeGeometries(e)
}
let animalCache = null
function buildAnimalCache() {
  if (animalCache) return animalCache
  const t = inkMaterial(null, { vertexColors: true, hatch: 0.9 })
  const e = t.clone()
  e.onBeforeCompile = (n) => {
    t.onBeforeCompile(n)
    n.uniforms.uTime = uniforms.uTime
    n.vertexShader = n.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 aAnim;
attribute vec2 aWalk;
uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          float rate = aWalk.y, ph = aWalk.x;
          float walking = step(0.001, rate);
          float t = uTime * rate + ph;
          vec2 piv = aAnim.yz;
          if (aAnim.w > 0.5 && aAnim.w < 1.5) {            // legs swing from the hip
            float th = sin(t) * 0.3 * aAnim.x * walking;
            vec2 q = transformed.xy - piv; float c = cos(th), s = sin(th);
            transformed.xy = piv + vec2(q.x * c - q.y * s, q.x * s + q.y * c);
          } else if (aAnim.w > 1.5 && aAnim.w < 2.5) {     // the trunk sways and curls, even at rest
            float th = sin(uTime * 1.1 + ph * 3.0) * 0.13 + sin(uTime * 2.3 + ph) * 0.05;
            vec2 q = transformed.xy - piv; float c = cos(th), s = sin(th);
            transformed.xy = piv + vec2(q.x * c - q.y * s, q.x * s + q.y * c);
            transformed.z += sin(uTime * 0.8 + ph * 2.0) * 0.12 * (piv.y - transformed.y);
          } else if (aAnim.w > 2.5 && aAnim.w < 3.5) {     // ears fan now and then
            float f = pow(0.5 + 0.5 * sin(uTime * 1.7 + ph * 5.0), 3.0);
            transformed.z += aAnim.x * f * 0.55 * max(0.0, piv.x - transformed.x);
          } else if (aAnim.w > 3.5) {                       // the tail swishes
            transformed.z += sin(uTime * 2.1 + ph * 4.0) * 0.35 * (piv.y - transformed.y);
          }
          if (aAnim.w < 0.5 || aAnim.w > 1.5) transformed.y += walking * (0.5 + 0.5 * sin(t * 2.0)) * 0.07;
        }`
      )
  }
  e.customProgramCacheKey = () => 'herd'
  return (animalCache = e)
}
class Herd {
  constructor(t, e = 40, n = elephant) {
    this.scene = t
    this.max = e
    this.partsFn = n
    this.kinds = {}
    this.items = []
    this.m4 = new Matrix4()
    this.q = new Quaternion()
  }
  mesh(t) {
    if (this.kinds[t]) return this.kinds[t]
    const e = animalParts(this.partsFn({ kind: t }))
    const n = new Float32Array(this.max * 2)
    e.setAttribute('aWalk', new InstancedBufferAttribute(n, 2))
    const i = new InstancedMesh(e, buildAnimalCache(), this.max)
    i.count = 0
    i.castShadow = true
    i.receiveShadow = true
    i.frustumCulled = false
    this.scene.add(i)
    return (this.kinds[t] = { im: i, walk: n })
  }
  add({
    p: t,
    rot: e = 0,
    scale: n = this.partsFn === elephant ? 0.92 : 1,
    kind: i = this.partsFn === elephant ? 'plain' : 'cow',
    rate: s = 0,
    phase: o = this.items.length * 1.7,
  }) {
    const r = this.mesh(i)
    const a = {
      p: t.clone(),
      rot: e,
      scale: n,
      kind: i,
      K: r,
      i: r.im.count++,
      bob: 0,
    }
    r.walk[a.i * 2] = o
    r.walk[a.i * 2 + 1] = s
    r.im.geometry.attributes.aWalk.needsUpdate = true
    this.items.push(a)
    this.write(a)
    return a
  }
  rate(t, e) {
    t.K.walk[t.i * 2 + 1] = e
    t.K.im.geometry.attributes.aWalk.needsUpdate = true
  }
  write(t) {
    this.q.setFromEuler(new Euler(0, t.rot, t.pitch || 0, 'YZX'))
    this.m4.compose(
      t.bob ? t.p.clone().setY(t.p.y + t.bob) : t.p,
      this.q,
      vector(t.scale, t.scale, t.scale)
    )
    t.K.im.setMatrixAt(t.i, this.m4)
    t.K.im.instanceMatrix.needsUpdate = true
  }
}
class Particles {
  constructor(t, e = 1400) {
    this.max = e
    const n = new BufferGeometry()
    this.pos = new Float32Array(e * 3)
    this.data = new Float32Array(e * 4)
    n.setAttribute('position', new BufferAttribute(this.pos, 3))
    n.setAttribute('aData', new BufferAttribute(this.data, 4))
    this.geo = n
    this.mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: uniforms.uTime,
        uInk: uniforms.uInk,
        uPaper: uniforms.uPaper,
        uRed: uniforms.uRed,
        uPx: uniforms.uPx,
        uCamDist: uniforms.uCamDist,
        uMapSize: uniforms.uMapSize,
        uFog: uniforms.uFog,
        uBg: uniforms.uBg,
        uSea: uniforms.uSea,
        uRedB: uniforms.uRedB,
        uWaveAxis: uniforms.uWaveAxis,
        uScale: { value: 800 },
      },
      vertexShader: `
        attribute vec4 aData; varying vec4 vD; varying vec3 vW; uniform float uScale; uniform float uPx;
        void main() {
          vD = aData;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vW = (modelMatrix * vec4(position, 1.0)).xyz;
          float t = aData.x / max(aData.y, 1e-3);
          float grow = aData.w > 0.5 && aData.w < 1.5 ? (1.0 - t * 0.6) : (0.45 + t * 1.1);
          gl_PointSize = aData.z * grow * uScale / -mv.z;
          if (aData.y <= 0.0) gl_PointSize = 0.0;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec4 vD; varying vec3 vW;
        ${commonGLSL}
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0;
          float r = length(q);
          if (r > 1.0) discard;
          float t = vD.x / max(vD.y, 1e-3);
          float fade = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.55, 1.0, t));
          vec3 col; float a;
          if (vD.w > 0.5 && vD.w < 1.5) {        // flame
            col = mix(vec3(0.98, 0.86, 0.52), uRed, smoothstep(0.1, 0.9, r + t * 0.5));
            a = (1.0 - smoothstep(0.55, 1.0, r)) * fade;
          } else {                                 // smoke / mist: soft paper with a few engraved strokes underneath
            float lower = smoothstep(0.1, 0.9, -q.y) * step(0.62, fract((gl_FragCoord.x * 0.5 + gl_FragCoord.y) / (3.4 * uPx)));
            vec3 smoke = mix(uPaper * 0.86, vec3(0.6, 0.47, 0.33), 0.12);
            col = mix(vD.w > 1.5 ? uPaper * 0.985 : smoke, uInk, lower * (vD.w > 1.5 ? 0.12 : 0.3));
            float soft = 1.0 - smoothstep(0.3, 1.0, r);
            float edge = smoothstep(0.82, 0.9, r) * (1.0 - smoothstep(0.9, 1.0, r)) * step(q.y, 0.2) * (vD.w > 1.5 ? 0.0 : 1.0);
            col = mix(col, uInk, edge * 0.35);
            a = max(soft, edge) * fade * (vD.w > 1.5 ? 0.32 : 0.62);
          }
          float fg = eastFog(vW.xz + (uMapSize * 0.5), vW.y);
          gl_FragColor = vec4(mix(col, uPaper, fg), a * (1.0 - fg * 0.6));
        }`,
    })
    this.points = new Points(n, this.mat)
    this.points.frustumCulled = false
    this.points.renderOrder = 8
    t.add(this.points)
    this.emitters = []
    this.next = 0
    this.vel = new Float32Array(e * 3)
    this.r = seededRandom(5)
  }
  emitter(
    t,
    {
      rate: e = 3,
      kind: n = 0,
      size: i = 3,
      life: s = 6,
      rise: o = 2.2,
      spread: r = 0.6,
      drift: a = new Vector3(0.9, 0, 0.3),
      on: c = () => 1,
    } = {}
  ) {
    const l = {
      p: t.clone(),
      rate: e,
      kind: n,
      size: i,
      life: s,
      rise: o,
      spread: r,
      drift: a,
      acc: 0,
      on: c,
    }
    this.emitters.push(l)
    return l
  }
  update(t, e) {
    this.mat.uniforms.uScale.value = e
    const { pos: n, data: i, vel: s, r: o } = this
    for (const r of this.emitters) {
      const a = r.on()
      if (a <= 0) continue
      r.acc += t * r.rate * a
      while (r.acc >= 1) {
        r.acc -= 1
        const c = this.next
        this.next = (this.next + 1) % this.max
        n[c * 3] = r.p.x + (o() - 0.5) * r.spread
        n[c * 3 + 1] = r.p.y
        n[c * 3 + 2] = r.p.z + (o() - 0.5) * r.spread
        i[c * 4] = 0
        i[c * 4 + 1] = r.life * (0.75 + o() * 0.5)
        i[c * 4 + 2] =
          r.size * (0.7 + o() * 0.6) * (r.kind === 1 ? Math.max(0.4, a) : 1)
        i[c * 4 + 3] = r.kind
        s[c * 3] = r.drift.x + (o() - 0.5) * 0.6
        s[c * 3 + 1] = r.rise * (0.8 + o() * 0.4)
        s[c * 3 + 2] = r.drift.z + (o() - 0.5) * 0.6
      }
    }
    for (let r = 0; r < this.max; r++) {
      if (i[r * 4 + 1] <= 0) continue
      i[r * 4] += t
      if (i[r * 4] >= i[r * 4 + 1]) {
        i[r * 4 + 1] = 0
        continue
      }
      n[r * 3] += s[r * 3] * t
      n[r * 3 + 1] += s[r * 3 + 1] * t
      n[r * 3 + 2] += s[r * 3 + 2] * t
    }
    this.geo.attributes.position.needsUpdate = true
    this.geo.attributes.aData.needsUpdate = true
  }
}
export { cattle, cart, Herd, animalModel, elephant, Flags, Crowd, Particles }
export function clearAnimals() {
  animalCache = null
}
