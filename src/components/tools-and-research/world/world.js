import {
  DataTexture,
  FloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
  RGFormat,
  RGBAFormat,
  UnsignedByteType,
  Vector3,
} from 'three'
export const world = {}

// See scripts/pack-tools-map.mjs. Each elevation delta is relative to
// left + upper - diagonal. Only one row of unsigned samples is needed.
function decodeHeights(buffer, width, height, { hOff, hScale }) {
  const data = new DataView(buffer)
  const row = new Uint16Array(width)
  const heights = new Float32Array(width * height)
  let cursor = 0
  for (let y = 0, index = 0; y < height; y++) {
    let delta = 0
    for (let x = 0; x < width; x++, index++) {
      let change = data.getInt8(cursor++)
      if (change === -128) {
        change = data.getInt16(cursor, true)
        cursor += 2
      }
      delta += change
      row[x] += delta
      heights[index] = row[x] / hScale - hOff
    }
  }
  return heights
}
function texture(data, width, height, format, type = FloatType) {
  const result = new DataTexture(data, width, height, format, type)
  result.minFilter = result.magFilter = LinearFilter
  result.needsUpdate = true
  return result
}
export function loadWorld([json, elevation, layers, outerData]) {
  const data = JSON.parse(new TextDecoder().decode(json))
  const { meta, outer } = data
  const { NX, NY, texel: T, W, H } = meta
  const heights = decodeHeights(elevation, NX, NY, meta)
  const heightTex = texture(heights, NX, NY, RedFormat)
  // Keep channels planar for CPU sampling, interleave once for the shader.
  const channels = new Uint8Array(layers)
  // Undo the two differences in one pass. Uint8 writes wrap modulo 256.
  let delta = 0
  for (let i = 0; i < channels.length; i++) {
    delta = (delta + channels[i]) & 255
    channels[i] = delta + (i >= NX ? channels[i - NX] : 0)
  }
  const rgba = new Uint8Array(channels.length)
  const area = NX * NY
  for (let i = 0; i < area; i++) {
    rgba[i * 4] = channels[i]
    rgba[i * 4 + 1] = channels[area + i]
    rgba[i * 4 + 2] = channels[2 * area + i]
    rgba[i * 4 + 3] = channels[3 * area + i]
  }
  const layerTex = texture(rgba, NX, NY, RGBAFormat, UnsignedByteType)
  layerTex.generateMipmaps = true
  layerTex.minFilter = LinearMipmapLinearFilter
  layerTex.anisotropy = 8
  const size = outer.nx * outer.ny
  outer.h = decodeHeights(outerData, outer.nx, outer.ny, meta)
  const coast = new Uint8Array(outerData, outerData.byteLength - size)
  outer.sdf = new Float32Array(size)
  const pairs = new Float32Array(size * 2)
  for (let i = 0; i < size; i++) {
    pairs[i * 2] = outer.h[i]
    pairs[i * 2 + 1] = outer.sdf[i] = (coast[i] - 128) / 2
  }
  outer.tex = texture(pairs, outer.nx, outer.ny, RGFormat)
  Object.assign(world, data, {
    NX,
    NY,
    T,
    W,
    H,
    heights,
    layers: channels,
    heightTex,
    layerTex,
  })
}
function sampleHeight(x, y) {
  const { NX: width, NY: height, T: texel, heights } = world
  let gridX = x / texel
  let gridY = y / texel
  gridX = Math.min(Math.max(gridX, 0), width - 1.001)
  gridY = Math.min(Math.max(gridY, 0), height - 1.001)
  const col = gridX | 0
  const row = gridY | 0
  const dx = gridX - col
  const dy = gridY - row
  const index = row * width + col
  return (
    heights[index] * (1 - dx) * (1 - dy) +
    heights[index + 1] * dx * (1 - dy) +
    heights[index + width] * (1 - dx) * dy +
    heights[index + width + 1] * dx * dy
  )
}
function sampleLayer(layer, x, y) {
  const { NX: width, NY: height, T: texel, layers } = world
  const col = Math.min(Math.max(Math.round(x / texel), 0), width - 1)
  const row = Math.min(Math.max(Math.round(y / texel), 0), height - 1)
  return layers[layer * width * height + row * width + col]
}
function sampleOuter(x, y, channel = 'h') {
  const outer = world.outer
  const values = outer[channel]
  let gridX = (x - outer.x0) / outer.t
  let gridY = (y - outer.y0) / outer.t
  gridX = Math.min(Math.max(gridX, 0), outer.nx - 1.001)
  gridY = Math.min(Math.max(gridY, 0), outer.ny - 1.001)
  const col = gridX | 0
  const row = gridY | 0
  const dx = gridX - col
  const dy = gridY - row
  const index = row * outer.nx + col
  return (
    values[index] * (1 - dx) * (1 - dy) +
    values[index + 1] * dx * (1 - dy) +
    values[index + outer.nx] * (1 - dx) * dy +
    values[index + outer.nx + 1] * dx * dy
  )
}
function edgeDistance(x, y) {
  const dx = Math.max(-x, x - world.W, 0)
  const dy = Math.max(-y, y - world.H, 0)
  return Math.sqrt(dx * dx + dy * dy)
}
const shoreDistance = (x, y) => (sampleLayer(0, x, y) - 128) / 2
// Shared footprint for caravans and the paving underneath each bridge.
export function bridgeAt(u, v) {
  return world.bridges.find(({ x, y, angle, half, width }) => {
    const dx = u - x,
      dz = v - y
    if (Math.abs(dx) > half + width || Math.abs(dz) > half + width) return false
    return (
      Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)) < width / 2 &&
      Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle)) < half
    )
  })
}
const groundHeight = (x, y) => Math.max(sampleHeight(x, y), 0)
export const roadHeight = (x, y) => bridgeAt(x, y)?.level ?? groundHeight(x, y)
const worldX = (t) => t - world.W / 2
const worldZ = (t) => t - world.H / 2
const mapX = (t) => t + world.W / 2
const mapY = (t) => t + world.H / 2
function slope(x, y) {
  return (
    Math.hypot(
      sampleHeight(x + 1.5, y) - sampleHeight(x - 1.5, y),
      sampleHeight(x, y + 1.5) - sampleHeight(x, y - 1.5)
    ) / 3
  )
}
function raycastGround(ray, maxDistance = 6000) {
  const { origin, direction } = ray
  let distance = 0
  let previous = null
  const stepSize = (distance) => Math.max(0.25, distance * 0.004)
  const ceiling = world.meta.hMax + 5
  if (origin.y > ceiling && direction.y < 0)
    distance = (origin.y - ceiling) / -direction.y
  for (
    let iteration = 0;
    iteration < 4000 && distance < maxDistance;
    iteration++
  ) {
    const sampleX = origin.x + direction.x * distance
    const sampleY = origin.y + direction.y * distance
    const sampleZ = origin.z + direction.z * distance
    const elevation = groundHeight(mapX(sampleX), mapY(sampleZ))
    if (sampleY <= elevation) {
      let low = previous ?? distance
      let high = distance
      for (let refinement = 0; refinement < 12; refinement++) {
        const mid = (low + high) / 2
        if (
          origin.y + direction.y * mid <=
          groundHeight(
            mapX(origin.x + direction.x * mid),
            mapY(origin.z + direction.z * mid)
          )
        )
          high = mid
        else low = mid
      }
      const hitX = origin.x + direction.x * high
      const hitZ = origin.z + direction.z * high
      return {
        x: mapX(hitX),
        y: mapY(hitZ),
        p: new Vector3(hitX, origin.y + direction.y * high, hitZ),
      }
    }
    if (sampleY < -50 && direction.y < 0) return null
    previous = distance
    distance += stepSize(distance)
  }
  return null
}
function insidePolygon(x, y, polygon) {
  let inside = false
  for (
    let current = 0, previous = polygon.length - 1;
    current < polygon.length;
    previous = current++
  ) {
    const [x1, y1] = polygon[current]
    const [x2, y2] = polygon[previous]
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1)
      inside = !inside
  }
  return inside
}
function findRegion(x, y) {
  for (const region of world.regions)
    for (const polygon of region.polygons)
      if (insidePolygon(x, y, polygon)) return region
  return null
}
function seededRandom(seed = 1) {
  let state = seed >>> 0
  return () => {
    state = (state + 1831565813) >>> 0
    let n = state
    n = Math.imul(n ^ (n >>> 15), n | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}
export {
  sampleHeight,
  edgeDistance,
  sampleOuter,
  groundHeight,
  shoreDistance,
  seededRandom,
  worldX,
  worldZ,
  sampleLayer,
  insidePolygon,
  slope,
  mapX,
  mapY,
  raycastGround,
  findRegion,
}
