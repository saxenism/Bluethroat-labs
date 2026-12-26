import { speed } from './motion'
import {
  Vector3,
  CylinderGeometry,
  Quaternion,
  Color,
  BufferAttribute,
  FrontSide,
  MeshDepthMaterial,
  RGBADepthPacking,
  Matrix3,
  BufferGeometry,
  Mesh,
  Euler,
  Matrix4,
  InstancedMesh,
  InstancedBufferAttribute,
  BoxGeometry,
  TorusGeometry,
  SphereGeometry,
  Group,
  MathUtils,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inkMaterial } from './materials'
import {
  mergeParts,
  transform,
  nearSite,
  simplifyParts,
  depthMaterial,
} from './models'
import {
  worldX,
  groundHeight,
  roadHeight,
  worldZ,
  seededRandom,
  world,
  shoreDistance,
  sampleLayer,
  sampleHeight,
  insidePolygon,
} from './world'
import { cylinder, sphere, cone, box, hipRoof, colors } from './architecture'
import { cart, Herd, cattle } from './actors'
import { clearings, parcelUses, cropTypes, groves, fieldPoints } from './flora'
import { polygonGeometry, combineGeometry, overlayMaterial } from './overlays'
const tau = Math.PI * 2
const wheat = '#d8ccae'
const linen = '#e2d8bf'
const tan = '#cdb994'
const soil = '#bba783'
const straw = '#b39c72'
const khaki = '#c9b48a'
const thatch = '#a18a64'
const wood = '#86694c'
const darkWood = '#5f4c3a'
const stone = '#d6ccb4'
const sand = '#c4b89c'
const ink = '#3e352c'
const black = '#2c2822'
const earth = '#9c8068'
const bark = '#7d6552'
const clay = '#8a6c55'
const umber = '#2f2924'
const white = '#f7f2e6'
const cream = '#e8dec4'
const olive = '#77745a'
const iron = '#5a5047'
const grass = '#a59a74'
const peat = '#5c4a3a'
const charcoal = '#4f4842'
function rod(t, e, n, i = n, s = 5) {
  const o = new Vector3(e[0] - t[0], e[1] - t[1], e[2] - t[2])
  const r = o.length()
  const a = new CylinderGeometry(i, n, r, s, 1)
  a.applyQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), o.normalize())
  )
  a.translate((t[0] + e[0]) / 2, (t[1] + e[1]) / 2, (t[2] + e[2]) / 2)
  return a
}
function mergeFarmParts(t) {
  const e = t.map(([n, i, s, o]) => {
    const r = n.index ? n.toNonIndexed() : n.clone()
    for (const d of Object.keys(r.attributes))
      if (d !== 'position' && d !== 'normal') r.deleteAttribute(d)
    if (s) r.applyMatrix4(s)
    if (!r.attributes.normal) r.computeVertexNormals()
    const a = r.attributes.position.count
    const c = new Color(i)
    const l = new Float32Array(a * 3)
    const u = new Float32Array(a).fill(o ? 1 : 0)
    for (let d = 0; d < a; d++) {
      l[d * 3] = c.r
      l[d * 3 + 1] = c.g
      l[d * 3 + 2] = c.b
    }
    r.setAttribute('color', new BufferAttribute(l, 3))
    r.setAttribute('aTint', new BufferAttribute(u, 1))
    return r
  })
  return mergeGeometries(e)
}
const farmGLSL = (t, e) => `#include <begin_vertex>
        vec3 ipos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        transformed *= 1.0 - smoothstep(${t.toFixed(1)}, ${e.toFixed(1)}, distance(ipos, cameraPosition));`
