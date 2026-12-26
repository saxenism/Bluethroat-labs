import {
  Color,
  BufferAttribute,
  Matrix4,
  Vector3,
  Quaternion,
  Euler,
  MeshDepthMaterial,
  RGBADepthPacking,
  SphereGeometry,
  CylinderGeometry,
  ConeGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seededRandom, world } from './world'
const sites = {
  templeTown: [1335, 787, 52],
  gajashalaW: [1515, 497, 34],
  gajashalaE: [1557, 481, 30],
  rathas: [651, 363, 28],
  shoreTemple: [590, 360, 14],
  fortTop: [1299, 250, 15],
  fortClimbA: [1352, 268, 16],
  fortClimbB: [1338, 261, 16],
  fortClimbC: [1324, 255, 16],
  fortClimbD: [1311, 251, 16],
  fortFoot: [1372, 270, 16],
  vTemple1: [1137, 791, 26],
  vTemple2: [1189, 971, 26],
  vTemple3: [763, 791, 24],
  vTemple4: [1337, 613, 24],
  vTemple5: [1425, 869, 22],
  vTemple6: [1077, 821, 20],
  vTemple7: [1527, 583, 21],
  vTemple8: [1017, 965, 20],
  cantonment: [1065, 465, 24],
  drillField: [1085, 527, 22],
  eleSchool: [1287, 487, 22],
  timberCamp: [1449, 455, 22],
  kheddah: [1563, 885, 22],
  bullRing: [831, 543, 20],
  northShore: [1463, 131, 28],
}
const riverSites = [
  ['fairbrook', 50, 1, 1333, 476],
  ['fairbrook', 86, -1, 1293, 538],
  ['fairbrook', 122, 1, 1219, 548],
  ['blot', 50, -1, 791, 656],
  ['blot', 86, 1, 775, 727],
  ['blot', 128, 1, 798, 798],
  ['millrace', 44, -1, 1151, 451],
  ['millrace', 86, 1, 1137, 531],
]
const exclusionZones = [
  ...Object.values(sites),
  ...riverSites.map(([, , , t, e]) => [t, e, 9]),
]
function colorVertices(geometry, color) {
  const rgb = new Color(color)
  const count = geometry.attributes.position.count
  const values = new Float32Array(count * 3)
  for (let o = 0; o < count; o++) {
    values[o * 3] = rgb.r
    values[o * 3 + 1] = rgb.g
    values[o * 3 + 2] = rgb.b
  }
  geometry.setAttribute('color', new BufferAttribute(values, 3))
  return geometry
}
function mergeParts(parts) {
  const geometries = parts.map(([n, i, s]) => {
    const o = n.index ? n.toNonIndexed() : n.clone()
    for (const r of Object.keys(o.attributes))
      if (r !== 'position' && r !== 'normal') o.deleteAttribute(r)
    if (s) o.applyMatrix4(s)
    if (!o.attributes.normal) o.computeVertexNormals()
    return colorVertices(o, i)
  })
  return mergeGeometries(geometries)
}
const transform = (
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = sx,
  sz = sx
) =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(rx, ry, rz)),
    new Vector3(sx, sy, sz)
  )
function jitterVertices(geometry, amount, seed) {
  const random = seededRandom(seed)
  const positions = geometry.attributes.position
  const offsets = new Map()
  for (let r = 0; r < positions.count; r++) {
    const a = `${positions.getX(r).toFixed(3)},${positions.getY(r).toFixed(3)},${positions.getZ(r).toFixed(3)}`
    if (!offsets.has(a)) offsets.set(a, 1 + (random() - 0.5) * amount)
    const c = offsets.get(a)
    positions.setXYZ(
      r,
      positions.getX(r) * c,
      positions.getY(r) * c,
      positions.getZ(r) * c
    )
  }
  geometry.computeVertexNormals()
  return geometry
}
const growthGLSL = (t, e) => `#include <begin_vertex>
        vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float gr = 1.0 - smoothstep(${t.toFixed(1)}, ${e.toFixed(1)}, distance(ip, cameraPosition));
        transformed *= gr;`
function depthMaterial(t, e) {
  const n = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  n.onBeforeCompile = (i) => {
    i.vertexShader = i.vertexShader.replace(
      '#include <begin_vertex>',
      growthGLSL(t, e)
    )
  }
  n.customProgramCacheKey = () => 'growd' + t + '_' + e
  return n
}
function growingMaterial(t, e, n) {
  const i = t.clone()
  i.onBeforeCompile = (s) => {
    t.onBeforeCompile(s)
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      growthGLSL(e, n)
    )
  }
  i.customProgramCacheKey = () => 'grow' + e + '_' + n
  return i
}
let spatialIndex = null
function buildSpatialIndex() {
  if (spatialIndex) return spatialIndex
  const t = world.islands?.holm || [[560, 1004]]
  const e = t.reduce((i, s) => i + s[0], 0) / t.length
  const n = t.reduce((i, s) => i + s[1], 0) / t.length
  return (spatialIndex = {
    disks: [
      [e, n, 24],
      [1010, 588, world.capital.wall + 7],
      [1446, 548, 44],
      [1736, 572, 28],
      [968, 318, 21],
      [676, 620, 16],
      ...exclusionZones,
    ],
    rects: [
      [1006, 256, 1114, 344],
      [228, 540, 400, 645],
    ],
    segs: [[1632, 546, 1730, 567, 8]],
  })
}
function nearSite(x, y, margin = 0) {
  const zones = buildSpatialIndex()
  for (const [s, o, r] of zones.disks)
    if ((x - s) ** 2 + (y - o) ** 2 < (r + margin) ** 2) return true
  for (const [s, o, r, a] of zones.rects)
    if (x > s - margin && x < r + margin && y > o - margin && y < a + margin)
      return true
  for (const [s, o, r, a, c] of zones.segs) {
    const l = r - s
    const u = a - o
    const d = Math.max(
      0,
      Math.min(1, ((x - s) * l + (y - o) * u) / (l * l + u * u))
    )
    if (Math.hypot(x - s - l * d, y - o - u * d) < c + margin) return true
  }
  return false
}
function simplifyParts(parts, scale = 0.5) {
  return parts.map(([n, i, s, o]) => {
    const r = n.parameters || {}
    let a = n
    if (n.type === 'SphereGeometry')
      a = new SphereGeometry(
        r.radius,
        Math.max(5, Math.round(r.widthSegments * scale)),
        Math.max(3, Math.round(r.heightSegments * scale)),
        r.phiStart,
        r.phiLength,
        r.thetaStart,
        r.thetaLength
      )
    else if (n.type === 'CylinderGeometry')
      a = new CylinderGeometry(
        r.radiusTop,
        r.radiusBottom,
        r.height,
        Math.max(4, Math.round(r.radialSegments * scale)),
        1,
        r.openEnded,
        r.thetaStart,
        r.thetaLength
      )
    else if (n.type === 'ConeGeometry')
      a = new ConeGeometry(
        r.radius,
        r.height,
        Math.max(3, Math.round(r.radialSegments * scale))
      )
    return [a, i, s, o]
  })
}
export {
  transform,
  mergeParts,
  jitterVertices,
  nearSite,
  growingMaterial,
  depthMaterial,
  simplifyParts,
  sites,
  riverSites,
}
