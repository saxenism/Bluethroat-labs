import {
  Vector2,
  MathUtils,
  BufferAttribute,
  Box3,
  Vector3,
  Sphere,
  BufferGeometry,
  MeshLambertMaterial,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector4,
} from 'three'
import { uniforms, commonGLSL, regionGLSL } from './materials'
import { sampleHeight, world, edgeDistance, sampleOuter } from './world'
const sea = { y: 0 }
const terrainUniforms = {
  uHeight: { value: null },
  uLayers: { value: null },
  uNXY: { value: new Vector2() },
  uTexel: { value: 1 },
  uSeaY: { value: 0 },
  uSel: uniforms.uSel,
  uSelAmt: uniforms.uSelAmt,
  uHover: uniforms.uHover,
  uHoverAmt: uniforms.uHoverAmt,
}
const terrainNormals = `
  vec2 mp = vWPos.xz + (uMapSize * 0.5);
  vec2 uvH = (mp / uTexel + 0.5) / uNXY;
  vec2 ex = vec2(1.0 / uNXY.x, 0.0), ey = vec2(0.0, 1.0 / uNXY.y);
  float hC = texture2D(uHeight, uvH).r;
  float hL = texture2D(uHeight, uvH - ex).r, hR = texture2D(uHeight, uvH + ex).r;
  float hU = texture2D(uHeight, uvH - ey).r, hD = texture2D(uHeight, uvH + ey).r;
  vec2 grad = vec2(hR - hL, hD - hU) / (2.0 * uTexel);
  float slope = length(grad);
  vec3 nW = normalize(vec3(-grad.x, 1.0, -grad.y));
  float near = 1.0 - smoothstep(30.0, 240.0, uCamDist);
  if (near > 0.0) {
    vec2 q = mp * 1.3;
    float e = 0.15;
    float n0 = fbm2(q), nx = fbm2(q + vec2(e, 0.0)), nz = fbm2(q + vec2(0.0, e));
    nW = normalize(nW + vec3(-(nx - n0), 0.0, -(nz - n0)) / e * 0.22 * near);
  }
  normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
`
const terrainColor = `
  float baseL = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.05);
  float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114)) / baseL;
  vec4 L4 = texture2D(uLayers, uvH);
  float coast = (L4.r * 255.0 - 128.0) / 2.0;
  float woods = (L4.g * 255.0 - 128.0) / 4.0;
  float marsh = (L4.b * 255.0 - 128.0) / 4.0;
  float hw = hC - uSeaY;

  vec3 col = uPaper;
  float wW = smoothstep(-2.0, 4.0, woods);
  col = mix(col, vec3(0.74, 0.68, 0.55), wW * 0.8);
  float heathA = L4.a;
  col = mix(col, vec3(0.92, 0.88, 0.76), heathA * 0.5);
  float wM = smoothstep(-1.0, 5.0, marsh);
  col = mix(col, vec3(0.86, 0.835, 0.74), wM * 0.55);
  float beach = smoothstep(3.6, 0.6, hC) * smoothstep(-0.5, 2.0, coast) * (1.0 - wM);
  col = mix(col, vec3(0.965, 0.925, 0.82), beach * 0.7);
  float hiland = smoothstep(40.0, 110.0, hC);
  col = mix(col, vec3(0.975, 0.955, 0.9), hiland * 0.55);

  float tone = smoothstep(0.2, 1.0, lum);
  col *= mix(0.86, 1.03, tone);

  // shade as a soft sepia tone: the dark side of every hill and every cast shadow, no drawn hatching
  float shade = clamp((0.72 - lum) * 1.5, 0.0, 1.0);
  col = mix(col, col * vec3(0.69, 0.655, 0.61), smoothstep(0.0, 1.0, shade) * 0.82);
  // faint hachures on the steep mountain flanks only, so the ranges still read as engraved
  vec2 eS = vec2(5.0 / uNXY.x, 0.0), fS = vec2(0.0, 5.0 / uNXY.y);
  vec2 gS = vec2(texture2D(uHeight, uvH + eS).r - texture2D(uHeight, uvH - eS).r, texture2D(uHeight, uvH + fS).r - texture2D(uHeight, uvH - fS).r);
  vec2 dG = gS / max(length(gS), 1e-4);
  float ph = dot(mp, vec2(-dG.y, dG.x));
  float steep = smoothstep(0.7, 1.4, slope);
  float wH = (0.45 + shade * 0.8) * uPx * steep;
  float hForm = lodLines(ph, 5.0 * uPx, wH, 0.05) * step(0.05, wH);
  float rowK = hC / mix(3.0, 6.0, smoothstep(40.0, 900.0, uCamDist));
  hForm *= smoothstep(0.0, 0.06, fract(rowK)) * (1.0 - smoothstep(0.86, 0.94, fract(rowK)));
  col = mix(col, uInk, hForm * (0.08 + 0.1 * shade));

  // contours, spaced by zoom; odd ones fade as you zoom out
  float lvl = log2(max(uCamDist, 1.0) / 14.0);
  float l0 = floor(lvl), lt = lvl - l0;
  float I = 0.5 * exp2(l0);
  float k = hC / I;
  float idx = floor(k + 0.5);
  float fwk = max(fwidth(k), 1e-5);
  float cl = 1.0 - smoothstep(0.45 * uPx, 1.15 * uPx, abs(k - idx) / fwk);
  cl *= mix(1.0, 1.0 - lt, mod(abs(idx), 2.0));
  cl *= 1.0 - smoothstep(0.07, 0.15, fwk);
  cl *= smoothstep(0.3, 1.5, hw) * (1.0 - wM * 0.7) * (1.0 - smoothstep(0.45, 1.0, slope) * 0.9);
  col = mix(col, uInk, cl * (0.06 + 0.08 * shade));

  // stipple: leaf litter under woods, sand on the beach
  vec2 sp = mp * 0.9;
  float stS = max(fwidth(sp.x), 1e-4);
  float st = 0.0;
  {
    vec2 cell = floor(sp), f = fract(sp);
    vec2 o = hash22(cell) * 0.7 + 0.15;
    float r = length(f - o) / stS;
    float dotA = 1.0 - smoothstep(0.55 * uPx, 1.2 * uPx, r);
    float keep = step(hash12(cell + 7.7), wW * 0.5 + beach * 0.45);
    st = dotA * keep * (1.0 - smoothstep(0.25, 0.6, stS));
  }
  col = mix(col, uInk, st * 0.6);
  // the strand far off: coarser sand stipple and a few dune ridges
  {
    vec2 sp2 = mp * 0.22;
    float s2 = max(fwidth(sp2.x), 1e-4);
    vec2 cell = floor(sp2), f = fract(sp2);
    float r = length(f - (hash22(cell) * 0.7 + 0.15)) / s2;
    float dotB = (1.0 - smoothstep(0.5 * uPx, 1.1 * uPx, r)) * step(0.45, hash12(cell + 2.2));
    col = mix(col, uInk, dotB * beach * 0.5 * smoothstep(0.1, 0.3, s2) * (1.0 - smoothstep(0.7, 1.4, s2)));
    float dune = lodLines(hC * 3.0 + vnoise(mp * 0.05) * 2.0, 7.0 * uPx, 0.8 * uPx, 0.4);
    col = mix(col, uInk, dune * beach * smoothstep(0.8, 2.6, hC) * 0.22);
  }

  // the waterline
  float fwh = max(fwidth(hw), 1e-4);
  float wl = 1.0 - smoothstep(0.7 * uPx, 1.9 * uPx, abs(hw) / fwh);
  col = mix(col, uInk, wl * 0.92 * step(-0.5, hw));

  // selection + hover washes: a clear red tint, stronger just inside the border
  float inland = smoothstep(1.0, 7.0, coast);
  col = regionWash(col, mp, 1.0, 1.0 - inland);

  // Draw the rim on the terrain itself. At the coast the rendered water
  // plane clips the land, so follow that intersection, including the tide.
  if (uHoverAmt > 0.001) {
    float coverage = texture2D(uHover, mp / uMapSize).r;
    float edge = abs(coverage - 0.5) / max(fwidth(coverage), 0.0001);
    float coastPx = abs(vWPos.y - uSeaY) / max(fwidth(vWPos.y), 0.0001);
    float boundary = (1.0 - smoothstep(0.8, 1.9, edge/uPx)) * inland;
    float beachEdge = (1.0 - smoothstep(1.1, 2.8, coastPx/uPx))
      * smoothstep(0.03, 0.4, coverage) * (1.0-inland);
    col = mix(col, uRedB, max(boundary, beachEdge)*uHoverAmt*.87);
  }
  // fog beyond the gate
  float fg = eastFog(mp, hC);
  col = mix(col, uBg, fg);
  col = mix(col, uInk, mistStrokes(mp) * 0.42);
  outgoingLight = col;
`
const tileSize = 128
const lodSteps = [1, 2, 4]
const maxCellPixels = 4.5
const skirtDepth = 8
const terrainLOD = {
  tiles: [],
  update(camera, viewportHeight) {
    const focalLength =
      viewportHeight / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2))
    const position = camera.position
    for (const tile of this.tiles) {
      const bounds = tile.box
      const dx = Math.max(
        bounds.min.x - position.x,
        0,
        position.x - bounds.max.x
      )
      const dy = Math.max(
        bounds.min.y - position.y,
        0,
        position.y - bounds.max.y
      )
      const dz = Math.max(
        bounds.min.z - position.z,
        0,
        position.z - bounds.max.z
      )
      const distance = Math.max(1, Math.hypot(dx, dy, dz))
      const cellPixels = (tile.cell * focalLength) / distance
      let level = 0
      while (
        level + 1 < tile.lods.length &&
        tile.lods[level + 1].s * cellPixels <= maxCellPixels
      )
        level++
      tile.mesh.geometry = tile.lods[level].geo
    }
  },
}
function buildTiles(columns, rows) {
  const width = columns + 1
  const height = rows + 1
  const count = width * height
  const cellX = world.W / columns
  const cellY = world.H / rows
  const heights = new Float32Array(count)
  const rowEdge = (row) => row % tileSize === 0 || row === rows
  const columnEdge = (col) => col % tileSize === 0 || col === columns
  const skirtIndices = new Int32Array(count).fill(-1)
  let skirtCount = 0
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const index = row * width + col
      heights[index] = sampleHeight(col * cellX, row * cellY)
      if (rowEdge(row) || columnEdge(col))
        skirtIndices[index] = count + skirtCount++
    }
  const positions = new Float32Array((count + skirtCount) * 3)
  const normals = new Float32Array((count + skirtCount) * 3)
  for (let row = 0; row < height; row++) {
    const up = Math.max(row - 1, 0)
    const down = Math.min(row + 1, rows)
    for (let col = 0; col < width; col++) {
      const index = row * width + col
      const left = Math.max(col - 1, 0)
      const right = Math.min(col + 1, columns)
      const slopeX =
        (heights[row * width + right] - heights[row * width + left]) /
        ((right - left) * cellX)
      const slopeZ =
        (heights[down * width + col] - heights[up * width + col]) /
        ((down - up) * cellY)
      const inverseLength = 1 / Math.sqrt(slopeX * slopeX + 1 + slopeZ * slopeZ)
      const worldX = col * cellX - world.W / 2
      const worldZ = row * cellY - world.H / 2
      const elevation = heights[index]
      positions[index * 3] = worldX
      positions[index * 3 + 1] = elevation
      positions[index * 3 + 2] = worldZ
      normals[index * 3] = -slopeX * inverseLength
      normals[index * 3 + 1] = inverseLength
      normals[index * 3 + 2] = -slopeZ * inverseLength
      const skirt = skirtIndices[index]
      if (skirt >= 0) {
        positions[skirt * 3] = worldX
        positions[skirt * 3 + 1] = elevation - skirtDepth
        positions[skirt * 3 + 2] = worldZ
        normals.copyWithin(skirt * 3, index * 3, index * 3 + 3)
      }
    }
  }
  const positionAttribute = new BufferAttribute(positions, 3)
  const normalAttribute = new BufferAttribute(normals, 3)
  const tiles = []
  for (let top = 0; top < rows; top += tileSize)
    for (let left = 0; left < columns; left += tileSize) {
      const bottom = Math.min(top + tileSize, rows)
      const right = Math.min(left + tileSize, columns)
      let minHeight = Infinity
      let maxHeight = -Infinity
      for (let row = top; row <= bottom; row++)
        for (let col = left; col <= right; col++) {
          const elevation = heights[row * width + col]
          if (elevation < minHeight) minHeight = elevation
          if (elevation > maxHeight) maxHeight = elevation
        }
      const bounds = new Box3(
        new Vector3(
          left * cellX - world.W / 2,
          minHeight - skirtDepth,
          top * cellY - world.H / 2
        ),
        new Vector3(
          right * cellX - world.W / 2,
          maxHeight,
          bottom * cellY - world.H / 2
        )
      )
      const sphere = bounds.getBoundingSphere(new Sphere())
      const lods = []
      for (const step of lodSteps) {
        if ((bottom - top) % step || (right - left) % step) continue
        // Write directly into the GPU index buffer. Each cell needs six
        // indices, and each segment of the four skirts needs twelve.
        const cols = (right - left) / step,
          rows = (bottom - top) / step
        const indices = new Uint32Array(cols * rows * 6 + 24 * (cols + rows))
        let cursor = 0
        for (let row = top; row < bottom; row += step)
          for (let col = left; col < right; col += step) {
            const topLeft = row * width + col
            const bottomLeft = (row + step) * width + col
            const bottomRight = (row + step) * width + col + step
            const topRight = row * width + col + step
            indices[cursor++] = topLeft
            indices[cursor++] = bottomLeft
            indices[cursor++] = topRight
            indices[cursor++] = bottomLeft
            indices[cursor++] = bottomRight
            indices[cursor++] = topRight
          }
        const writeSkirt = (start, end) => {
          const lowerStart = skirtIndices[start]
          const lowerEnd = skirtIndices[end]
          indices.set(
            [
              start,
              lowerStart,
              end,
              end,
              lowerStart,
              lowerEnd,
              start,
              end,
              lowerStart,
              end,
              lowerEnd,
              lowerStart,
            ],
            cursor
          )
          cursor += 12
        }
        for (let col = left; col < right; col += step) {
          writeSkirt(top * width + col, top * width + col + step)
          writeSkirt(bottom * width + col, bottom * width + col + step)
        }
        for (let row = top; row < bottom; row += step) {
          writeSkirt(row * width + left, (row + step) * width + left)
          writeSkirt(row * width + right, (row + step) * width + right)
        }
        const geometry = new BufferGeometry()
        geometry.setAttribute('position', positionAttribute)
        geometry.setAttribute('normal', normalAttribute)
        geometry.setIndex(new BufferAttribute(indices, 1))
        geometry.boundingBox = bounds
        geometry.boundingSphere = sphere
        lods.push({ s: step, geo: geometry })
      }
      tiles.push({ box: bounds, cell: Math.max(cellX, cellY), lods })
    }
  return tiles
}
async function buildTerrain(quality, yieldTask) {
  const { NX: width, NY: height, T: texel } = world
  terrainUniforms.uHeight.value = world.heightTex
  terrainUniforms.uLayers.value = world.layerTex
  terrainUniforms.uNXY.value.set(width, height)
  terrainUniforms.uTexel.value = texel
  const columns = Math.round((world.NX - 1) * (quality > 0.7 ? 0.5 : 0.3125))
  const rows = Math.round((columns * world.H) / world.W)
  const tiles = buildTiles(columns, rows)
  const material = new MeshLambertMaterial({ color: 16777215 })
  material.onBeforeCompile = (d) => {
    Object.assign(
      d.uniforms,
      {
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
      },
      terrainUniforms
    )
    d.vertexShader = d.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      )
    d.fragmentShader = d.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        uniform sampler2D uHeight; uniform sampler2D uLayers; uniform vec2 uNXY; uniform float uTexel; uniform float uSeaY;
        uniform sampler2D uSel; uniform float uSelAmt; uniform sampler2D uHover; uniform float uHoverAmt;
        ${commonGLSL}
        ${regionGLSL}`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
` + terrainNormals
      )
      .replace(
        '#include <opaque_fragment>',
        terrainColor +
          `
#include <opaque_fragment>`
      )
  }
  material.customProgramCacheKey = () => 'terrain'
  const group = new Group()
  group.name = 'terrain'
  for (const tile of tiles) {
    const mesh = new Mesh(tile.lods[tile.lods.length - 1].geo, material)
    mesh.receiveShadow = true
    mesh.castShadow = true
    mesh.renderOrder = 1
    tile.mesh = mesh
    group.add(mesh)
  }
  terrainLOD.tiles = tiles
  const terrain = new Group()
  terrain.add(group)
  terrain.add(buildSea())
  await yieldTask()
  terrain.add(buildOuterTerrain(quality))
  return terrain
}
const seaGLSL = `
// pale wave marks, scattered over open water; cells sized in screen pixels, two octaves cross-faded so
// zooming never pops
float waveMarks(vec2 mp) {
  mp = uWaveAxis > 0.5 ? vec2(mp.y, -mp.x) : mp;
  float fw = max(max(fwidth(mp.x), fwidth(mp.y)), 1e-5);   // map units per pixel
  float lvl = log2(max(46.0 * uPx * fw / 4.0, 1e-5));
  float l0 = floor(lvl), t = lvl - l0;
  float acc = 0.0;
  for (int k = 0; k < 2; k++) {
    float S = 4.0 * exp2(l0 + float(k));
    vec2 q = vec2(mp.x / S + uTime * 0.006, mp.y / (S * 0.46));
    vec2 c = floor(q), f = fract(q);
    vec2 h = hash22(c + vec2(l0 + float(k)) * 17.0);
    float keep = step(0.42, hash12(c * 1.7 + l0 + float(k)));
    vec2 o = vec2(0.22 + h.x * 0.36, 0.3 + h.y * 0.4);
    float L = 0.34 + 0.22 * hash12(c + 3.3);
    float x = (f.x - o.x) / L;                               // -0.5..0.5 along the mark
    vec2 fq = max(fwidth(q), vec2(1e-5));
    float wig = 0.07 * sin(x * 18.85 + h.x * 6.0) * smoothstep(0.5, 0.2, abs(x));
    float dy = (f.y - o.y - wig) / fq.y;                     // pixels across
    float ln = 1.0 - smoothstep(0.35 * uPx, 1.05 * uPx, abs(dy));
    ln *= smoothstep(0.5, 0.38, abs(x));
    float tw = 0.7 + 0.3 * sin(uTime * 0.7 + h.y * 40.0);
    acc += ln * keep * tw * (k == 0 ? 1.0 - t : t);
  }
  return acc;
}
// the sea, as on the Pendragon chart: dark water, a darker halo hugging every coast, pale ripple lines
// that follow the shore, little pale wave marks over the open water
vec3 seaShade(vec2 mp, float d) {
  vec3 col = uSea * (0.9 + 0.2 * fbm2(mp * 0.0042 + vec2(uTime * 0.004, 0.0)));
  col = mix(col, uSea * 0.42, (1.0 - smoothstep(0.0, 9.0, d)) * 0.85);
  vec3 pale = vec3(0.86, 0.82, 0.72);
  // ripple lines round the coast, closer near the shore
  float u = sqrt(max(d, 0.0)) * 2.3 + 0.18 * sin(mp.x * 0.05 + mp.y * 0.04 + uTime * 0.35) * smoothstep(2.0, 10.0, d);
  float fu = max(fwidth(u), 1e-5);
  float rl = 1.0 - smoothstep(0.4 * uPx, 1.15 * uPx, abs(fract(u + 0.5) - 0.5) / fu);
  rl *= smoothstep(1.4, 2.6, d) * (1.0 - smoothstep(10.0, 46.0, d)) * (1.0 - smoothstep(0.22, 0.5, fu));
  col = mix(col, pale, rl * 0.5);
  // the surf breathing on the first line out
  float fw = max(fwidth(d), 1e-4);
  float br = 1.2 + 0.5 * sin(uTime * 0.6);
  col = mix(col, pale, (1.0 - smoothstep(0.5 * uPx, 1.4 * uPx, abs(d - br) / fw)) * 0.35 * step(0.6, d));
  // open water
  col = mix(col, pale, waveMarks(mp) * 0.6 * smoothstep(12.0, 26.0, d));
  return col;
}
`
// Three wrecks, the sea creature, four warships, five splashes and three merchants.
const rippleCount = 16
function buildSea() {
  const t = new PlaneGeometry(world.W, world.H, 1, 1)
  t.rotateX(-Math.PI / 2)
  const e = new ShaderMaterial({
    uniforms: {
      ...terrainUniforms,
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
      uRipples: {
        value: Array.from(
          { length: rippleCount },
          () => new Vector4(-9999, 0, 0, 0)
        ),
      },
    },
    vertexShader: `
      varying vec3 vWPos;
      uniform float uSeaY;
      void main() { vec3 p = position; p.y = uSeaY; vec4 w = modelMatrix * vec4(p, 1.0); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      varying vec3 vWPos;
      uniform sampler2D uLayers; uniform vec2 uNXY; uniform float uTexel; uniform float uSeaY;
      uniform vec4 uRipples[${rippleCount}];
      ${commonGLSL}
      ${seaGLSL}
      void main() {
        vec2 mp = vWPos.xz + (uMapSize * 0.5);
        vec2 uv = (mp / uTexel + 0.5) / uNXY;
        float d = -(texture2D(uLayers, uv).r * 255.0 - 128.0) / 2.0;   // distance out to sea (saturates at 64)
        vec3 col = seaShade(mp, d);
        // ripple rings from ships, wrecks and splashes: (x, y, startTime, size)
        for (int i = 0; i < ${rippleCount}; i++) {
          vec4 R = uRipples[i];
          float age = uTime - R.z;
          if (R.x < -9000.0 || age < 0.0) continue;
          float life = R.w > 0.0 ? 3.2 : 1e9;
          float rr = length(mp - R.xy);
          float rad = R.w > 0.0 ? age * 7.0 : 6.0 + mod(age * 1.8, 9.0);
          float fwr = max(fwidth(rr), 1e-4);
          float ring = 1.0 - smoothstep(0.5 * uPx, 1.4 * uPx, abs(rr - rad) / fwr);
          float ring2 = 1.0 - smoothstep(0.5 * uPx, 1.4 * uPx, abs(rr - rad * 0.6) / fwr);
          float fade = R.w > 0.0 ? (1.0 - smoothstep(0.0, life, age)) : (1.0 - mod(age * 1.8, 9.0) / 9.0);
          col = mix(col, vec3(0.86, 0.82, 0.72), (ring + ring2 * 0.6) * fade * 0.5);
        }
        col = mix(col, uBg, eastFog(mp, 0.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
  const n = new Mesh(t, e)
  n.name = 'sea'
  n.receiveShadow = false
  n.renderOrder = 2
  sea.mat = e
  return n
}
// Extend the grid exponentially outside the playable rectangle. Its
// perimeter shares the exact edge samples of the central terrain.
function outerAxis(count, length, min, max) {
  const axis = Array.from({ length: count + 1 }, (_, i) => (i * length) / count)
  let step = length / count
  for (let x = 0; x > min; ) {
    step *= 1.085
    x = Math.max(min, x - step)
    axis.unshift(x)
  }
  step = length / count
  for (let x = length; x < max; ) {
    step *= 1.085
    x = Math.min(max, x + step)
    axis.push(x)
  }
  return axis
}
function buildOuterTerrain(quality) {
  const cols = Math.round((world.NX - 1) * (quality > 0.7 ? 0.5 : 0.3125))
  const rows = Math.round((cols * world.H) / world.W)
  const xs = outerAxis(cols, world.W, -40000, 40000)
  const ys = outerAxis(rows, world.H, -40000, 40000)
  const stride = xs.length
  const vertexCount = stride * ys.length - (cols - 1) * (rows - 1)
  const cellCount = (stride - 1) * (ys.length - 1) - cols * rows
  const positions = new Float32Array(vertexCount * 3)
  const indices = new Uint32Array(cellCount * 6)
  const vertices = new Int32Array(stride * ys.length)
  let vertex = 0,
    cursor = 0
  for (let row = 0; row < ys.length; row++) {
    const y = ys[row]
    for (let col = 0; col < stride; col++) {
      const x = xs[col]
      if (x > 0 && x < world.W && y > 0 && y < world.H) continue
      const distance = edgeDistance(x, y)
      let h = sampleOuter(x, y)
      if (distance < 90) {
        const edge = sampleHeight(
          MathUtils.clamp(x, 0, world.W),
          MathUtils.clamp(y, 0, world.H)
        )
        const blend = MathUtils.smoothstep(distance, 0, 90)
        h = edge * (1 - blend) + h * blend
      }
      positions[vertex * 3] = x - world.W / 2
      positions[vertex * 3 + 1] = h
      positions[vertex * 3 + 2] = y - world.H / 2
      const index = row * stride + col
      vertices[index] = vertex++
      if (!row || !col || (x > 0 && x <= world.W && y > 0 && y <= world.H))
        continue
      indices[cursor++] = vertices[index - stride - 1]
      indices[cursor++] = vertices[index - 1]
      indices[cursor++] = vertices[index - stride]
      indices[cursor++] = vertices[index - stride]
      indices[cursor++] = vertices[index - 1]
      indices[cursor++] = vertices[index]
    }
  }
  const f = new BufferGeometry()
  f.setAttribute('position', new BufferAttribute(positions, 3))
  f.setIndex(new BufferAttribute(indices, 1))
  f.computeVertexNormals()
  f.computeBoundingSphere()
  const g = world.outer
  const v = {
    uOuter: { value: g.tex },
    uO0: { value: new Vector2(g.x0, g.y0) },
    uONXY: { value: new Vector2(g.nx, g.ny) },
    uOT: { value: g.t },
  }
  const y = new MeshLambertMaterial({ color: 16777215 })
  y.onBeforeCompile = (p) => {
    Object.assign(
      p.uniforms,
      {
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
        uSeaY: terrainUniforms.uSeaY,
      },
      v
    )
    p.vertexShader = p.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWPos;
varying float vH;
uniform float uSeaY;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vH = transformed.y;
transformed.y = max(transformed.y, uSeaY);`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      )
    p.fragmentShader = p.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos; varying float vH;
        uniform float uSeaY; uniform sampler2D uOuter; uniform vec2 uO0; uniform vec2 uONXY; uniform float uOT;
        ${commonGLSL}
        ${seaGLSL}`
      )
      .replace(
        '#include <opaque_fragment>',
        `
        vec2 mp = vWPos.xz + (uMapSize * 0.5);
        vec2 dd = max(max(-mp, mp - uMapSize), 0.0);
        float dO = length(dd);
        vec4 O = texture2D(uOuter, ((mp - uO0) / uOT + 0.5) / uONXY);
        float hw = vH - uSeaY;
        vec3 col;
        if (hw < 0.0) {
          col = seaShade(mp, max(-O.g, 0.0));
        } else {
          float baseL = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.05);
          float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114)) / baseL;
          col = uPaper * mix(0.9, 1.02, smoothstep(0.2, 1.0, lum));
          float shade = clamp((0.72 - lum) * 1.5, 0.0, 1.0);
          col = mix(col, col * vec3(0.7, 0.665, 0.62), shade * 0.75);
          // sparse contours on the uncharted land
          float k = vH / 8.0;
          float fwk = max(fwidth(k), 1e-5);
          float cl = (1.0 - smoothstep(0.4 * uPx, 1.1 * uPx, abs(k - floor(k + 0.5)) / fwk)) * (1.0 - smoothstep(0.08, 0.2, fwk));
          col = mix(col, uInk, cl * 0.14 * smoothstep(1.0, 3.0, hw));
          // the shore
          float fwh = max(fwidth(hw), 1e-4);
          col = mix(col, uInk, (1.0 - smoothstep(0.7 * uPx, 1.9 * uPx, hw / fwh)) * 0.85);
          // a little scrub
          vec2 sp = mp * 0.35; vec2 c = floor(sp), f = fract(sp);
          float r = length(f - (hash22(c) * 0.6 + 0.2)) / max(fwidth(sp.x), 1e-4);
          col = mix(col, uInk, (1.0 - smoothstep(0.5 * uPx, 1.2 * uPx, r)) * step(0.82, hash12(c)) * 0.45 * (1.0 - smoothstep(0.3, 0.7, fwidth(sp.x))));
        }
        // Beyond BlueGate the mainland disappears into the same fog as
        // the gate. Keep the ocean visible through mist on the other sides.
        float fade = smoothstep(110.0, 650.0, dO);
        col = mix(col, uBg, eastFog(mp, max(vH, 0.0)));
        outgoingLight = col;
        #include <opaque_fragment>
        gl_FragColor.a = 1.0 - fade;`
      )
  }
  y.customProgramCacheKey = () => 'outer'
  const m = new Mesh(f, y)
  m.receiveShadow = true
  m.renderOrder = 1
  m.name = 'outer'
  return m
}
export { terrainUniforms, sea, buildTerrain, terrainLOD }