let farmMaterials = {}
function farmMaterial(t, e) {
  const n = t + '_' + e
  if (farmMaterials[n]) return farmMaterials[n]
  const i = inkMaterial(null, { vertexColors: true, hatch: 0.7 })
  const s = i.clone()
  s.onBeforeCompile = (o) => {
    i.onBeforeCompile(o)
    o.vertexShader = o.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aTint;`
      )
      .replace(
        '#include <color_vertex>',
        `vColor = vec3(1.0);
 vColor *= color;
 vColor *= mix(vec3(1.0), instanceColor, aTint);`
      )
      .replace('#include <begin_vertex>', farmGLSL(t, e))
  }
  s.customProgramCacheKey = () => 'folk' + n
  return (farmMaterials[n] = s)
}
let farmDepth = {}
function cropMaterial(t, e, n = 0.8, i = FrontSide) {
  const s = [t, e, n, i].join('_')
  if (farmDepth[s]) return farmDepth[s]
  const o = inkMaterial(null, { vertexColors: true, hatch: n, side: i })
  const r = o.clone()
  r.onBeforeCompile = (a) => {
    o.onBeforeCompile(a)
    a.vertexShader = a.vertexShader.replace(
      '#include <begin_vertex>',
      farmGLSL(t, e)
    )
  }
  r.customProgramCacheKey = () => 'fgrow' + s
  return (farmDepth[s] = r)
}
function anchoredCropMaterials(t, e) {
  const n = inkMaterial(null, { vertexColors: true, hatch: 0.8 })
  const i = n.clone()
  const s = `#include <begin_vertex>
        transformed = aAnchor + (transformed - aAnchor) * (1.0 - smoothstep(${t.toFixed(1)}, ${e.toFixed(1)}, distance(aAnchor, cameraPosition)));`
  i.onBeforeCompile = (r) => {
    n.onBeforeCompile(r)
    r.vertexShader = r.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 aAnchor;`
      )
      .replace('#include <begin_vertex>', s)
  }
  i.customProgramCacheKey = () => 'fanchor' + t + '_' + e
  const o = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  o.onBeforeCompile = (r) => {
    r.vertexShader = r.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 aAnchor;`
      )
      .replace('#include <begin_vertex>', s)
  }
  o.customProgramCacheKey = () => 'fanchord' + t + '_' + e
  return [i, o]
}
function meshParts(t) {
  const e = mergeParts(t)
  return {
    pos: e.attributes.position.array,
    nor: e.attributes.normal.array,
    col: e.attributes.color.array,
    n: e.attributes.position.count,
  }
}
class FarmBatch {
  constructor() {
    this.list = []
  }
  add(t, e) {
    this.list.push([t, e.clone()])
  }
  build(t, { anchors: e = false, depth: n = null, shadow: i = true } = {}) {
    let s = 0
    for (const [v] of this.list) s += v.n
    const o = new Float32Array(s * 3)
    const r = new Float32Array(s * 3)
    const a = new Float32Array(s * 3)
    const c = e ? new Float32Array(s * 3) : null
    const l = new Vector3()
    const u = new Matrix3()
    let d = 0
    for (const [v, y] of this.list) {
      u.getNormalMatrix(y)
      const m = y.elements[12]
      const p = y.elements[13]
      const E = y.elements[14]
      for (let x = 0; x < v.n; x++, d++) {
        l.fromArray(v.pos, x * 3).applyMatrix4(y)
        o[d * 3] = l.x
        o[d * 3 + 1] = l.y
        o[d * 3 + 2] = l.z
        l.fromArray(v.nor, x * 3)
          .applyMatrix3(u)
          .normalize()
        r[d * 3] = l.x
        r[d * 3 + 1] = l.y
        r[d * 3 + 2] = l.z
        a[d * 3] = v.col[x * 3]
        a[d * 3 + 1] = v.col[x * 3 + 1]
        a[d * 3 + 2] = v.col[x * 3 + 2]
        if (c) {
          c[d * 3] = m
          c[d * 3 + 1] = p
          c[d * 3 + 2] = E
        }
      }
    }
    const f = new BufferGeometry()
    f.setAttribute('position', new BufferAttribute(o, 3))
    f.setAttribute('normal', new BufferAttribute(r, 3))
    f.setAttribute('color', new BufferAttribute(a, 3))
    if (c) f.setAttribute('aAnchor', new BufferAttribute(c, 3))
    f.computeBoundingSphere()
    const g = new Mesh(f, t)
    g.castShadow = i
    g.receiveShadow = true
    if (n) g.customDepthMaterial = n
    g.userData.tris = s / 3
    return g
  }
}
const rotation = new Euler()
const quaternion = new Quaternion()
const position = new Vector3()
const matrix = new Matrix4()
class FarmInstances {
  constructor(
    t,
    e,
    {
      colors: n = false,
      depth: i = null,
      shadow: s = true,
      moving: o = false,
    } = {}
  ) {
    this.geo = t
    this.mat = e
    this.colors = n
    this.depth = i
    this.shadow = s
    this.moving = o
    this.items = []
  }
  add(t, e = 0, n = 1, i = null) {
    const s = {
      p: t.clone(),
      rot: e,
      s: n,
      pitch: 0,
      roll: 0,
      color: i,
      i: this.items.length,
    }
    this.items.push(s)
    return s
  }
  build(t) {
    const e = Math.max(1, this.items.length)
    const n = new InstancedMesh(this.geo, this.mat, e)
    n.count = this.items.length
    if (this.colors) {
      n.instanceColor = new InstancedBufferAttribute(
        new Float32Array(e * 3).fill(1),
        3
      )
      const i = new Color()
      for (const s of this.items) if (s.color) n.setColorAt(s.i, i.set(s.color))
    }
    this.im = n
    for (const i of this.items) this.write(i)
    n.castShadow = this.shadow
    n.receiveShadow = true
    if (this.depth) n.customDepthMaterial = this.depth
    if (this.moving) n.frustumCulled = false
    else n.computeBoundingSphere()
    t.add(n)
    return this
  }
  write(t) {
    if (t.quat) quaternion.copy(t.quat)
    else
      quaternion.setFromEuler(
        rotation.set(t.roll || 0, t.rot, t.pitch || 0, 'YZX')
      )
    position.set(t.s, t.sy ?? t.s, t.sz ?? t.s)
    matrix.compose(t.p, quaternion, position)
    this.im.setMatrixAt(t.i, matrix)
  }
  dirty() {
    if (this.im) this.im.instanceMatrix.needsUpdate = true
  }
}
class FarmAnimation {
  constructor(t, e = true) {
    this.p = e ? [...t, t[0]] : t.slice()
    this.c = [0]
    for (let n = 1; n < this.p.length; n++)
      this.c.push(
        this.c[n - 1] +
          Math.hypot(
            this.p[n][0] - this.p[n - 1][0],
            this.p[n][1] - this.p[n - 1][1]
          )
      )
    this.L = this.c[this.c.length - 1]
  }
  at(t) {
    const e = this.L
    t = ((t % e) + e) % e
    let n = 0
    let i = this.c.length - 1
    while (i - n > 1) {
      const a = (n + i) >> 1
      if (this.c[a] <= t) n = a
      else i = a
    }
    const s = this.p[n]
    const o = this.p[i]
    const r = (t - this.c[n]) / Math.max(0.000001, this.c[i] - this.c[n])
    return [s[0] + (o[0] - s[0]) * r, s[1] + (o[1] - s[1]) * r]
  }
  head(t, e = 1.1) {
    const n = this.at(t - e)
    const i = this.at(t + e)
    return Math.atan2(i[1] - n[1], i[0] - n[0])
  }
}
function groundPatch(t, e = 2, n = true) {
  let i = t
  for (let s = 0; s < e; s++) {
    const o = []
    const r = i.length
    for (let a = 0; a < (n ? r : r - 1); a++) {
      const c = i[a]
      const l = i[(a + 1) % r]
      o.push(
        [c[0] * 0.75 + l[0] * 0.25, c[1] * 0.75 + l[1] * 0.25],
        [c[0] * 0.25 + l[0] * 0.75, c[1] * 0.25 + l[1] * 0.75]
      )
    }
    if (!n) {
      o.unshift(i[0])
      o.push(i[r - 1])
    }
    i = o
  }
  return i
}
const groundPoint = (t, e, n = 0) =>
  new Vector3(worldX(t), groundHeight(t, e) + n, worldZ(e))
const groundTransform = (t, e, n = 0, i = 1, s = 0) =>
  new Matrix4().compose(
    groundPoint(t, e, s),
    new Quaternion().setFromEuler(new Euler(0, -n, 0)),
    new Vector3(i, i, i)
  )
const segment = (t, e, n, i, s) => [
  t + Math.cos(n) * i - Math.sin(n) * s,
  e + Math.sin(n) * i + Math.cos(n) * s,
]
const farmModels = {
  bent() {
    const t = []
    for (const e of [-1, 1])
      t.push([
        rod([-0.05, 0, e * 0.14], [-0.03, 0.86, e * 0.11], 0.07, 0.075, 5),
        clay,
        null,
        0,
      ])
    t.push([cylinder(0.2, 0.33, 0.62, 7), white, transform(-0.05, 0.62, 0), 1])
    t.push([
      sphere(0.25, 7, 5),
      white,
      transform(-0.03, 0.95, 0, 0, 0, 0, 1, 0.8, 1.05),
      1,
    ])
    t.push([
      rod([-0.02, 0.95, 0], [0.55, 1.22, 0], 0.2, 0.16, 7),
      white,
      null,
      1,
    ])
    t.push([
      new BoxGeometry(0.62, 0.05, 0.4),
      white,
      transform(0.25, 1.17, 0, 0, 0, 0.44),
      1,
    ])
    t.push([sphere(0.17, 7, 5), clay, transform(0.7, 1.2, 0)])
    t.push([sphere(0.1, 6, 4), umber, transform(0.6, 1.34, 0)])
    for (const e of [-1, 1])
      t.push([
        rod([0.5, 1.16, e * 0.18], [0.66, 0.46, e * 0.14], 0.05, 0.045, 4),
        clay,
        null,
        0,
      ])
    t.push([
      cone(0.09, 0.26, 5),
      olive,
      transform(0.68, 0.36, 0.15, Math.PI, 0, 0),
    ])
    t.push([
      box(0.2, 0.03, 0.04),
      iron,
      transform(0.72, 0.44, -0.15, 0, 0, 0.5),
    ])
    return t
  },
  sit() {
    const t = []
    for (const e of [-1, 1]) {
      t.push([
        rod([0, 0.47, e * 0.12], [0.5, 0.47, e * 0.12], 0.085, 0.08, 5),
        white,
        null,
        1,
      ])
      t.push([
        rod([0.5, 0.47, e * 0.12], [0.5, 0.02, e * 0.12], 0.065, 0.06, 5),
        clay,
        null,
        0,
      ])
    }
    t.push([
      sphere(0.23, 7, 5),
      white,
      transform(0, 0.5, 0, 0, 0, 0, 1, 0.7, 1.05),
      1,
    ])
    t.push([cylinder(0.19, 0.23, 0.6, 7), white, transform(-0.02, 0.84, 0), 1])
    t.push([sphere(0.17, 7, 5), clay, transform(0, 1.3, 0)])
    t.push([
      sphere(0.2, 7, 5),
      '#efe6cd',
      transform(-0.02, 1.43, 0, 0, 0, 0, 1, 0.6, 1),
    ])
    for (const e of [-1, 1])
      t.push([
        rod([0, 1.08, e * 0.22], [0.36, 0.74, e * 0.2], 0.05, 0.045, 4),
        clay,
        null,
        0,
      ])
    return t
  },
  climb() {
    const t = []
    t.push([rod([0, 0.62, 0], [0.12, 1.28, 0], 0.17, 0.19, 7), clay, null, 0])
    t.push([cylinder(0.21, 0.23, 0.26, 7), white, transform(-0.01, 0.62, 0), 1])
    for (const e of [-1, 1]) {
      t.push([
        rod([0, 0.56, e * 0.13], [0.3, 0.82, e * 0.2], 0.075, 0.07, 5),
        clay,
        null,
        0,
      ])
      t.push([
        rod([0.3, 0.82, e * 0.2], [0.3, 0.34, e * 0.16], 0.065, 0.06, 5),
        clay,
        null,
        0,
      ])
      t.push([
        rod([0.1, 1.22, e * 0.2], [0.3, 1.46, e * 0.14], 0.05, 0.045, 4),
        clay,
        null,
        0,
      ])
    }
    t.push([sphere(0.16, 7, 5), clay, transform(0.12, 1.47, 0)])
    t.push([
      sphere(0.18, 7, 5),
      '#efe6cd',
      transform(0.1, 1.58, 0, 0, 0, 0, 1, 0.55, 1),
    ])
    t.push([box(0.22, 0.32, 0.22), darkWood, transform(-0.24, 0.66, 0)])
    t.push([
      new TorusGeometry(0.42, 0.03, 4, 12),
      '#8a7a62',
      transform(0.34, 0.36, 0, Math.PI / 2, 0, 0),
    ])
    return t
  },
  pot() {
    const t = []
    t.push([cylinder(0.21, 0.32, 1.02, 7), white, transform(0, 0.53, 0), 1])
    t.push([cylinder(0.18, 0.21, 0.52, 7), white, transform(0, 1.28, 0), 1])
    t.push([sphere(0.17, 7, 5), clay, transform(0, 1.7, 0)])
    t.push([sphere(0.1, 6, 4), umber, transform(-0.14, 1.74, 0)])
    t.push([
      sphere(0.25, 8, 6),
      earth,
      transform(0, 2.03, 0, 0, 0, 0, 1, 0.82, 1),
    ])
    t.push([cylinder(0.1, 0.13, 0.12, 7), bark, transform(0, 2.25, 0)])
    t.push([
      rod([0, 1.5, 0.21], [0.03, 2, 0.21], 0.05, 0.045, 4),
      clay,
      null,
      0,
    ])
    t.push([
      rod([0, 1.48, -0.21], [0.12, 1.06, -0.28], 0.05, 0.045, 4),
      clay,
      null,
      0,
    ])
    t.push([
      sphere(0.21, 8, 6),
      '#b9a27c',
      transform(0.1, 1.05, -0.33, 0, 0, 0, 1, 0.9, 1),
    ])
    return t
  },
  winnow() {
    const t = []
    t.push([cylinder(0.21, 0.32, 1.02, 7), white, transform(0, 0.53, 0), 1])
    t.push([cylinder(0.18, 0.21, 0.52, 7), white, transform(0, 1.28, 0), 1])
    t.push([sphere(0.17, 7, 5), clay, transform(0.02, 1.7, 0)])
    t.push([sphere(0.1, 6, 4), umber, transform(-0.12, 1.74, 0)])
    for (const e of [-1, 1])
      t.push([
        rod([0, 1.48, e * 0.21], [0.42, 1.62, e * 0.26], 0.05, 0.045, 4),
        clay,
        null,
        0,
      ])
    t.push([box(0.7, 0.06, 0.62), khaki, transform(0.62, 1.64, 0, 0, 0, -0.3)])
    t.push([box(0.08, 0.16, 0.62), khaki, transform(0.3, 1.72, 0, 0, 0, -0.3)])
    return t
  },
  pole() {
    const t = []
    for (const e of [-1, 1])
      t.push([cylinder(0.08, 0.08, 0.5, 5), ink, transform(0, 0.25, e * 0.12)])
    t.push([cylinder(0.24, 0.36, 1, 7), white, transform(0, 0.95, 0), 1])
    t.push([sphere(0.2, 7, 5), clay, transform(0, 1.7, 0)])
    t.push([
      sphere(0.25, 7, 5),
      '#efe6cd',
      transform(0, 1.86, 0, 0, 0, 0, 1, 0.62, 1),
    ])
    t.push([box(2.5, 0.07, 0.07), wood, transform(0, 1.56, 0.2, 0, 0, 0.06)])
    for (const e of [-1, 1]) {
      t.push([
        rod(
          [e * 1.15, 1.56 + e * 0.07, 0.2],
          [e * 1.15, 1, 0.2],
          0.012,
          0.012,
          3
        ),
        ink,
        null,
        0,
      ])
      t.push([
        cylinder(0.24, 0.3, 0.55, 7),
        olive,
        transform(e * 1.15, 0.75, 0.2),
        0,
      ])
      t.push([cone(0.26, 0.4, 7), '#8f8b6a', transform(e * 1.15, 1.15, 0.2), 0])
    }
    return t
  },
}
function ploughModel() {
  const t = []
  t.push([box(0.22, 0.22, 1.8), wood, transform(0.95, 1.5, 0)])
  t.push([rod([0.95, 1.45, 0], [-2.45, 0.42, 0], 0.06), wood])
  t.push([rod([-2.45, 0.42, 0], [-2.3, 0.04, 0], 0.07), darkWood])
  t.push([
    cone(0.1, 0.55, 4),
    iron,
    transform(-2.05, 0.06, 0, 0, 0, -Math.PI / 2),
  ])
  t.push([rod([-2.42, 0.06, 0], [-3.32, 1.16, 0], 0.055), wood])
  t.push([box(0.07, 0.07, 0.42), darkWood, transform(-3.32, 1.16, 0)])
  for (const e of [-1, 1])
    t.push([
      rod([-3.45, 1.18, e * 0.16], [1.55, 1.15, e * 0.48], 0.014, 0.014, 3),
      '#8a7a62',
    ])
  t.push([
    rod([-3.55, 1.25, -0.32], [-2.7, 2.45, -0.62], 0.025, 0.02, 3),
    darkWood,
  ])
  t.push([box(3.8, 0.05, 0.42), '#8f816a', transform(-4.75, 0.25, 0)])
  for (const [e, n, i] of [
    [-5.6, 0.75, 0.4],
    [-7, -0.55, -0.6],
    [-4.7, -1.05, 2.4],
  ])
    t.push(
      ...figureModel().map(([s, o, r]) => [
        s,
        o,
        r
          ? transform(e, 0, n, 0, i, 0).multiply(r)
          : transform(e, 0, n, 0, i, 0),
      ])
    )
  return t
}
function figureModel() {
  return [
    [
      sphere(0.2, 6, 4),
      white,
      transform(0, 0.62, 0, 0, 0, 0.25, 1.6, 0.85, 0.85),
    ],
    [rod([0.22, 0.68, 0], [0.34, 0.95, 0], 0.045, 0.04, 4), white],
    [sphere(0.07, 5, 3), white, transform(0.36, 0.98, 0)],
    [
      cone(0.025, 0.2, 3),
      '#cdb36a',
      transform(0.48, 0.97, 0, 0, 0, -Math.PI / 2),
    ],
    [rod([-0.02, 0.48, 0.05], [-0.02, 0, 0.05], 0.015, 0.015, 3), ink],
    [rod([0.04, 0.48, -0.05], [0.04, 0, -0.05], 0.015, 0.015, 3), ink],
  ]
}
function harrowModel() {
  const t = []
  t.push([box(0.22, 0.22, 1.8), wood, transform(0.95, 1.5, 0)])
  t.push([box(0.45, 0.24, 3.8), wood, transform(-2.8, 0.14, 0)])
  for (const e of [-1, 1])
    t.push([
      rod([0.95, 1.45, e * 0.3], [-2.7, 0.26, e * 1.6], 0.025, 0.025, 3),
      '#8a7a62',
    ])
  t.push([box(1.8, 0.03, 4.1), '#6e6352', transform(-3.9, 0.07, 0)])
  return t
}
function farmCart(t) {
  const e = [...cart({ hood: !t })]
  if (t) {
    e.push([
      sphere(1.35, 9, 6),
      straw,
      transform(-0.25, 2.15, 0, 0, 0, 0, 1.55, 0.85, 1.05),
    ])
    e.push([
      sphere(0.9, 8, 5),
      khaki,
      transform(-0.6, 2.75, 0.1, 0, 0, 0, 1.4, 0.6, 0.8),
    ])
    e.push([
      cylinder(0.2, 0.24, 0.9, 6),
      '#e9e0cb',
      transform(0.4, 3.05, 0, 0, 0, 1.25),
    ])
    e.push([sphere(0.17, 6, 4), clay, transform(0.92, 3.25, 0)])
    e.push([
      sphere(0.19, 6, 4),
      '#efe6cd',
      transform(0.98, 3.35, 0, 0, 0, 0, 1, 0.6, 1),
    ])
  } else {
    e.push([cylinder(0.2, 0.24, 0.6, 6), '#e9e0cb', transform(1.35, 1.72, 0)])
    e.push([sphere(0.17, 6, 4), clay, transform(1.37, 2.12, 0)])
    e.push([
      sphere(0.19, 6, 4),
      '#efe6cd',
      transform(1.35, 2.24, 0, 0, 0, 0, 1, 0.6, 1),
    ])
    e.push([rod([1.45, 1.8, 0.1], [2.6, 2.6, 0.5], 0.02, 0.02, 3), darkWood])
  }
  return e
}
function squareBase() {
  const t = []
  t.push([box(3.4, 1.1, 3.4), stone, transform(0, 0.25, 0)])
  t.push([box(2.5, 0.1, 2.5), black, transform(0, 0.77, 0)])
  for (const e of [-1, 1])
    t.push([
      box(0.26, 4.9, 0.26),
      wood,
      transform(0.9, 2.45, e * 1.45, e * 0.03, 0, 0),
    ])
  t.push([box(0.3, 0.3, 3.4), wood, transform(0.9, 4.85, 0)])
  t.push([
    cylinder(0.55, 0.55, 0.2, 10),
    darkWood,
    transform(0.9, 4.25, 0, Math.PI / 2, 0, 0),
  ])
  t.push([
    cylinder(0.15, 0.15, 1.6, 6),
    darkWood,
    transform(1.78, 0.95, 0, Math.PI / 2, 0, 0),
  ])
  t.push([box(1.3, 0.75, 1.4), sand, transform(2.45, 0.3, 0)])
  t.push([box(1, 0.06, 1.1), black, transform(2.45, 0.68, 0)])
  t.push([box(0.45, 0.06, 9.5), black, transform(2.45, 0.3, 5.6)])
  for (const e of [-1, 1])
    t.push([box(0.3, 0.42, 9.5), wheat, transform(2.45 + e * 0.4, 0.15, 5.6)])
  t.push([box(12.6, 0.1, 3), '#d3c7aa', transform(9.6, 0.22, 0)])
  for (const e of [-1, 1])
    t.push([box(12.6, 0.5, 0.55), wheat, transform(9.6, 0.15, e * 1.75)])
  t.push([
    sphere(0.9, 7, 5),
    straw,
    transform(16.6, 0.2, 1.6, 0, 0, 0, 1.2, 0.7, 1),
  ])
  return t
}
function bucketModel() {
  return [
    [sphere(0.55, 8, 6), peat, transform(0, -0.45, 0, 0, 0, 0, 1, 1.15, 1)],
    [
      new TorusGeometry(0.5, 0.05, 4, 10),
      iron,
      transform(0, 0.15, 0, Math.PI / 2, 0, 0),
    ],
    [rod([0.2, -0.85, 0], [0.75, -0.55, 0], 0.16, 0.12, 6), peat],
  ]
}
function roundBase() {
  const t = []
  t.push([cylinder(2, 2.2, 1.1, 14), stone, transform(0, 0.25, 0)])
  t.push([cylinder(1.62, 1.62, 0.06, 14), black, transform(0, 0.79, 0)])
  for (const e of [-0.75, 0.75])
    for (const n of [-1, 1])
      t.push([box(0.26, 2.7, 0.26), wood, transform(e, 1.35, n * 1.45)])
  for (const e of [-0.75, 0.75])
    t.push([box(0.3, 0.26, 3.2), wood, transform(e, 2.7, 0)])
  t.push([
    cylinder(0.1, 0.1, 5.4, 6),
    darkWood,
    transform(2.7, 2.45, 0, 0, 0, Math.PI / 2),
  ])
  t.push([box(0.3, 2.5, 0.3), wood, transform(3.6, 1.25, 0)])
  t.push([
    cylinder(0.32, 0.32, 0.5, 8),
    darkWood,
    transform(5.3, 2.45, 0, 0, 0, Math.PI / 2),
  ])
  t.push([cylinder(4, 4.2, 0.4, 28), '#d2c6a8', transform(6, 0.1, 0)])
  t.push([cylinder(2.5, 2.5, 0.4, 28), wheat, transform(6, 0.12, 0)])
  t.push([box(1, 0.5, 2.6), sand, transform(-1.3, 1.05, 0)])
  t.push([box(0.45, 0.06, 9), black, transform(-1.3, 0.3, 5.8)])
  for (const e of [-1, 1])
    t.push([box(0.3, 0.42, 9), wheat, transform(-1.3 + e * 0.4, 0.15, 5.8)])
  return t
}
function frameModel() {
  const t = []
  for (const e of [-1, 1])
    t.push([
      new TorusGeometry(1.45, 0.07, 4, 18),
      darkWood,
      transform(0, 0, e * 0.35),
    ])
  for (let e = 0; e < 6; e++)
    t.push([
      box(0.08, 2.9, 0.08),
      wood,
      transform(0, 0, 0, 0, 0, (e * Math.PI) / 6),
    ])
  for (let e = 0; e < 14; e++) {
    const n = (e / 14) * tau
    t.push([
      sphere(0.22, 6, 4),
      earth,
      transform(
        Math.cos(n) * 1.58,
        Math.sin(n) * 1.58,
        0,
        0,
        0,
        n,
        1.3,
        0.9,
        0.9
      ),
    ])
  }
  t.push([
    cylinder(0.3, 0.3, 0.85, 8),
    darkWood,
    transform(0, 0, 0, Math.PI / 2, 0, 0),
  ])
  return t
}
function poleModel() {
  const t = []
  t.push([cylinder(0.18, 0.2, 3.3, 7), darkWood, transform(0, 1.65, 0)])
  t.push([cylinder(1.05, 1.05, 0.22, 16), wood, transform(0, 2, 0)])
  for (let e = 0; e < 16; e++) {
    const n = (e / 16) * tau
    t.push([
      box(0.08, 0.28, 0.08),
      darkWood,
      transform(Math.cos(n) * 0.95, 2.22, Math.sin(n) * 0.95),
    ])
  }
  t.push([box(3.6, 0.2, 0.2), wood, transform(1.9, 1.5, 0)])
  t.push([rod([0.1, 3.2, 0], [3.4, 1.55, 0], 0.03, 0.03, 3), wood])
  return t
}
function circularPlatform() {
  const t = []
  t.push([cylinder(4.9, 5.1, 0.4, 28), '#d2c6a8', transform(0, 0.1, 0)])
  t.push([cylinder(3.9, 3.9, 0.4, 28), wheat, transform(0, 0.12, 0)])
  t.push([cylinder(0.72, 0.95, 1.5, 10), darkWood, transform(0, 0.75, 0)])
  t.push([cylinder(0.96, 0.96, 0.16, 10), wood, transform(0, 1.45, 0)])
  t.push([sphere(0.32, 7, 5), earth, transform(1.15, 0.25, 0.9)])
  t.push([sphere(0.26, 7, 5), bark, transform(1.55, 0.2, 0.55)])
  t.push([
    sphere(0.7, 7, 5),
    '#7c6a55',
    transform(-1.6, 0.18, -1.4, 0, 0, 0, 1, 0.45, 1),
  ])
  return t
}
function plankModel() {
  const t = []
  t.push([box(4.9, 0.32, 0.36), darkWood, transform(3, 0.72, 0)])
  t.push([rod([0, 1.2, 0], [1, 3.3, 0], 0.13, 0.11, 6), wood])
  t.push([rod([1, 3.25, 0], [3.6, 0.9, 0], 0.03, 0.03, 3), '#8a7a62'])
  t.push([box(0.24, 0.24, 1.6), wood, transform(5.25, 1.45, 0)])
  return t
}
function millBase() {
  const t = []
  t.push([cylinder(4.9, 5.1, 0.4, 28), '#d2c6a8', transform(0, 0.1, 0)])
  t.push([cylinder(3.9, 3.9, 0.4, 28), wheat, transform(0, 0.12, 0)])
  for (const e of [-1, 1])
    t.push([box(0.3, 2.2, 0.3), wood, transform(0, 1.1, e * 0.95)])
  t.push([box(0.34, 0.3, 2.2), wood, transform(0, 2.15, 0)])
  for (const e of [-1, 1])
    t.push([
      cylinder(0.33, 0.33, 1.7, 9),
      darkWood,
      transform(0, 1.05, e * 0.36),
    ])
  t.push([sphere(0.36, 7, 5), earth, transform(0.7, 0.22, 0)])
  for (let e = 0; e < 14; e++)
    t.push([
      cylinder(0.05, 0.05, 3.2, 4),
      grass,
      transform(
        -1.9 + (e % 5) * 0.12,
        0.1 + Math.floor(e / 5) * 0.1,
        1.4 + (e % 3) * 0.1,
        Math.PI / 2,
        0.2 * (e % 2),
        0
      ),
    ])
  t.push([cone(1.4, 0.9, 9), '#ddd2b4', transform(1.6, 0.45, -2)])
  t.push([cylinder(1.9, 2.1, 0.9, 12), tan, transform(-9.6, 0.45, 0)])
  t.push([box(0.4, 0.5, 0.6), ink, transform(-7.55, 0.35, 0)])
  t.push([cylinder(1.75, 1.35, 0.4, 14), iron, transform(-9.6, 1.1, 0)])
  t.push([cylinder(1.62, 1.62, 0.05, 14), '#c4ad7f', transform(-9.6, 1.27, 0)])
  for (const [e, n] of [
    [-11.7, -2.2],
    [-7.5, -2.2],
    [-11.7, 2.2],
    [-7.5, 2.2],
  ])
    t.push([box(0.2, 3.3, 0.2), wood, transform(e, 1.65, n)])
  t.push([hipRoof(5.8, 5.6, 2.1), thatch, transform(-9.6, 3.25, 0)])
  for (let e = 0; e < 6; e++)
    t.push([
      cylinder(0.05, 0.05, 2.6, 4),
      grass,
      transform(
        -6.4 + (e % 3) * 0.15,
        0.12 + Math.floor(e / 3) * 0.1,
        -3.4,
        0,
        0,
        Math.PI / 2
      ),
    ])
  return t
}
function millArm() {
  return [
    [rod([0, 2.25, 0], [4.6, 1.42, 0], 0.12, 0.1, 6), wood],
    [box(0.24, 0.24, 1.6), wood, transform(4.7, 1.42, 0)],
  ]
}
function workPlatform() {
  const t = []
  t.push([cylinder(5.6, 5.9, 0.42, 28), linen, transform(0, 0.12, 0)])
  t.push([
    new TorusGeometry(2.6, 0.95, 6, 28),
    '#d8c9a2',
    transform(0, 0.36, 0, Math.PI / 2, 0, 0, 1, 1, 0.18),
  ])
  t.push([cylinder(0.12, 0.15, 2.4, 6), darkWood, transform(0, 1.2, 0)])
  t.push([cone(1.25, 1, 12), cream, transform(6.9, 0.5, 0.8)])
  t.push([cone(0.7, 0.55, 10), cream, transform(7.3, 0.28, -1.5)])
  for (let e = 0; e < 4; e++)
    t.push([
      sphere(0.38, 7, 5),
      '#d9ccad',
      transform(
        5.4 + e * 0.62,
        0.36,
        2.9 + (e % 2) * 0.2,
        0,
        e,
        0,
        1,
        1.25,
        0.85
      ),
    ])
  t.push([cylinder(1.5, 1.7, 1.2, 9), straw, transform(-7.2, 0.6, -1)])
  t.push([
    new SphereGeometry(1.55, 9, 5, 0, tau, 0, Math.PI / 2),
    straw,
    transform(-7.2, 1.2, -1, 0, 0, 0, 1, 1.4, 1),
  ])
  t.push([box(0.08, 0.08, 2), wood, transform(5.2, 0.38, -3)])
  t.push([box(0.6, 0.1, 0.12), wood, transform(5.2, 0.38, -4)])
  return t
}
function pedestal(t = 2.9) {
  return [
    [cylinder(1, 1.05, 0.35, 10), sand, transform(0, 0.17, 0)],
    [cylinder(0.88, 0.8, t * 0.62, 10), tan, transform(0, 0.35 + t * 0.31, 0)],
    [
      sphere(0.9, 10, 6, 0, tau, 0, Math.PI / 2),
      tan,
      transform(0, 0.35 + t * 0.62, 0, 0, 0, 0, 1, 0.62, 1),
    ],
    [cone(0.75, 0.62, 10), thatch, transform(0, 0.35 + t * 0.62 + 0.75, 0)],
    [box(0.3, 0.3, 0.12), ink, transform(0, 0.6, 0.86)],
    [cylinder(0.9, 0.9, 0.06, 10), soil, transform(0, 0.35 + t * 0.36, 0)],
  ]
}
function toolRack() {
  const t = []
  for (const [e, n] of [
    [-1.3, -1.2],
    [1.3, -1.2],
    [-1.3, 1.2],
    [1.3, 1.2],
  ])
    t.push([box(0.2, 1.6, 0.2), wood, transform(e, 0.8, n)])
  t.push([box(3.2, 0.14, 3), darkWood, transform(0, 1.6, 0)])
  t.push([
    new SphereGeometry(1.7, 9, 5, 0, tau, 0, Math.PI / 2),
    straw,
    transform(0, 1.65, 0, 0, 0, 0, 1.05, 1.05, 1),
  ])
  t.push([cone(0.35, 0.6, 6), '#8a7553', transform(0, 3.45, 0)])
  return t
}
function toolStand() {
  const t = []
  for (const [e, n] of [
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ])
    t.push([
      box(0.16, 5.6, 0.16),
      wood,
      transform(e, 2.8, n, e * 0.02, 0, -n * 0.02),
    ])
  t.push([box(2.2, 0.16, 2.2), darkWood, transform(0, 3.5, 0)])
  t.push([box(2.2, 0.5, 0.06), thatch, transform(0, 3.8, 1.08)])
  t.push([hipRoof(3, 3, 1.3), thatch, transform(0, 5.5, 0)])
  for (const e of [-1, 1])
    t.push([rod([1.9, 0, e * 0.3], [1, 3.5, e * 0.3], 0.04, 0.04, 4), wood])
  for (let e = 1; e < 6; e++)
    t.push([box(0.06, 0.06, 0.6), wood, transform(1.9 - e * 0.15, e * 0.58, 0)])
  return t
}
function timberFrame(t) {
  const e = []
  for (const n of [-1, 1])
    e.push([box(0.55, t, 0.55), stone, transform(0, t / 2, n * 0.75)])
  e.push([box(0.8, 0.4, 2.3), sand, transform(0, t + 0.2, 0)])
  e.push([cylinder(0.1, 0.1, t + 1.4, 5), ink, transform(0, t / 2 + 0.4, 0)])
  e.push([cylinder(0.22, 0.22, 0.14, 8), ink, transform(0, t + 1.15, 0)])
  return e
}
function groundShadow() {
  return [
    [
      sphere(1, 8, 6),
      charcoal,
      transform(0, 0.1, 0, 0, 0, 0, 1.15, 0.45, 0.55),
    ],
    [
      sphere(0.36, 7, 5),
      charcoal,
      transform(1.2, 0.32, 0, 0, 0, 0, 1.2, 0.8, 0.85),
    ],
    [sphere(0.2, 6, 4), '#3c3632', transform(1.55, 0.2, 0)],
    ...[-1, 1].map((t) => [
      rod([1.2, 0.58, t * 0.2], [0.95, 0.75, t * 0.62], 0.07, 0.03, 4),
      '#d8cfbd',
    ]),
    ...[-1, 1].map((t) => [
      box(0.24, 0.06, 0.14),
      charcoal,
      transform(1.12, 0.45, t * 0.36, t * 0.5, 0, 0),
    ]),
  ]
}
function whiteFigure() {
  return [
    [
      sphere(0.2, 6, 4),
      white,
      transform(0, 0.22, 0, 0, 0, 0, 1.45, 0.85, 0.95),
    ],
    [rod([0.22, 0.28, 0], [0.3, 0.5, 0], 0.06, 0.05, 4), white],
    [sphere(0.08, 5, 3), white, transform(0.31, 0.54, 0)],
    [box(0.13, 0.03, 0.06), '#c9a25b', transform(0.42, 0.53, 0)],
    [cone(0.08, 0.16, 4), white, transform(-0.3, 0.3, 0, 0, 0, 1.2)],
  ]
}
function seatedFigure(t) {
  return [
    [sphere(0.4, 7, 5), t, transform(0, 0.24, 0, 0, 0, 0, 1.25, 0.5, 0.62)],
    [sphere(0.2, 6, 4), t, transform(0.5, 0.22, 0.12, 0, 0, 0, 1.2, 0.85, 0.9)],
    [cone(0.08, 0.16, 4), t, transform(0.52, 0.42, 0.2)],
    [cone(0.08, 0.16, 4), t, transform(0.52, 0.42, 0.02)],
    [rod([-0.45, 0.1, 0], [-0.55, 0.05, 0.4], 0.04, 0.025, 3), t],
    [rod([0.2, 0.08, 0.22], [0.62, 0.05, 0.3], 0.05, 0.04, 3), t],
  ]
}
function smallFigure(t) {
  return [
    [sphere(0.16, 6, 4), t, transform(0, 0.2, 0, 0, 0, 0, 1.25, 1, 0.85)],
    [sphere(0.08, 5, 3), t, transform(0.17, 0.33, 0)],
    [box(0.05, 0.07, 0.02), colors.red, transform(0.18, 0.42, 0)],
    [cone(0.07, 0.16, 4), t, transform(-0.17, 0.3, 0, 0, 0, 0.7)],
    [rod([0, 0.1, 0], [0, 0, 0], 0.012, 0.012, 3), '#cdb36a'],
  ]
}
function workerModel(t = earth, e = 1) {
  return [
    [sphere(0.32 * e, 8, 5), t, transform(0, 0.3 * e, 0, 0, 0, 0, 1, 0.88, 1)],
    [cylinder(0.13 * e, 0.17 * e, 0.14 * e, 7), t, transform(0, 0.6 * e, 0)],
  ]
}
function canopy() {
  return [
    [
      new SphereGeometry(1.7, 10, 6, 0, tau, 0, Math.PI / 2),
      tan,
      transform(0, 0, 0, 0, 0, 0, 1, 0.85, 1),
    ],
    [box(0.6, 0.5, 0.3), '#4a4136', transform(0, 0.26, 1.42)],
    [cylinder(0.5, 0.6, 0.3, 8), soil, transform(0, 1.5, 0)],
  ]
}
function diskModel() {
  return [
    [cylinder(0.62, 0.66, 0.16, 12), darkWood, transform(0, 0.22, 0)],
    [cylinder(0.22, 0.28, 0.3, 8), '#a08a70', transform(0, 0.45, 0)],
  ]
}
function bowlModel() {
  return [
    [cylinder(0.16, 0.2, 0.4, 6), olive, transform(0, 0.16, 0)],
    [cone(0.2, 0.3, 6), '#8f8b6a', transform(0, 0.48, 0)],
  ]
}
function jarModel() {
  return [
    [
      cylinder(0.22, 0.3, 1.3, 6),
      khaki,
      transform(0, 0.25, 0, 0, 0, Math.PI / 2),
    ],
    [cone(0.3, 0.4, 6), straw, transform(0.8, 0.25, 0, 0, 0, -Math.PI / 2)],
  ]
}
function* buildFarms(parent, context, options) {
  const group = new Group()
  group.name = 'farms'
  parent.add(group)
  const random = seededRandom(4242)
  const o = []
  const r = {}
  const a = (U, Z = 1) => (r[U] = (r[U] || 0) + Z)
  const c = 2
  const l = Math.ceil(world.W / c)
  const u = Math.ceil(world.H / c)
  const d = new Uint8Array(l * u)
  const f = (U, Z, H) => {
    const ot = Math.max(0, Math.floor((U - H) / c))
    const ut = Math.min(l - 1, Math.floor((U + H) / c))
    const mt = Math.max(0, Math.floor((Z - H) / c))
    const At = Math.min(u - 1, Math.floor((Z + H) / c))
    for (let Ct = mt; Ct <= At; Ct++)
      for (let It = ot; It <= ut; It++) {
        const Lt = (It + 0.5) * c
        const Gt = (Ct + 0.5) * c
        if ((Lt - U) ** 2 + (Gt - Z) ** 2 <= H * H) d[Ct * l + It] = 1
      }
  }
  const g = (U, Z) => {
    for (let H = 1; H < U.length; H++) {
      const [ot, ut] = U[H - 1]
      const [mt, At] = U[H]
      const Ct = Math.max(
        1,
        Math.ceil(Math.hypot(mt - ot, At - ut) / (c * 0.8))
      )
      for (let It = 0; It <= Ct; It++)
        f(ot + ((mt - ot) * It) / Ct, ut + ((At - ut) * It) / Ct, Z)
    }
  }
  const v = (U, Z, H) => {
    const ot = Math.max(0, Math.floor((U - H) / c))
    const ut = Math.min(l - 1, Math.floor((U + H) / c))
    const mt = Math.max(0, Math.floor((Z - H) / c))
    const At = Math.min(u - 1, Math.floor((Z + H) / c))
    for (let Ct = mt; Ct <= At; Ct++)
      for (let It = ot; It <= ut; It++) {
        const Lt = (It + 0.5) * c
        const Gt = (Ct + 0.5) * c
        if ((Lt - U) ** 2 + (Gt - Z) ** 2 <= H * H && d[Ct * l + It])
          return true
      }
    return false
  }
  for (const [U, Z, , , H] of world.houses) f(U, Z, 4.6 * (H || 1))
  for (const [U, Z, H] of world.farms) {
    const ot = (H * Math.PI) / 180
    const ut = Math.cos(ot)
    const mt = Math.sin(ot)
    f(U, Z, 7)
    f(U - mt * 8.5 + ut * 3, Z + ut * 8.5 + mt * 3, 5.5)
    g(
      [
        [U + ut * 8 + mt * 5, Z + mt * 8 - ut * 5],
        [U + ut * 16 + mt * 5, Z + mt * 16 - ut * 5],
      ],
      3
    )
    f(U - ut * 7 + mt * 5, Z - mt * 7 - ut * 5, 4)
  }
  for (const [U, Z] of world.chapels) f(U, Z, 14)
  for (const [U, Z, H] of world.windmills) {
    const ot = (H * Math.PI) / 180
    g(
      [
        [U - Math.cos(ot) * 5, Z - Math.sin(ot) * 5],
        [U + Math.cos(ot) * 12, Z + Math.sin(ot) * 12],
      ],
      4.5
    )
  }
  for (const U of world.hamlets) g(U.street, 3.4)
  for (const U of Object.keys(world.roads)) g(world.roads[U], 4)
  for (const U of world.lanes) g(U, 2.3)
  for (const [U, Z, H] of world.trees) f(U, Z, H * 1.1 + 1)
  for (const U of world.hedges) g(U, 1)
  for (const U of world.passes) g(U, 4)
  for (const U of Object.values(world.rivers))
    for (const Z of U) f(Z[0], Z[1], (Z[3] || 1) + 3)
  for (const [U, Z] of world.beacons) f(U, Z, 6)
  for (const U of world.lakes) g(U.poly, 3)
  for (const [U, Z, H] of clearings) f(U, Z, H + 2)
  const y = (U, Z, H) => {
    if (nearSite(U, Z, H)) return false
    let ot = 1e9
    let ut = -1e9
    for (const [mt, At] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ]) {
      const Ct = U + mt * H
      const It = Z + At * H
      if (Ct < 4 || It < 4 || Ct > world.W - 4 || It > world.H - 4) return false
      if (shoreDistance(Ct, It) < 4) return false
      if ((sampleLayer(1, Ct, It) - 128) / 4 > -1) return false
      const Lt = sampleHeight(Ct, It)
      if (Lt < 0.5) return false
      ot = Math.min(ot, Lt)
      ut = Math.max(ut, Lt)
    }
    return ut - ot < Math.max(0.9, H * 0.16)
  }
  const m = (U, Z, H) => y(U, Z, H) && !v(U, Z, H)
  const p = world.parcels.map((U, Z) => {
    const H = (U.angle * Math.PI) / 180
    const ot = [Math.cos(H), Math.sin(H)]
    const ut = [-ot[1], ot[0]]
    const mt = U.poly.map((fe) => fe[0])
    const At = U.poly.map((fe) => fe[1])
    const Ct = Math.min(...mt)
    const It = Math.max(...mt)
    const Lt = Math.min(...At)
    const Gt = Math.max(...At)
    const Jt = (Ct + It) / 2
    const oe = (Lt + Gt) / 2
    return {
      i: Z,
      p: U,
      kind: U.kind,
      poly: U.poly,
      a: H,
      dir: ot,
      perp: ut,
      cx: Jt,
      cy: oe,
      R: Math.hypot(It - Jt, Gt - oe) + 2,
      bb: [Ct, Lt, It, Gt],
    }
  })
  const E = 50
  const x = new Map()
  for (const U of p)
    for (let Z = Math.floor(U.bb[1] / E); Z <= Math.floor(U.bb[3] / E); Z++)
      for (let H = Math.floor(U.bb[0] / E); H <= Math.floor(U.bb[2] / E); H++) {
        const ot = Z * 100 + H
        if (!x.has(ot)) x.set(ot, [])
        x.get(ot).push(U)
      }
  const M = (U, Z) => {
    for (const H of x.get(Math.floor(Z / E) * 100 + Math.floor(U / E)) || [])
      if (
        U >= H.bb[0] &&
        U <= H.bb[2] &&
        Z >= H.bb[1] &&
        Z <= H.bb[3] &&
        insidePolygon(U, Z, H.poly)
      )
        return H
    return null
  }
  const R = (U, Z, H, ot = 0) =>
    insidePolygon(Z, H, U.poly) &&
    (ot === 0 ||
      (insidePolygon(Z + ot, H, U.poly) &&
        insidePolygon(Z - ot, H, U.poly) &&
        insidePolygon(Z, H + ot, U.poly) &&
        insidePolygon(Z, H - ot, U.poly)))
  const P = (U, Z, H) => [
    U.cx + U.dir[0] * Z + U.perp[0] * H,
    U.cy + U.dir[1] * Z + U.perp[1] * H,
  ]
  const S = (U, Z, H) => {
    let ot = null
    let ut = null
    for (let mt = -U.R; mt <= U.R; mt += 0.8) {
      const [At, Ct] = P(U, mt, Z)
      if (R(U, At, Ct, H) && !nearSite(At, Ct, 1.5) && !v(At, Ct, 0.6)) {
        if (!ut) ut = [mt, mt]
        else ut[1] = mt
      } else if (ut) {
        if (!ot || ut[1] - ut[0] > ot[1] - ot[0]) ot = ut
        ut = null
      }
    }
    if (ut && (!ot || ut[1] - ut[0] > ot[1] - ot[0])) ot = ut
    return ot
  }
  const T = 0
  const b = 1
  const k = 2
  const D = new Map()
  const C = parcelUses()
  for (const U of p) {
    const Z = C.get(U.p)
    if (Z) D.set(U, Z)
  }
  const L = inkMaterial(null, { vertexColors: true, hatch: 1 })
  const V = new FarmBatch()
  const K = new FarmBatch()
  const et = 300
  const nt = 520
  const J = new Herd(group, 340, (U) => simplifyParts(cattle(U), 0.6))
  const st = (U, Z, H, ot = 0, ut = random() * 9) =>
    J.add({
      p: groundPoint(U, Z),
      rot: -H,
      kind: 'bullock',
      rate: ot,
      phase: ut,
      scale: 1,
    })
  const pt = (U, Z, H, ot, ut = 0) => {
    U.p.set(worldX(Z), roadHeight(Z, H) + ut, worldZ(H))
    U.rot = -ot
    J.write(U)
  }
  const B = 560
  const W = 900
  const Y = {}
  for (const U of Object.keys(farmModels))
    Y[U] = new FarmInstances(
      mergeFarmParts(farmModels[U]()),
      farmMaterial(B, W),
      { colors: true, depth: depthMaterial(B, W), moving: true }
    )
  const z = [
    '#e9e0cb',
    '#cfc3a6',
    '#b8a98c',
    '#8f8271',
    '#f3ecd9',
    '#a99a83',
    colors.red,
    '#d9cfb8',
    '#6f6458',
  ]
  const G = ['#f3ecd9', '#e9e0cb', '#ddd3bd', '#cfc3a6']
  const ht = () =>
    random() < 0.12 ? colors.red : z[Math.floor(random() * z.length)]
  const at = (U, Z, H, ot, { s: ut = 1, dy: mt = 0, color: At = null } = {}) =>
    Y[U].add(
      groundPoint(Z, H, mt),
      -ot,
      ut,
      At ||
        (U === 'sit' || U === 'pole' || U === 'climb'
          ? G[Math.floor(random() * G.length)]
          : ht())
    )
  const ft = (U, Z, H, ot, ut, mt = 0) => {
    Z.p.set(worldX(H), groundHeight(H, ot) + mt, worldZ(ot))
    Z.rot = -ut
  }
  const rt = (U, Z, H, ot = {}) =>
    context.people.add({
      p: groundPoint(U, Z, ot.dy || 0),
      rot: -H,
      tunic: ot.tunic || G[Math.floor(random() * 4)],
      scale: ot.scale || 0.95,
    })
  const O = (U, Z, H, ot, ut = 0) => {
    U.p.set(worldX(Z), groundHeight(Z, H) + ut, worldZ(H))
    U.rot = -ot
    context.people.write(U)
  }
  const I = new BoxGeometry(1, 1, 1).translate(0, 0, -0.5)
  const ct = new FarmInstances(
    mergeParts([[I, '#8a7a62']]),
    inkMaterial(null, { vertexColors: true, hatch: 0 }),
    { moving: true, shadow: false }
  )
  const Q = new Vector3()
  const lt = new Vector3()
  const dt = new Matrix4()
  const gt = new Vector3(0, 1, 0)
  const yt = (U, Z, H, ot = 0.05) => {
    dt.lookAt(
      Z,
      H,
      Math.abs(H.x - Z.x) + Math.abs(H.z - Z.z) < 0.0001
        ? new Vector3(1, 0, 0)
        : gt
    )
    U.quat = (U.quat || new Quaternion()).setFromRotationMatrix(dt)
    U.p.copy(Z)
    U.s = ot
    U.sy = ot
    U.sz = Math.max(0.001, Z.distanceTo(H))
  }
  const Et = meshParts(workPlatform())
  const q = [meshParts(pedestal(2.6)), meshParts(pedestal(3.2))]
  const N = meshParts(toolRack())
  const it = meshParts(toolStand())
  const bt = meshParts(bowlModel())
  const St = meshParts(jarModel())
  const Mt = meshParts(workerModel())
  const Xt = meshParts(workerModel(colors.red))
  const Ot = meshParts(workerModel(bark, 0.75))
  const Vt = [
    meshParts(seatedFigure('#b5a58c')),
    meshParts(seatedFigure('#7d7264')),
    meshParts(seatedFigure('#d8cdb8')),
  ]
  const re = [
    meshParts(smallFigure('#efe6d2')),
    meshParts(smallFigure('#8a7560')),
    meshParts(smallFigure('#5a4f45')),
  ]
  const Nt = meshParts(figureModel())
  const Wt = (U, Z, H) => f(U, Z, H)
  yield 'farms:flooded'
  const he = []
  const ge = (U, Z, H) => {
    const ot = polygonGeometry(U.poly, {
      maxEdge: 4.5,
      lift: 0.34,
      attrs: { aAngle: U.a, aKind: Z, aTone: H },
    })
    const ut = ot.attributes.position.count
    const mt = new Float32Array(ut * 2)
    for (let At = 0; At < ut; At++) {
      mt[At * 2] = U.cx
      mt[At * 2 + 1] = U.cy
    }
    ot.setAttribute('aUV', new BufferAttribute(mt, 2))
    he.push(ot)
  }
  const Zt = new FarmInstances(
    mergeParts(ploughModel()),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const ye = new FarmInstances(
    mergeParts(harrowModel()),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const we = (U, Z, H, ot) => {
    for (let ut = H; ut >= 2; ut -= 2) {
      const mt = []
      let At = true
      for (let oe = 0; oe < ut; oe++) {
        const fe = (oe - (ut - 1) / 2) * Z
        const Te = S(U, fe, ot)
        if (!Te || Te[1] - Te[0] < 8) {
          At = false
          break
        }
        mt.push([fe, Te[0] + 1.2, Te[1] - 1.2])
      }
      if (!At) continue
      const Ct = Math.max(...mt.map((oe) => oe[1]))
      const It = Math.min(...mt.map((oe) => oe[2]))
      if (It - Ct < 6) continue
      const Lt = []
      mt.forEach(([oe], fe) => {
        if (fe % 2 === 0) Lt.push(P(U, Ct, oe), P(U, It, oe))
        else Lt.push(P(U, It, oe), P(U, Ct, oe))
      })
      const Gt = P(U, Ct - 1.2, mt[ut - 1][0])
      const Jt = P(U, Ct - 1.2, mt[0][0])
      Lt.push(Gt, Jt)
      return new FarmAnimation(groundPatch(Lt, 3, true))
    }
    return null
  }
  const Re = []
  for (const [U, Z] of D) {
    if (Z !== 'plough' && Z !== 'level') continue
    if (Z === 'level') ge(U, k, 0)
    if (Z === 'plough' && Re.filter((ut) => !ut.level).length >= 70) continue
    if (Z === 'level' && random() < 0.25) continue
    const H = we(U, Z === 'level' ? 4.2 : 2.3, Z === 'level' ? 6 : 8, 2.2)
    if (!H) continue
    const ot = {
      level: Z === 'level',
      path: H,
      ph: random() * H.L,
      v: speed.oxCart * (0.8 + random() * 0.2),
    }
    ot.oxen = [st(0, 0, 0, 5.2), st(0, 0, 0, 5.2)]
    ot.rig = (ot.level ? ye : Zt).add(new Vector3(), 0, 1)
    ot.man = rt(U.cx, U.cy, 0, { tunic: G[Math.floor(random() * 4)] })
    Re.push(ot)
    if (!ot.level && H.L > 120 && random() < 0.7) {
      const ut = { level: false, path: H, ph: ot.ph + H.L * 0.5, v: ot.v }
      ut.oxen = [st(0, 0, 0, 5.2), st(0, 0, 0, 5.2)]
      ut.rig = Zt.add(new Vector3(), 0, 1)
      ut.man = rt(U.cx, U.cy, 0)
      Re.push(ut)
    }
  }
  a('ploughTeams', Re.filter((U) => !U.level).length)
  a('levellers', Re.filter((U) => U.level).length)
  o.push((U, Z) => {
    for (const H of Re) {
      const ot = H.ph + Z * H.v
      const [ut, mt] = H.path.at(ot)
      const At = H.path.head(ot, 1.4)
      const Ct = H.level ? 0.3 : 0
      for (const [Gt, Jt] of H.oxen.entries()) {
        const [oe, fe] = segment(ut, mt, At, 0, Gt ? 0.48 : -0.48)
        pt(Jt, oe, fe, At, Ct)
      }
      H.rig.p.set(worldX(ut), groundHeight(ut, mt) + Ct, worldZ(mt))
      H.rig.rot = -At
      ;(H.level ? ye : Zt).write(H.rig)
      const [It, Lt] = segment(ut, mt, At, H.level ? -2.8 : -3.8, 0)
      O(H.man, It, Lt, At, H.level ? 0.55 : 0)
    }
    Zt.dirty()
    ye.dirty()
  })
  yield 'farms:paddies'
  const xt = []
  const Yt = []
  const Ft = (U, Z, H, ot) => groundTransform(U, Z, (H * Math.PI) / 180, ot)
  const Ht = []
  const ne = []
  let se = 0
  let Ce = 0
  for (const [U, Z] of D) {
    if (Z !== 'trans' && Z !== 'planted' && Z !== 'harvest') continue
    const H = S(U, 0, 2.5)
    if (!H) continue
    const ot = H[1] - H[0]
    if (Z === 'trans' || Z === 'planted') {
      const ut = Z === 'trans' ? H[0] + ot * (0.3 + random() * 0.45) : 1e4
      ge(U, Z === 'trans' ? T : b, ut)
      if (random() < 0.45 && R(U, U.cx, U.cy, 2))
        Yt.push(
          Ft(
            U.cx + (random() - 0.5) * 6,
            U.cy + (random() - 0.5) * 6,
            random() * 360,
            0.9 + random() * 0.2
          )
        )
      if (Z !== 'trans') continue
      const mt = []
      for (let It = -U.R; It <= U.R; It += 1.35 + random() * 0.3) {
        const [Lt, Gt] = P(U, ut + 0.5 + (random() - 0.5) * 0.6, It)
        if (!R(U, Lt, Gt, 1.8) || nearSite(Lt, Gt, 1) || mt.length >= 11)
          continue
        const Jt = at('bent', Lt, Gt, U.a + Math.PI + (random() - 0.5) * 0.5, {
          dy: 0.05,
        })
        mt.push({ it: Jt, x: Lt, y: Gt, h: U.a + Math.PI, ph: random() * 9 })
        se++
      }
      if (mt.length) Ht.push(mt)
      for (let It = 0; It < 26; It++) {
        const Lt = ut + 3 + random() * (H[1] - ut)
        const Gt = (random() - 0.5) * 2 * U.R
        const [Jt, oe] = P(U, Lt, Gt)
        if (R(U, Jt, oe, 1.6))
          K.add(
            bt,
            groundTransform(Jt, oe, random() * tau, 0.9 + random() * 0.3, 0.12)
          )
      }
      const At = S(U, 0, 2.2)
      const Ct = []
      for (let It = -U.R; It <= U.R; It += 1) {
        const [Lt, Gt] = P(U, ut + 3.4, It)
        if (R(U, Lt, Gt, 1.6)) Ct.push([Lt, Gt])
      }
      if (Ct.length > 6 && At) {
        const It = at('pole', Ct[0][0], Ct[0][1], 0, { dy: 0.05 })
        ne.push({
          it: It,
          path: new FarmAnimation([...Ct, ...Ct.slice().reverse()], true),
          ph: random() * 40,
          v: speed.walk * 0.56,
          dy: 0.05,
        })
      }
    } else {
      const ut = random() < 0.55
      const mt = ut ? H[0] + ot * (0.35 + random() * 0.4) : 1e4
      const At = U.poly.map((fe) => fe[0])
      const Ct = U.poly.map((fe) => fe[1])
      const It = (Math.min(...At) + Math.max(...At)) / 2
      const Lt = (Math.min(...Ct) + Math.max(...Ct)) / 2
      if (
        insidePolygon(It, Lt, U.poly) &&
        !nearSite(It, Lt, 2) &&
        random() < 0.35
      )
        Yt.push(Ft(It, Lt, random() * 360, 0.9 + random() * 0.2))
      const Gt = U.R
      for (let fe = -Gt; fe <= Gt; fe += 6)
        for (let Te = -Gt; Te <= Gt; Te += 4.5) {
          const an = Te + (random() - 0.5)
          const xn = fe + (random() - 0.5)
          if (an > mt - 2) continue
          const [yn, Ke] = P(U, an, xn)
          if (insidePolygon(yn, Ke, U.poly) && !nearSite(yn, Ke, 1))
            xt.push(Ft(yn, Ke, random() * 360, 0.9 + random() * 0.3))
        }
      if (!ut) {
        U.stubble = true
        continue
      }
      const Jt = []
      for (let fe = -U.R; fe <= U.R; fe += 1.6 + random() * 0.5) {
        const [Te, an] = P(U, mt - 0.6 + (random() - 0.5) * 0.8, fe)
        if (!R(U, Te, an, 1.6) || nearSite(Te, an, 1) || Jt.length >= 8)
          continue
        const xn = at('bent', Te, an, U.a + (random() - 0.5) * 0.5)
        Jt.push({ it: xn, x: Te, y: an, h: U.a, ph: random() * 9 })
        Ce++
        if (random() < 0.5) {
          const [yn, Ke] = P(U, mt - 2.2 - random() * 2, fe + (random() - 0.5))
          if (R(U, yn, Ke, 1))
            K.add(
              St,
              groundTransform(
                yn,
                Ke,
                U.a + Math.PI / 2 + (random() - 0.5) * 0.6,
                1,
                0.05
              )
            )
        }
      }
      if (Jt.length) Ht.push(Jt)
      const oe = []
      for (let fe = -U.R; fe <= U.R; fe += 1) {
        const [Te, an] = P(U, mt - 4.5, fe)
        if (R(U, Te, an, 1.6)) oe.push([Te, an])
      }
      if (oe.length > 6) {
        const fe = at('pole', oe[0][0], oe[0][1], 0)
        ne.push({
          it: fe,
          path: new FarmAnimation([...oe, ...oe.slice().reverse()], true),
          ph: random() * 40,
          v: speed.walk * 0.56,
          dy: 0,
        })
      }
    }
  }
  a('transplanters', se)
  a('reapers', Ce)
  a('carriers', ne.length)
  o.push((U, Z) => {
    for (const H of Ht)
      for (const ot of H) {
        const ut = Math.sin(Z * 0.35 + ot.ph)
        ft(
          'bent',
          ot.it,
          ot.x + Math.cos(ot.h) * ut * 0.25,
          ot.y + Math.sin(ot.h) * ut * 0.25,
          ot.h,
          0.05 + Math.max(0, Math.sin(Z * 1.6 + ot.ph)) * 0.05
        )
        ot.it.pitch = Math.sin(Z * 1.6 + ot.ph) * 0.06
        Y.bent.write(ot.it)
      }
    for (const H of ne) {
      const ot = H.ph + Z * H.v
      const [ut, mt] = H.path.at(ot)
      const At = H.path.head(ot, 0.8)
      ft(
        'pole',
        H.it,
        ut,
        mt,
        At,
        H.dy + Math.abs(Math.sin(Z * 5 + H.ph)) * 0.05
      )
      Y.pole.write(H.it)
    }
  })
  const dn = new FarmInstances(
    mergeParts(whiteFigure()),
    cropMaterial(260, 480, 0.6),
    { moving: true, depth: depthMaterial(260, 480) }
  )
  const En = []
  for (const [U] of [...D].filter(
    ([Z, H]) =>
      (H === 'harvest' && Z.stubble) || H === 'level' || H === 'planted'
  )) {
    if (En.length >= 6 || random() < 0.35) continue
    const Z = []
    const H = Math.min(U.R * 0.38, 13)
    const ot = Math.min(U.R * 0.26, 8)
    for (let It = 0; It < 24; It++) {
      const Lt = (It / 24) * tau
      const [Gt, Jt] = P(U, Math.cos(Lt) * H, Math.sin(Lt) * ot)
      if (!R(U, Gt, Jt, 1.6) || nearSite(Gt, Jt, 2)) {
        Z.length = 0
        break
      }
      Z.push([Gt, Jt])
    }
    if (Z.length < 24) continue
    const ut = new FarmAnimation(Z, true)
    const mt = []
    for (let It = 0; It < 30; It++)
      mt.push({
        it: dn.add(new Vector3(), 0, 0.95 + random() * 0.2),
        b: -random() * 5.5,
        s: (random() - 0.5) * 3.2 * (0.4 + random() * 0.6),
        ph: random() * 9,
      })
    const At = rt(U.cx, U.cy, 0, { tunic: '#e9e0cb' })
    const Ct = ct.add(new Vector3(), 0, 1)
    En.push({
      path: ut,
      ducks: mt,
      man: At,
      stick: Ct,
      ph: random() * ut.L,
      v: speed.walk * 0.44,
      dy: D.get(U) === 'harvest' ? 0.05 : 0.2,
    })
  }
  a('duckFlocks', En.length)
  o.push((U, Z) => {
    for (const H of En) {
      const ot = H.ph + Z * H.v
      for (const oe of H.ducks) {
        const fe = ot + oe.b
        const [Te, an] = H.path.at(fe)
        const xn = H.path.head(fe, 1)
        const [yn, Ke] = segment(
          Te,
          an,
          xn,
          Math.sin(Z * 2 + oe.ph) * 0.12,
          oe.s * (1 + oe.b * 0.08)
        )
        oe.it.p.set(worldX(yn), groundHeight(yn, Ke) + H.dy, worldZ(Ke))
        oe.it.rot = -xn + Math.sin(Z * 3 + oe.ph) * 0.35
        dn.write(oe.it)
      }
      const ut = ot - 7.5
      const [mt, At] = H.path.at(ut)
      const Ct = H.path.head(ut, 1)
      O(H.man, mt, At, Ct)
      const [It, Lt] = segment(mt, At, Ct, 0.3, 0.35)
      const [Gt, Jt] = segment(mt, At, Ct, 3.6, 0.9)
      yt(
        H.stick,
        Q.set(worldX(It), groundHeight(It, Lt) + 1.2, worldZ(Lt)),
        lt.set(worldX(Gt), groundHeight(Gt, Jt) + 2.4, worldZ(Jt)),
        0.045
      )
      ct.write(H.stick)
    }
    dn.dirty()
  })
  let Ye = 0
  for (const U of p) {
    if (Ye >= 30) break
    const Z = D.get(U)
    if (
      !(
        Z === 'planted' ||
        Z === 'trans' ||
        (Z === 'harvest' && !U.stubble) ||
        U.kind === cropTypes.DENSE
      ) ||
      random() > 0.42
    )
      continue
    const H = U.poly[Math.floor(random() * U.poly.length)]
    const ot = U.cx + (H[0] - U.cx) * 0.55
    const ut = U.cy + (H[1] - U.cy) * 0.55
    if (!R(U, ot, ut, 2.5) || nearSite(ot, ut, 3) || v(ot, ut, 2.5)) continue
    const mt = random() * tau
    V.add(
      it,
      groundTransform(ot, ut, mt, 1, U.kind === cropTypes.DENSE ? 0 : 0.1)
    )
    context.people.add({
      p: groundPoint(ot, ut, 3.58),
      rot: -mt,
      tunic: G[Math.floor(random() * 4)],
      scale: 0.72,
    })
    Wt(ot, ut, 2)
    Ye++
  }
  a('paran', Ye)
  yield 'farms:threshing'
  const Bi = []
  const Ki = []
  const zr = (U, Z, H) => {
    V.add(Et, groundTransform(U, Z, H, 1, 0))
    Wt(U, Z, 8.5)
    const ot = 3 + (random() < 0.5 ? 1 : 0)
    const ut = {
      x: U,
      y: Z,
      base: groundHeight(U, Z) + 0.34,
      oxen: [],
      ph: random() * tau,
      w: 0.27 + random() * 0.06,
    }
    for (let mt = 0; mt < ot; mt++)
      ut.oxen.push([st(U, Z, 0, 6), 1.25 + mt * 1.15])
    ut.rope = ct.add(new Vector3(), 0, 1)
    ut.man = rt(U + 4.5, Z, 0)
    Bi.push(ut)
    for (const mt of [0, 1]) {
      const [At, Ct] = segment(U, Z, H, 7.6 + mt * 0.6, -1.3 + mt * 3.6)
      const It = at('winnow', At, Ct, H + Math.PI * 0.5 + (mt ? Math.PI : 0))
      Ki.push(It)
      const [Lt, Gt] = segment(
        At,
        Ct,
        H + Math.PI * 0.5 + (mt ? Math.PI : 0),
        0.75,
        0
      )
      context.puffs.emitter(groundPoint(Lt, Gt, 1.3), {
        size: 1,
        rate: 0.7,
        life: 2.4,
        rise: -0.2,
        spread: 0.3,
        drift: new Vector3(0.7, 0, 0.2),
      })
    }
  }
  let os = 0
  for (const [U, Z] of world.farms) {
    if (nearSite(U, Z, 10) || U > 1750) continue
    for (let ot = 0; ot < 18; ot++) {
      const ut = random() * tau
      const mt = 17 + random() * 12
      const At = U + Math.cos(ut) * mt
      const Ct = Z + Math.sin(ut) * mt
      if (!m(At, Ct, 8)) continue
      zr(At, Ct, random() * tau)
      os++
      break
    }
  }
  const Gr = [
    [781, 535, 20],
    [1181, 309, 20],
    [1347, 319, 20],
    [1249, 939, 18],
    [1033, 763, 18],
  ]
  for (const [U, Z, H] of Gr) {
    let ot = 0
    for (let ut = 0; ut < 40 && ot < 3; ut++) {
      const mt = random() * tau
      const At = random() * (H - 7)
      const Ct = U + Math.cos(mt) * At
      const It = Z + Math.sin(mt) * At
      if (!m(Ct, It, 8)) continue
      zr(Ct, It, random() * tau)
      ot++
      os++
    }
    for (let ut = 0; ut < 30; ut++) {
      const mt = random() * tau
      const At = H * (0.5 + random() * 0.6)
      const Ct = U + Math.cos(mt) * At
      const It = Z + Math.sin(mt) * At
      if (!m(Ct, It, 2.4)) continue
      if (ut % 3 === 0) {
        V.add(N, groundTransform(Ct, It, random() * tau))
        Wt(Ct, It, 3)
      } else {
        V.add(
          q[ut % 2],
          groundTransform(Ct, It, random() * tau, 0.95 + random() * 0.1)
        )
        Wt(Ct, It, 1.6)
      }
    }
  }
  a('threshingFloors', os)
  o.push((U, Z) => {
    for (const H of Bi) {
      const ot = H.ph + Z * H.w
      let ut = 0
      let mt = 0
      for (const [It, Lt] of H.oxen) {
        const Gt = H.x + Math.cos(ot) * Lt
        const Jt = H.y + Math.sin(ot) * Lt
        It.p.set(worldX(Gt), H.base, worldZ(Jt))
        It.rot = -(ot + Math.PI / 2)
        J.write(It)
        ut = Gt
        mt = Jt
      }
      yt(
        H.rope,
        Q.set(worldX(H.x), H.base + 1.6, worldZ(H.y)),
        lt.set(worldX(ut), H.base + 1.45, worldZ(mt)),
        0.04
      )
      ct.write(H.rope)
      const At = ot - 0.42
      const Ct = H.oxen[H.oxen.length - 1][1] + 0.6
      O(
        H.man,
        H.x + Math.cos(At) * Ct,
        H.y + Math.sin(At) * Ct,
        At + Math.PI / 2,
        0.34
      )
    }
  })
  yield 'farms:machines'
  const vo = []
  const $o = (U, Z, H) => vo.every(([ot, ut]) => Math.hypot(ot - U, ut - Z) > H)
  const wo = (U, Z, H) => {
    for (let ot = 0; ot < 8; ot++) {
      const ut = (ot / 8) * tau
      const mt = M(U + Math.cos(ut) * H, Z + Math.sin(ut) * H)
      if (mt && mt.kind <= 5 && mt.kind !== cropTypes.MEADOW) return true
    }
    return false
  }
  const _i = (U, Z) => {
    const H = M(U, Z)
    return (
      !H ||
      H.kind === cropTypes.MEADOW ||
      H.kind === cropTypes.FALLOW ||
      (H.kind === cropTypes.PLOUGH && !D.has(H))
    )
  }
  const ci = []
  for (let U = 10; U < world.H - 10; U += 9)
    for (let Z = 10; Z < 1750; Z += 9)
      ci.push([Z + (random() - 0.5) * 6, U + (random() - 0.5) * 6])
  for (let U = ci.length - 1; U > 0; U--) {
    const Z = Math.floor(random() * (U + 1))
    ;[ci[U], ci[Z]] = [ci[Z], ci[U]]
  }
  const La = [
    [835, 719],
    [1047, 671],
    [1257, 723],
    [1433, 665],
    [1397, 601],
  ]
  ci.unshift(...La)
  const Eo = new FarmInstances(
    mergeParts(bucketModel()),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const bo = []
  for (const [U, Z] of ci) {
    if (bo.length >= 12) break
    if (!$o(U, Z, 46) || !_i(U, Z) || !wo(U, Z, 14)) continue
    const H = random() * tau
    const ot = [
      [0, 0, 3.2],
      [6, 0, 3],
      [12, 0, 3],
      [17, 0, 2.2],
      [2.4, 5.8, 1.6],
    ].map(([mt, At, Ct]) => [...segment(U, Z, H, mt, At), Ct])
    if (!ot.every(([mt, At, Ct]) => m(mt, At, Ct) && _i(mt, At))) continue
    V.add(meshParts(squareBase()), groundTransform(U, Z, H))
    for (const [mt, At, Ct] of ot) Wt(mt, At, Ct + 0.5)
    vo.push([U, Z])
    const ut = {
      x: U,
      y: Z,
      h: H,
      base: groundHeight(U, Z),
      oxen: [st(U, Z, H, 0), st(U, Z, H, 0)],
      ph: random() * 22,
      b: Eo.add(new Vector3(), 0, 1),
      ropes: [
        ct.add(new Vector3()),
        ct.add(new Vector3()),
        ct.add(new Vector3()),
      ],
    }
    ut.man = rt(U, Z, 0)
    bo.push(ut)
  }
  a('kavalai', bo.length)
  const ka = 22
  o.push((U, Z) => {
    for (const H of bo) {
      const ot = ((Z + H.ph) % ka) / ka
      let ut
      let mt
      let At
      if (ot < 0.42) {
        ut = MathUtils.lerp(4.6, 14.2, MathUtils.smoothstep(ot, 0, 0.42))
        mt = 0
        At = 5
      } else if (ot < 0.5) {
        ut = 14.2
        mt = ((ot - 0.42) / 0.08) * Math.PI
        At = 3
      } else if (ot < 0.92) {
        ut = MathUtils.lerp(14.2, 4.6, MathUtils.smoothstep(ot, 0.5, 0.92))
        mt = Math.PI
        At = 5
      } else {
        ut = 4.6
        mt = Math.PI + ((ot - 0.92) / 0.08) * Math.PI
        At = 3
      }
      const Ct = H.h + mt
      H.oxen.forEach((Ks, Ue) => {
        const [Tn, Jn] = segment(H.x, H.y, H.h, ut, 0)
        const [Ls, Ao] = segment(Tn, Jn, Ct, 0, Ue ? 0.48 : -0.48)
        pt(Ks, Ls, Ao, Ct)
        if (Ks.r !== At) {
          J.rate(Ks, At)
          Ks.r = At
        }
      })
      const It =
        ot < 0.42
          ? MathUtils.smoothstep(ot, 0, 0.42)
          : ot < 0.5
            ? 1
            : 1 - MathUtils.smoothstep(ot, 0.5, 0.92)
      const Lt = H.base + MathUtils.lerp(-0.6, 3.55, It)
      const [Gt, Jt] = segment(H.x, H.y, H.h, 0.35, 0)
      H.b.p.set(worldX(Gt), Lt, worldZ(Jt))
      H.b.rot = -H.h
      H.b.pitch =
        ot > 0.4 && ot < 0.52
          ? -0.9 * Math.sin(((ot - 0.4) / 0.12) * Math.PI)
          : 0
      Eo.write(H.b)
      const [oe, fe] = segment(H.x, H.y, H.h, ut + (mt < 1 ? 0.95 : -0.95), 0)
      const [Te, an] = segment(H.x, H.y, H.h, 1.4500000000000002, 0)
      const [xn, yn] = segment(H.x, H.y, H.h, 0.35, 0)
      const [Ke, Ri] = segment(H.x, H.y, H.h, 1.78, 0)
      yt(
        H.ropes[0],
        Q.set(worldX(oe), H.base + 1.45, worldZ(fe)),
        lt.set(worldX(Te), H.base + 4.3, worldZ(an)),
        0.05
      )
      ct.write(H.ropes[0])
      yt(
        H.ropes[1],
        Q.set(worldX(xn), H.base + 4.3, worldZ(yn)),
        lt.set(worldX(xn), Lt + 0.15, worldZ(yn)),
        0.05
      )
      ct.write(H.ropes[1])
      yt(
        H.ropes[2],
        Q.set(worldX(oe), H.base + 1.3, worldZ(fe)),
        lt.set(worldX(Ke), H.base + 1, worldZ(Ri)),
        0.035
      )
      ct.write(H.ropes[2])
      const [To, So] = segment(H.x, H.y, H.h, ut + (mt < 1 ? -2.3 : 2.3), 0.6)
      O(H.man, To, So, Ct)
    }
    Eo.dirty()
  })
  const tr = new FarmInstances(
    mergeParts(frameModel()).rotateY(Math.PI / 2),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const j = new FarmInstances(
    mergeParts(poleModel()),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const vt = []
  for (const [U, Z] of ci) {
    if (vt.length >= 9) break
    if (!$o(U, Z, 46) || !_i(U, Z) || !wo(U, Z, 12)) continue
    const H = random() * tau
    const ot = [
      [0, 0, 2.8],
      [6, 0, 4.3],
      [6, 3.2, 1.5],
      [6, -3.2, 1.5],
      [9.2, 0, 1.5],
      [-1.3, 6, 1.6],
    ].map(([It, Lt, Gt]) => [...segment(U, Z, H, It, Lt), Gt])
    if (!ot.every(([It, Lt, Gt]) => m(It, Lt, Gt) && _i(It, Lt))) continue
    V.add(meshParts(roundBase()), groundTransform(U, Z, H))
    for (const [It, Lt, Gt] of ot) Wt(It, Lt, Gt + 0.5)
    vo.push([U, Z])
    const ut = groundHeight(U, Z)
    const [mt, At] = segment(U, Z, H, 6, 0)
    const Ct = {
      x: U,
      y: Z,
      h: H,
      cx: mt,
      cy: At,
      base: ut,
      w: 0.3 + random() * 0.06,
      ph: random() * tau,
      wheel: tr.add(groundPoint(U, Z, 2.45), -H, 1),
      sweep: j.add(groundPoint(mt, At, 0.04), 0, 1),
      ox: st(mt, At, 0, 4.6),
    }
    Ct.wheel.p.y = ut + 2.45
    Ct.sweep.p.y = ut + 0.04
    vt.push(Ct)
  }
  a('persianWheels', vt.length)
  o.push((U, Z) => {
    for (const H of vt) {
      const ot = H.ph + Z * H.w
      H.sweep.rot = -ot
      j.write(H.sweep)
      H.wheel.quat = (H.wheel.quat || new Quaternion()).setFromEuler(
        rotation.set(ot * 2.4, -H.h, 0, 'YXZ')
      )
      tr.write(H.wheel)
      const ut = ot - 0.3
      const mt = H.cx + Math.cos(ut) * 3.25
      const At = H.cy + Math.sin(ut) * 3.25
      pt(H.ox, mt, At, ut + Math.PI / 2, 0.3)
    }
    j.dirty()
    tr.dirty()
  })
  yield 'farms:crafts'
  const Pt = []
  for (const U of world.hamlets) {
    const Z = U.street
    if (U.x > 1750) continue
    for (let H = 2; H < Z.length - 2; H += 2) {
      const [ot, ut] = Z[H - 1]
      const [mt, At] = Z[H + 1]
      const Ct = Math.hypot(mt - ot, At - ut) || 1
      const It = -(At - ut) / Ct
      const Lt = (mt - ot) / Ct
      for (const Gt of [-1, 1])
        for (const Jt of [10, 13, 16, 19, 22])
          Pt.push({
            hm: U,
            x: Z[H][0] + It * Gt * Jt,
            y: Z[H][1] + Lt * Gt * Jt,
            h: Math.atan2(-Lt * Gt, -It * Gt),
          })
    }
  }
  for (let U = Pt.length - 1; U > 0; U--) {
    const Z = Math.floor(random() * (U + 1))
    ;[Pt[U], Pt[Z]] = [Pt[Z], Pt[U]]
  }
  const Dt = new Map()
  const wt = (U, Z, H, ot = []) => {
    const ut = []
    for (const mt of Pt) {
      if (ut.length >= H) break
      const At = Dt.get(mt.hm) || []
      if (At.includes(Z) || At.length >= 3) continue
      if (
        !m(mt.x, mt.y, U) ||
        !_i(mt.x, mt.y) ||
        !_i(...segment(mt.x, mt.y, mt.h, 0, U * 0.8)) ||
        !_i(...segment(mt.x, mt.y, mt.h, 0, -U * 0.8))
      )
        continue
      if (
        !ot.every(([Ct, It, Lt]) => {
          const [Gt, Jt] = segment(mt.x, mt.y, mt.h, Ct, It)
          return m(Gt, Jt, Lt) && _i(Gt, Jt)
        })
      )
        continue
      Dt.set(mt.hm, [...At, Z])
      Wt(mt.x, mt.y, U + 0.5)
      ut.push(mt)
    }
    return ut
  }
  const qt = new FarmInstances(
    mergeParts(plankModel()),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const $t = new FarmInstances(
    mergeParts(millArm()),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const ue = []
  for (const U of wt(5.6, 'chekku', 9)) {
    V.add(meshParts(circularPlatform()), groundTransform(U.x, U.y, U.h))
    const Z = groundHeight(U.x, U.y)
    const H = {
      x: U.x,
      y: U.y,
      base: Z,
      w: 0.2 + random() * 0.05,
      ph: random() * tau,
      sw: qt.add(groundPoint(U.x, U.y), 0, 1),
      ox: st(U.x, U.y, 0, 4.2),
      man: at('sit', U.x, U.y, 0),
      R: 5.3,
      inst: qt,
    }
    ue.push(H)
    const [ot, ut] = segment(U.x, U.y, U.h, -2, 3.4)
    rt(ot, ut, U.h + 2, { tunic: z[Math.floor(random() * 6)] })
  }
  a('chekku', ue.length)
  let me = 0
  for (const [U, Z] of ci) {
    if (me >= 6) break
    if (!$o(U, Z, 40) || !_i(U, Z)) continue
    let H = false
    for (let oe = 0; oe < 8; oe++) {
      const fe = (oe / 8) * tau
      const Te = M(U + Math.cos(fe) * 13, Z + Math.sin(fe) * 13)
      if (Te && Te.kind === cropTypes.DENSE) H = true
    }
    if (!H) continue
    const ot = random() * tau
    const ut = [
      [0, 0, 5.4],
      [-9.6, 0, 3.6],
      [3.5, 3.5, 1.5],
      [-3.5, 3.5, 1.5],
      [3.5, -3.5, 1.5],
      [-3.5, -3.5, 1.5],
    ].map(([oe, fe, Te]) => [...segment(U, Z, ot, oe, fe), Te])
    if (!ut.every(([oe, fe, Te]) => m(oe, fe, Te) && _i(oe, fe))) continue
    V.add(meshParts(millBase()), groundTransform(U, Z, ot))
    for (const [oe, fe, Te] of ut) Wt(oe, fe, Te + 0.5)
    vo.push([U, Z])
    const mt = groundHeight(U, Z)
    ue.push({
      x: U,
      y: Z,
      base: mt,
      w: 0.22 + random() * 0.05,
      ph: random() * tau,
      sw: $t.add(groundPoint(U, Z), 0, 1),
      ox: st(U, Z, 0, 4.4),
      R: 5,
      inst: $t,
    })
    const [At, Ct] = segment(U, Z, ot, 0.6, -1.1)
    rt(At, Ct, ot + Math.PI / 2)
    const [It, Lt] = segment(U, Z, ot, -9.6, 0)
    context.puffs.emitter(groundPoint(It, Lt, 1.6), {
      size: 2.2,
      rate: 1.1,
      life: 6,
      rise: 1.6,
      spread: 1,
    })
    const [Gt, Jt] = segment(U, Z, ot, -9.6, 2.6)
    rt(Gt, Jt, ot - Math.PI / 2, { tunic: z[Math.floor(random() * 6)] })
    me++
  }
  a('caneMills', me)
  o.push((U, Z) => {
    for (const H of ue) {
      const ot = H.ph + Z * H.w
      H.sw.rot = -ot
      H.inst.write(H.sw)
      const ut = ot - 1 / H.R
      const mt = H.x + Math.cos(ut) * H.R
      const At = H.y + Math.sin(ut) * H.R
      pt(H.ox, mt, At, ut + Math.PI / 2, 0.3)
      if (H.man) {
        const Ct = H.x + Math.cos(ot) * 3.2
        const It = H.y + Math.sin(ot) * 3.2
        H.man.p.set(worldX(Ct), H.base + 0.41, worldZ(It))
        H.man.rot = -(ot + Math.PI / 2)
        Y.sit.write(H.man)
      }
    }
    qt.dirty()
    $t.dirty()
  })
  const _e = meshParts(canopy())
  const Ie = meshParts(diskModel())
  let xe = 0
  const Ge = []
  const tn = wt(4.6, 'potter', 6, [
    [-2.5, 4.2, 1.8],
    [3.4, 0, 1.6],
  ])
  for (const [U, Z] of ci) {
    if (tn.length >= 5) break
    const H = world.hamlets.find(
      (mt) => mt.x < 1750 && Math.hypot(mt.x - U, mt.y - Z) < 55
    )
    if (!H || tn.some((mt) => Math.hypot(mt.x - U, mt.y - Z) < 120)) continue
    const ot = Math.atan2(H.y - Z, H.x - U)
    if (
      ![
        [0, 0, 4.6],
        [-2.5, 4.2, 1.8],
        [3.4, 0, 1.6],
      ]
        .map(([mt, At, Ct]) => [...segment(U, Z, ot, mt, At), Ct])
        .every(([mt, At, Ct]) => m(mt, At, Ct) && _i(mt, At))
    )
      continue
    Wt(U, Z, 5)
    tn.push({ hm: H, x: U, y: Z, h: ot })
  }
  for (const U of tn) {
    const { x: Z, y: H, h: ot } = U
    Ge.push([Math.round(Z), Math.round(H)])
    K.add(Ie, groundTransform(Z, H, ot))
    at('sit', ...segment(Z, H, ot, -0.9, 0), ot, { color: '#e9e0cb' })
    const [ut, mt] = segment(Z, H, ot, -2.5, 4.2)
    V.add(_e, groundTransform(ut, mt, ot + 1.2))
    context.puffs.emitter(groundPoint(ut, mt, 1.9), {
      size: 1.6,
      rate: 0.6,
      life: 5,
      rise: 1.3,
    })
    const At = []
    for (const [Ct, It] of [
      [-2.4, -2],
      [1.6, -2],
      [-2.4, 1.6],
      [1.6, 1.6],
    ])
      At.push([box(0.18, 2.6, 0.18), wood, transform(Ct, 1.3, It)])
    At.push([hipRoof(5.4, 5, 2), thatch, transform(-0.4, 2.55, -0.2)])
    V.add(meshParts(At), groundTransform(Z, H, ot))
    for (let Ct = 0; Ct < 3; Ct++)
      for (let It = 0; It < 7; It++) {
        const [Lt, Gt] = segment(Z, H, ot, 2.8 + Ct * 0.85, -3 + It * 0.85)
        K.add(
          Ct === 2 && It === 3 ? Xt : Ct === 0 ? Ot : Mt,
          groundTransform(Lt, Gt, random() * tau)
        )
      }
    xe++
  }
  a('potters', xe)
  const en = []
  for (const U of world.hamlets) {
    if (en.length >= 4 || random() < 0.5) continue
    const Z = U.street
    let H = null
    for (let Lt = 0; Lt < Z.length - 1 && !H; Lt++) {
      let Gt = 0
      let Jt = Lt
      const oe = Math.atan2(Z[Lt + 1][1] - Z[Lt][1], Z[Lt + 1][0] - Z[Lt][0])
      while (Jt < Z.length - 1) {
        const fe = Math.atan2(Z[Jt + 1][1] - Z[Jt][1], Z[Jt + 1][0] - Z[Jt][0])
        if (Math.abs(Math.atan2(Math.sin(fe - oe), Math.cos(fe - oe))) > 0.16)
          break
        Gt += Math.hypot(Z[Jt + 1][0] - Z[Jt][0], Z[Jt + 1][1] - Z[Jt][1])
        Jt++
        if (Gt > 22) {
          H = [Z[Lt], Z[Jt], oe, Gt]
          break
        }
      }
    }
    if (!H) continue
    const [[ot, ut], , mt, At] = H
    if (
      nearSite(ot, ut, 14) ||
      world.chapels.some(([Lt, Gt]) => Math.hypot(Lt - ot, Gt - ut) < 18)
    )
      continue
    const Ct = []
    for (let Lt = 0; Lt <= At + 0.01; Lt += At / 4)
      for (const Gt of [-1, 1])
        Ct.push([box(0.08, 1.2, 0.08), darkWood, transform(Lt, 0.6, Gt * 0.45)])
    for (let Lt = 0; Lt <= At + 0.01; Lt += At / 4)
      Ct.push([box(0.08, 0.08, 1), darkWood, transform(Lt, 1.1, 0)])
    for (let Lt = 0; Lt < 9; Lt++)
      Ct.push([
        box(At, 0.025, 0.025),
        white,
        transform(At / 2, 1 + (Lt % 2) * 0.05, -0.4 + Lt * 0.1),
      ])
    const It = new Matrix4().compose(
      new Vector3(worldX(ot), groundHeight(ot, ut), worldZ(ut)),
      new Quaternion().setFromEuler(new Euler(0, -mt, 0)),
      new Vector3(1, 1, 1)
    )
    V.add(meshParts(Ct), It)
    for (let Lt = 0; Lt < 2; Lt++) {
      const Gt = rt(ot, ut, mt, { tunic: '#f3ecd9' })
      en.push({
        it: Gt,
        x0: ot,
        y0: ut,
        a0: mt,
        L: At,
        ph: random() * 30,
        side: Lt ? 0.9 : -0.9,
      })
    }
  }
  a('warpStreets', en.length / 2)
  o.push((U, Z) => {
    for (const H of en) {
      const ot = (Z * 0.9 + H.ph) % (H.L * 2)
      const ut = ot < H.L ? ot : 2 * H.L - ot
      const [mt, At] = segment(H.x0, H.y0, H.a0, ut, H.side)
      O(H.it, mt, At, H.a0 + (ot < H.L ? 0 : Math.PI))
    }
  })
  let Yn = 0
  let je = 0
  for (const [U, Z, H, , ot] of world.houses) {
    if (random() > 0.55 || nearSite(U, Z, 6) || U > 1750) continue
    const ut = (H * Math.PI) / 180
    const mt = Math.sin(ut)
    const At = -Math.cos(ut)
    const Ct = Math.cos(ut)
    const It = Math.sin(ut)
    const Lt = 4.2 * (ot || 1)
    for (const Gt of random() < 0.4 ? [-1, 1] : [random() < 0.5 ? -1 : 1]) {
      const Jt = U + mt * Lt + Ct * Gt * 1.6
      const oe = Z + At * Lt + It * Gt * 1.6
      if (v(Jt, oe, 1.3) || !y(Jt, oe, 1.2)) continue
      V.add(
        q[Math.floor(random() * 2)],
        groundTransform(Jt, oe, random() * tau, 0.85 + random() * 0.2)
      )
      Wt(Jt, oe, 1.3)
      Yn++
    }
  }
  for (const [U, Z] of world.farms) {
    if (nearSite(U, Z, 10)) continue
    for (let At = 0; At < 6; At++) {
      const Ct = random() * tau
      const It = 12 + random() * 6
      const Lt = U + Math.cos(Ct) * It
      const Gt = Z + Math.sin(Ct) * It
      if (!m(Lt, Gt, 2.6)) continue
      if (At % 2 === 0) {
        V.add(N, groundTransform(Lt, Gt, random() * tau, 0.9 + random() * 0.15))
        je++
        Wt(Lt, Gt, 2.8)
      } else {
        V.add(q[1], groundTransform(Lt, Gt, random() * tau))
        Yn++
        Wt(Lt, Gt, 1.5)
      }
    }
  }
  a('granaries', Yn)
  a('strawStages', je)
  yield 'farms:tanks'
  const Me = []
  let Ji = 0
  const Qe = (U, Z, H, ot, ut) => {
    const mt = U.length
    const At = []
    for (let It = 0; It < mt; It++) {
      const [Lt, Gt] = U[It]
      const Jt = Math.atan2(Gt - H, Lt - Z)
      const oe = Math.cos(Jt)
      const fe = Math.sin(Jt)
      const Te = MathUtils.smoothstep(Math.cos(Jt - ut), 0.15, 0.6)
      const an = (So, Ks) =>
        new Vector3(worldX(Lt + oe * So), Ks, worldZ(Gt + fe * So))
      const xn = ot + 0.32 + Te * 0.55
      const yn = Math.max(0, ot - groundHeight(Lt + oe * 3, Gt + fe * 3))
      const Ke = 2.4 + Te * 2.2 + yn * 1.6
      const Ri = Lt + oe * Ke
      const To = Gt + fe * Ke
      At.push([
        an(0, ot - 0.7),
        an(0, ot + 0.15),
        an(0.6 + Te * 0.4, xn),
        an(1.2 + Te * 0.9, xn),
        new Vector3(
          worldX(Ri),
          Math.min(groundHeight(Ri, To) + 0.2, xn - 0.1),
          worldZ(To)
        ),
      ])
    }
    const Ct = (It, Lt) => {
      const Gt = []
      const Jt = At[0]
      const oe = At[1]
      const fe = new Vector3()
        .subVectors(Jt[Lt], Jt[It])
        .cross(new Vector3().subVectors(oe[Lt], Jt[It]))
      const Te =
        It === 0
          ? new Vector3(worldX(Z), 0, worldZ(H)).sub(Jt[0]).setY(0)
          : new Vector3(0, 1, 0)
      const an = fe.dot(Te) < 0
      for (let yn = 0; yn < mt; yn++) {
        const Ke = At[yn]
        const Ri = At[(yn + 1) % mt]
        if (an) Gt.push(Ke[It], Ri[Lt], Ke[Lt], Ke[It], Ri[It], Ri[Lt])
        else Gt.push(Ke[It], Ke[Lt], Ri[Lt], Ke[It], Ri[Lt], Ri[It])
      }
      const xn = new BufferGeometry().setFromPoints(Gt)
      xn.computeVertexNormals()
      return xn
    }
    return [
      [Ct(0, 1), wheat],
      [Ct(1, 2), '#d3c6a6'],
      [Ct(2, 3), '#cbbd9b'],
      [Ct(3, 4), wheat],
    ]
  }
  clearings.forEach(([U, Z], H) => {
    if (nearSite(U, Z, 14)) return
    const ot = 12 + random() * 2
    const ut = 8.5 + random() * 1.5
    const mt = random() * Math.PI
    const At = []
    for (let Ue = 0; Ue < 36; Ue++) {
      const Tn = (Ue / 36) * tau
      const Jn = 1 + 0.08 * Math.sin(Tn * 3 + H) + 0.05 * Math.cos(Tn * 5)
      const Ls = Math.cos(Tn) * ot * Jn
      const Ao = Math.sin(Tn) * ut * Jn
      At.push([
        U + Ls * Math.cos(mt) - Ao * Math.sin(mt),
        Z + Ls * Math.sin(mt) + Ao * Math.cos(mt),
      ])
    }
    let Ct = -1e9
    for (const [Ue, Tn] of At) Ct = Math.max(Ct, groundHeight(Ue, Tn))
    for (let Ue = 0; Ue < 20; Ue++)
      Ct = Math.max(
        Ct,
        groundHeight(U + (random() - 0.5) * ot, Z + (random() - 0.5) * ut)
      )
    const It = Ct + 0.25
    const Lt = polygonGeometry(At, {
      maxEdge: 5,
      lift: 0,
      height: () => It,
      attrs: { aAngle: mt, aKind: 3, aTone: 0 },
    })
    const Gt = Lt.attributes.position.count
    const Jt = new Float32Array(Gt * 2)
    for (let Ue = 0; Ue < Gt; Ue++) {
      Jt[Ue * 2] = U
      Jt[Ue * 2 + 1] = Z
    }
    Lt.setAttribute('aUV', new BufferAttribute(Jt, 2))
    he.push(Lt)
    let oe = 0
    let fe = 1e9
    for (const [Ue, Tn] of At) {
      const Jn = groundHeight(Ue, Tn)
      if (Jn < fe) {
        fe = Jn
        oe = Math.atan2(Tn - Z, Ue - U)
      }
    }
    const Te = oe
    V.add(meshParts(Qe(At, U, Z, It, Te)), new Matrix4())
    const [an, xn] = [
      U + Math.cos(Te) * (ot * 0.62),
      Z + Math.sin(Te) * (ut * 0.62),
    ]
    const yn = It - 1.2
    V.add(
      meshParts(timberFrame(3.6)),
      new Matrix4().compose(
        new Vector3(worldX(an), yn, worldZ(xn)),
        new Quaternion().setFromEuler(new Euler(0, -Te, 0)),
        new Vector3(1, 1, 1)
      )
    )
    const Ke = Te + Math.PI
    const [Ri, To] = [
      U + Math.cos(Ke) * (ot * 0.92),
      Z + Math.sin(Ke) * (ut * 0.92),
    ]
    const So = []
    for (let Ue = 0; Ue < 4; Ue++)
      So.push([box(1.1, 0.5, 4.2), stone, transform(Ue * 0.9, -Ue * 0.35, 0)])
    V.add(
      meshParts(So),
      new Matrix4().compose(
        new Vector3(worldX(Ri), It + 0.25, worldZ(To)),
        new Quaternion().setFromEuler(new Euler(0, -(Ke + Math.PI), 0)),
        new Vector3(1, 1, 1)
      )
    )
    for (let Ue = 0; Ue < 3; Ue++) {
      const [Tn, Jn] = [
        Ri +
          Math.cos(Ke) * (1.5 + Ue * 0.4) +
          Math.cos(Ke + 1.57) * (Ue - 1) * 1.3,
        To +
          Math.sin(Ke) * (1.5 + Ue * 0.4) +
          Math.sin(Ke + 1.57) * (Ue - 1) * 1.3,
      ]
      Y.pot.add(
        new Vector3(
          worldX(Tn),
          Math.max(groundHeight(Tn, Jn), It + 0.4),
          worldZ(Jn)
        ),
        -(Ke + Math.PI),
        1,
        ht()
      )
    }
    const Ks = H === 1 ? 3 : 5
    for (let Ue = 0; Ue < Ks; Ue++) {
      const Tn = random() * tau
      const Jn = random() * 0.5
      const Ls = U + Math.cos(Tn) * ot * Jn
      const Ao = Z + Math.sin(Tn) * ut * Jn
      const $h = random() * tau
      V.add(
        meshParts(groundShadow()),
        new Matrix4().compose(
          new Vector3(worldX(Ls), It - 0.25, worldZ(Ao)),
          new Quaternion().setFromEuler(new Euler(0, -$h, 0)),
          new Vector3(1, 1, 1)
        )
      )
      if (Ue < 2) {
        const kf = Y.sit.add(
          new Vector3(worldX(Ls), It + 0.12, worldZ(Ao)),
          -($h + Math.PI / 2),
          0.62,
          G[Ue]
        )
        Me.push(kf)
      }
    }
    for (let Ue = 0; Ue < 3; Ue++) {
      const Tn = random() * tau
      const Jn = U + Math.cos(Tn) * ot * 0.85
      const Ls = Z + Math.sin(Tn) * ut * 0.85
      K.add(
        Nt,
        new Matrix4().compose(
          new Vector3(worldX(Jn), It - 0.3, worldZ(Ls)),
          new Quaternion().setFromEuler(new Euler(0, random() * tau, 0)),
          new Vector3(1.2, 1.2, 1.2)
        )
      )
    }
    if (H === 1)
      for (let Ue = 0; Ue < 16; Ue++) {
        const Tn = U + (random() - 0.5) * ot * 0.8
        const Jn = Z + (random() - 0.5) * ut * 0.8
        K.add(
          meshParts(whiteFigure()),
          new Matrix4().compose(
            new Vector3(worldX(Tn), It - 0.12, worldZ(Jn)),
            new Quaternion().setFromEuler(new Euler(0, random() * tau, 0)),
            new Vector3(1, 1, 1)
          )
        )
      }
    Wt(U, Z, ot + 3)
    Ji++
  })
  a('eris', Ji)
  const qn = []
  const js = groves.filter(
    ([U, Z, H]) => H > 7.5 && U < 1750 && !nearSite(U, Z, 4)
  )
  for (const [U, Z, H] of js) {
    if (qn.length >= 16) break
    if (qn.some((ut) => Math.hypot(ut.x - U, ut.y - Z) < 55) || random() < 0.4)
      continue
    const ot = at('climb', U, Z + 0.38, -Math.PI / 2, { color: '#e9e0cb' })
    qn.push({
      it: ot,
      x: U,
      y: Z,
      H,
      ph: random() * 60,
      base: groundHeight(U, Z) - 0.15,
    })
    for (const ut of [0.4, 2.5, 4.4])
      K.add(
        Ot,
        new Matrix4().compose(
          new Vector3(
            worldX(U) + Math.cos(ut) * 0.3,
            groundHeight(U, Z) + H - 1.1,
            worldZ(Z) + Math.sin(ut) * 0.3
          ),
          new Quaternion(),
          new Vector3(0.8, 0.8, 0.8)
        )
      )
    K.add(Mt, groundTransform(U + 0.9, Z + 0.6, random() * tau, 0.9))
  }
  a('tappers', qn.length)
  o.push((U, Z) => {
    for (const H of qn) {
      const ot = ((Z + H.ph) % 48) / 48
      const ut =
        ot < 0.35
          ? MathUtils.smoothstep(ot, 0, 0.35)
          : ot < 0.6
            ? 1
            : 1 - MathUtils.smoothstep(ot, 0.6, 0.95)
      const mt = H.base + 0.1 + ut * (H.H - 2.6)
      H.it.p.set(
        worldX(H.x),
        mt +
          Math.abs(Math.sin(Z * 3 + H.ph)) *
            0.08 *
            (ut > 0.02 && ut < 0.98 ? 1 : 0),
        worldZ(H.y) + 0.38
      )
      Y.climb.write(H.it)
    }
  })
  yield 'farms:folk'
  for (const [U, Z] of fieldPoints.slice(0, 30)) {
    if (random() < 0.25 || U > 1750) continue
    const H = U + (random() - 0.5) * 8
    const ot = Z + (random() - 0.5) * 8
    const ut = random() * tau
    rt(H, ot, ut, { tunic: G[Math.floor(random() * 4)], scale: 0.92 })
    const [mt, At] = segment(H, ot, ut, 0.35, 0.3)
    V.add(
      meshParts([[rod([0, 0, 0], [0.25, 2.3, 0], 0.035, 0.03, 4), darkWood]]),
      groundTransform(mt, At, ut)
    )
  }
  const Nn = []
  for (const [U, Z, H] of options.hearts || []) {
    if (nearSite(U, Z, 12)) continue
    const ot = (-H * Math.PI) / 180
    const ut = U + -4.6 * Math.cos(ot) + 6.2 * Math.sin(ot)
    const mt = Z - -4.6 * Math.sin(ot) + 6.2 * Math.cos(ot)
    for (let At = 0; At < 3; At++) {
      const Ct = random() * tau
      const It = 2.2 + random() * 0.8
      Y.pot.add(
        groundPoint(ut + Math.cos(Ct) * It, mt + Math.sin(Ct) * It),
        random() * tau,
        0.96,
        ht()
      )
    }
  }
  for (const U of world.hamlets) {
    const Z = U.street
    if (Z.length < 8 || nearSite(U.x, U.y, 20) || U.x > 1750) continue
    for (let H = 0; H < 3; H++) {
      const ot = Math.floor(random() * (Z.length - 6))
      const ut = Math.min(Z.length - 1, ot + 5 + Math.floor(random() * 10))
      const mt = Z.slice(ot, ut + 1).filter(([Lt, Gt]) => !nearSite(Lt, Gt, 2))
      if (mt.length < 4) continue
      const At = (random() - 0.5) * 2.4
      const Ct = mt.map(([Lt, Gt], Jt) => {
        const [oe, fe] = mt[Math.max(0, Jt - 1)]
        const [Te, an] = mt[Math.min(mt.length - 1, Jt + 1)]
        const xn = Math.hypot(Te - oe, an - fe) || 1
        return [Lt - ((an - fe) / xn) * At, Gt + ((Te - oe) / xn) * At]
      })
      const It = new FarmAnimation([...Ct, ...Ct.slice().reverse()], true)
      if (H < 2)
        Nn.push({
          kind: 'pot',
          it: Y.pot.add(groundPoint(Ct[0][0], Ct[0][1]), 0, 0.96, ht()),
          path: It,
          ph: random() * 50,
          v: speed.walk * 0.47,
        })
      else
        Nn.push({
          kind: 'kid',
          it: rt(Ct[0][0], Ct[0][1], 0, {
            scale: 0.6,
            tunic: G[Math.floor(random() * 4)],
          }),
          path: It,
          ph: random() * 50,
          v: speed.walk * 0.94,
        })
    }
  }
  const xs = new FarmInstances(
    mergeParts([[new TorusGeometry(0.36, 0.035, 4, 14), darkWood]]),
    cropMaterial(200, 380, 0.5),
    { moving: true, depth: depthMaterial(200, 380), shadow: false }
  )
  for (const U of Nn) if (U.kind === 'kid') U.hoop = xs.add(new Vector3(), 0, 1)
  a('streetWalkers', Nn.length)
  o.push((U, Z) => {
    for (const H of Nn) {
      const ot = H.ph + Z * H.v
      const [ut, mt] = H.path.at(ot)
      const At = H.path.head(ot, 0.7)
      if (H.kind === 'pot') {
        ft('pot', H.it, ut, mt, At, Math.abs(Math.sin(Z * 4.5 + H.ph)) * 0.04)
        Y.pot.write(H.it)
      } else {
        O(H.it, ut, mt, At, Math.abs(Math.sin(Z * 7 + H.ph)) * 0.08)
        const [Ct, It] = segment(ut, mt, At, 0.9, 0.25)
        H.hoop.p.set(worldX(Ct), groundHeight(Ct, It) + 0.36, worldZ(It))
        H.hoop.quat = (H.hoop.quat || new Quaternion()).setFromEuler(
          rotation.set(0, -At, -ot / 0.36, 'YXZ')
        )
        xs.write(H.hoop)
      }
    }
    xs.dirty()
  })
  const on = new FarmInstances(
    mergeParts([
      [rod([0, 0, -0.45], [0, -4, -0.45], 0.02, 0.02, 3), '#8a7a62'],
      [rod([0, 0, 0.45], [0, -4, 0.45], 0.02, 0.02, 3), '#8a7a62'],
      [box(0.4, 0.08, 1.05), wood, transform(0, -4, 0)],
    ]),
    inkMaterial(null, { vertexColors: true, hatch: 0.6 }),
    { moving: true }
  )
  const li = []
  for (const [U, Z, H, ot] of options.banyans || []) {
    if (li.length >= 10 || random() < 0.35 || U > 1750) continue
    const ut = random() * tau
    const mt = 1.45 * H
    const At = U + Math.cos(ut) * mt
    const Ct = Z + Math.sin(ut) * mt
    const It = ot + 0.6 + 2.3 * H
    const Lt = on.add(
      new Vector3(worldX(At), It, worldZ(Ct)),
      -(ut + Math.PI / 2),
      1
    )
    const Gt = It - (ot + 1.15) - 1
    Lt.sy = Gt / 4
    const Jt = Y.sit.add(new Vector3(), 0, 0.6, G[Math.floor(random() * 4)])
    li.push({
      it: Lt,
      kid: Jt,
      px: At,
      py: Ct,
      top: It,
      len: Gt,
      h: ut + Math.PI / 2,
      ph: random() * tau,
    })
  }
  a('swings', li.length)
  o.push((U, Z) => {
    for (const H of li) {
      const ot = Math.sin(Z * 1.5 + H.ph) * 0.42
      H.it.roll = 0
      H.it.pitch = ot
      on.write(H.it)
      const ut = Math.sin(ot) * H.len
      const mt = -Math.cos(ot) * H.len
      const [At, Ct] = segment(H.px, H.py, H.h, ut, 0)
      H.kid.p.set(worldX(At), H.top + mt - 0.3, worldZ(Ct))
      H.kid.rot = -H.h
      H.kid.pitch = ot
      Y.sit.write(H.kid)
    }
    on.dirty()
  })
  const Ds = new FarmInstances(
    mergeParts(farmCart(false)),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const hi = new FarmInstances(
    mergeParts(farmCart(true)),
    inkMaterial(null, { vertexColors: true, hatch: 0.8 }),
    { moving: true }
  )
  const zi = []
  const ys = [...world.lanes].sort(() => random() - 0.5)
  for (const U of ys) {
    if (zi.length >= 16) break
    if (
      U.filter(
        ([Lt, Gt]) =>
          !nearSite(Lt, Gt, 4) && shoreDistance(Lt, Gt) > 3 && Lt < 1750
      ).length <
      U.length * 0.95
    )
      continue
    let H = 0
    for (let Lt = 1; Lt < U.length; Lt++)
      H += Math.hypot(U[Lt][0] - U[Lt - 1][0], U[Lt][1] - U[Lt - 1][1])
    if (H < 60) continue
    const ot = 0.85
    const ut = (Lt, Gt) =>
      Lt.map(([Jt, oe], fe) => {
        const [Te, an] = Lt[Math.max(0, fe - 1)]
        const [xn, yn] = Lt[Math.min(Lt.length - 1, fe + 1)]
        const Ke = Math.hypot(xn - Te, yn - an) || 1
        return [
          Jt - ((yn - an) / Ke) * ot * Gt,
          oe + ((xn - Te) / Ke) * ot * Gt,
        ]
      })
    const mt = ut(U, 1)
    const At = ut(U.slice().reverse(), 1)
    const Ct = new FarmAnimation(groundPatch([...mt, ...At], 2, true), true)
    const It = H > 180 ? 2 : 1
    for (let Lt = 0; Lt < It; Lt++) {
      const Gt = random() < 0.5
      const Jt = {
        path: Ct,
        ph: random() * Ct.L,
        v: speed.oxCart * (0.92 + random() * 0.16),
        inst: Gt ? hi : Ds,
      }
      Jt.it = Jt.inst.add(new Vector3(), 0, 1)
      Jt.oxen = [st(0, 0, 0, 5.4), st(0, 0, 0, 5.4)]
      zi.push(Jt)
    }
  }
  a('carts', zi.length)
  o.push((U, Z) => {
    for (const H of zi) {
      const ot = H.ph + Z * H.v
      const [ut, mt] = H.path.at(ot)
      const At = H.path.head(ot, 2.2)
      H.it.p.set(worldX(ut), roadHeight(ut, mt), worldZ(mt))
      H.it.rot = -At
      H.inst.write(H.it)
      H.oxen.forEach((Ct, It) => {
        const [Lt, Gt] = segment(ut, mt, At, 3.45, It ? 0.48 : -0.48)
        pt(Ct, Lt, Gt, At)
      })
    }
    Ds.dirty()
    hi.dirty()
  })
  let Vr = 0
  let Jh = 0
  for (const U of world.hamlets) {
    if (U.x > 1750) continue
    for (let Z = 0; Z < 4; Z++) {
      const H = U.street[Math.floor(random() * U.street.length)]
      const ot = H[0] + (random() - 0.5) * 2.5
      const ut = H[1] + (random() - 0.5) * 2.5
      if (nearSite(ot, ut, 2)) continue
      K.add(
        Vt[Math.floor(random() * 3)],
        groundTransform(ot, ut, random() * tau, 0.9 + random() * 0.2)
      )
      Vr++
    }
  }
  for (const [U, Z, H] of world.houses) {
    if (random() > 0.3 || nearSite(U, Z, 5) || U > 1750) continue
    const ot = (H * Math.PI) / 180
    const ut = -Math.sin(ot)
    const mt = Math.cos(ot)
    const At = U + ut * 4.2 + (random() - 0.5) * 3
    const Ct = Z + mt * 4.2 + (random() - 0.5) * 3
    for (let It = 0; It < 3 + Math.floor(random() * 3); It++) {
      K.add(
        re[Math.floor(random() * 3)],
        groundTransform(
          At + (random() - 0.5) * 2.4,
          Ct + (random() - 0.5) * 2.4,
          random() * tau,
          0.9 + random() * 0.25
        )
      )
      Jh++
    }
  }
  a('dogs', Vr)
  a('hens', Jh)
  yield 'farms:kit'
  const Qh = V.build(L)
  group.add(Qh)
  const [If, Df] = anchoredCropMaterials(et, nt)
  const Yc = K.build(If, { anchors: true, depth: Df })
  Yc.frustumCulled = false
  group.add(Yc)
  r.bigTris = Math.round(Qh.userData.tris)
  r.smallTris = Math.round(Yc.userData.tris)
  if (he.length) {
    const U = new Mesh(
      combineGeometry(he),
      overlayMaterial(
        `
      vec2 dir = vec2(cos(vAngle), sin(vAngle));
      vec2 nrm = vec2(-dir.y, dir.x);
      float kind = floor(vKind + 0.5);
      vec2 rel = mp - vUV;
      float along = dot(rel, dir), across = dot(rel, nrm);
      float fe = max(fwidth(vEdge), 1e-4);
      float inset = kind > 2.5 ? 0.0 : 1.25;
      float inA = smoothstep(inset, inset + 0.45, vEdge);
      float zoomFar = smoothstep(0.25, 1.1, fwidth(mp.x));
      // the sky in the water, with soft ripples
      float rip = lodLines(mp.y + 0.45 * sin(mp.x * 0.23 + uTime * 0.5) + 0.2 * sin(mp.x * 0.71 - uTime * 0.8), 5.0 * uPx, 0.8 * uPx, 0.9);
      vec3 sky = mix(uPaper, vec3(0.8, 0.8, 0.78), 0.6) * (0.93 + 0.07 * vnoise(mp * 0.045 + vec2(uTime * 0.02, 0.0)));
      vec3 col = mix(sky, uInk, rip * 0.13 * (1.0 - zoomFar));
      float planted = kind < 0.5 ? step(along, vTone) : (kind < 1.5 ? 1.0 : 0.0);
      // seedlings: small dark tufts in rows that turn into a tone far off
      vec2 q = vec2(along / 0.6, across / 1.05);
      vec2 cI = floor(q), f = fract(q) - 0.5 + (hash22(cI) - 0.5) * vec2(0.35, 0.12);
      float fq = max(fwidth(q.y), 1e-4), fx = max(fwidth(q.x), 1e-4);
      float wpx = max(0.09 / fq, 0.6 * uPx);
      float tuft = (1.0 - smoothstep(wpx - 0.6, wpx + 0.6, abs(f.y) / fq)) * (1.0 - smoothstep(0.22, 0.3, abs(f.x))) * step(0.12, hash12(cI));
      float nearT = 1.0 - smoothstep(0.07, 0.18, fq);
      float rowsF = lodLines(across + 0.12 * sin(along * 0.45), 3.2 * uPx, 0.85 * uPx, 1.05);
      float green = mix(0.28 + rowsF * 0.42, tuft, nearT);
      col = mix(col, vec3(0.5, 0.5, 0.43), planted * green * 0.85);
      // the line where the planting has got to
      float edge = 1.0 - smoothstep(0.4 * uPx, 1.4 * uPx, abs(along - vTone) / max(fwidth(along), 1e-4));
      col = mix(col, uInk, edge * 0.45 * (kind < 0.5 ? 1.0 : 0.0));
      if (kind > 1.5 && kind < 2.5) {           // churned mud for the leveller
        float drag = lodLines(across + 0.3 * sin(along * 0.4), 3.5 * uPx, 0.8 * uPx, 0.8);
        col = mix(vec3(0.64, 0.6, 0.52), uInk, drag * 0.16 * (1.0 - zoomFar) + rip * 0.08);
      }
      if (kind > 2.5) {                         // a tank: deeper water, an inked shore
        float shore = 1.0 - smoothstep(0.7 * uPx, 1.8 * uPx, vEdge / fe);
        float ln = lodLines(mp.y + 0.3 * sin(mp.x * 0.2 + uTime), 4.0 * uPx, 0.9 * uPx, 0.1) * smoothstep(1.0, 4.0, vEdge);
        col = mix(mix(mix(uSea * 2.2, sky, 0.18), vec3(0.82, 0.79, 0.71), ln * 0.35), uInk, shore);
      }
      gl_FragColor = vec4(mix(col, uBg, fg), inA * (1.0 - fg * 0.5));`,
        {},
        null,
        { transparent: true }
      )
    )
    U.renderOrder = 3
    U.name = 'paddy-water'
    group.add(U)
  }
  for (const U of Object.keys(Y)) {
    Y[U].build(group)
    a('folk_' + U, Y[U].items.length)
  }
  for (const U of [Zt, ye, ct, dn, Eo, tr, j, qt, $t, xs, on, Ds, hi])
    U.build(group)
  ct.im.castShadow = false
  a('oxen', J.items.length)
  const Fn = (U) => Math.round(U)
  const Lf = {
    teams: Re.map((U) => U.path.at(0).map(Fn)),
    floors: Bi.map((U) => [Fn(U.x), Fn(U.y)]),
    kav: bo.map((U) => [Fn(U.x), Fn(U.y)]),
    rah: vt.map((U) => [Fn(U.x), Fn(U.y)]),
    press: ue.map((U) => [Fn(U.x), Fn(U.y)]),
    gangs: Ht.map((U) => [Fn(U[0].x), Fn(U[0].y)]),
    tappers: qn.map((U) => [Fn(U.x), Fn(U.y)]),
    potters: Ge,
    weavers: en
      .filter((U, Z) => Z % 2 === 0)
      .map((U) => [Fn(U.x0), Fn(U.y0), Fn(U.a0 * 57)]),
    flocks: En.map((U) => U.path.at(0).map(Fn)),
    swings: li.map((U) => [Fn(U.px), Fn(U.py)]),
    plan: [...D.values()].reduce((U, Z) => {
      U[Z] = (U[Z] || 0) + 1
      return U
    }, {}),
  }
  return {
    sheaves: xt,
    crows: Yt,
    counts: r,
    dbg: Lf,
    update(U, Z) {
      for (const H of o) H(U, Z)
      for (const H of Object.keys(Y)) Y[H].dirty()
      ct.dirty()
    },
  }
}
export { buildFarms }
export function clearFarms() {
  farmMaterials = {}
  farmDepth = {}
}
