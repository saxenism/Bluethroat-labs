import { tidePeriod } from './motion'
import { bridgeAt, groundHeight, world, shoreDistance } from './world'
import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector2,
  ShapeUtils,
  BufferAttribute,
  ShaderMaterial,
  DoubleSide,
  Group,
  Mesh,
} from 'three'
import { uniforms, commonGLSL, regionGLSL } from './materials'
import { terrainUniforms } from './terrain'
function surfacePoint(path, step) {
  const points = [path[0]]
  for (let i = 1; i < path.length; i++) {
    const [s, o] = path[i - 1]
    const [r, a] = path[i]
    const c = Math.max(1, Math.ceil(Math.hypot(r - s, a - o) / step))
    for (let l = 1; l <= c; l++) {
      const u = l / c
      const d = [s + (r - s) * u, o + (a - o) * u]
      for (let f = 2; f < path[i].length; f++)
        d.push(path[i - 1][f] + (path[i][f] - path[i - 1][f]) * u)
      points.push(d)
    }
  }
  return points
}
function strokeGeometry(
  path,
  {
    half: halfWidthAt = 1,
    lift = 0.25,
    step = 1.2,
    height = null,
    closed = false,
    skip = null,
  } = {}
) {
  const points = surfacePoint(closed ? [...path, path[0]] : path, step)
  const positions = []
  const uv = []
  const indices = []
  let distance = 0
  for (let f = 0; f < points.length; f++) {
    const g = points[Math.max(0, f - 1)]
    const v = points[Math.min(points.length - 1, f + 1)]
    let y = v[0] - g[0]
    let m = v[1] - g[1]
    const p = Math.hypot(y, m) || 1
    y /= p
    m /= p
    if (f > 0)
      distance += Math.hypot(
        points[f][0] - points[f - 1][0],
        points[f][1] - points[f - 1][1]
      )
    const E =
      typeof halfWidthAt === 'function'
        ? halfWidthAt(f, points[f])
        : halfWidthAt
    for (const x of [-1, 1]) {
      const M = points[f][0] - m * E * x
      const R = points[f][1] + y * E * x
      const P = height
        ? height(M, R, points[f])
        : Math.max(
            groundHeight(M, R),
            groundHeight(points[f][0], points[f][1]) - 0.6
          )
      positions.push(M - world.W / 2, P + lift, R - world.H / 2)
      uv.push(distance, x)
    }
    if (f > 0 && !skip?.(...points[f])) {
      const x = (f - 1) * 2
      indices.push(x, x + 2, x + 1, x + 1, x + 2, x + 3)
    }
  }
  const d = new BufferGeometry()
  d.setAttribute('position', new Float32BufferAttribute(positions, 3))
  d.setAttribute('aUV', new Float32BufferAttribute(uv, 2))
  d.setIndex(indices)
  return d
}
function polygonGeometry(
  t,
  { maxEdge: e = 3, lift: n = 0.2, height: i = null, attrs: s = {} } = {}
) {
  const o = t.map(([E, x]) => new Vector2(E, x))
  if (ShapeUtils.isClockWise(o)) o.reverse()
  const r = ShapeUtils.triangulateShape(o, [])
  const a = o.map((E) => E.x)
  const c = o.map((E) => E.y)
  let l = new Int32Array(r.length * 3)
  r.forEach((E, x) => {
    l[x * 3] = E[0]
    l[x * 3 + 1] = E[1]
    l[x * 3 + 2] = E[2]
  })
  const u = e * e
  const d = (E, x) => {
    const M = a[E] - a[x]
    const R = c[E] - c[x]
    return M * M + R * R
  }
  for (let E = 0; E < 7; E++) {
    const x = new Map()
    const M = (F, T) => {
      const b = F < T ? F * 1048576 + T : T * 1048576 + F
      let k = x.get(b)
      if (k === undefined) {
        k = a.length
        x.set(b, k)
        a.push((a[F] + a[T]) / 2)
        c.push((c[F] + c[T]) / 2)
      }
      return k
    }
    let R = false
    let P = 0
    const S = new Int32Array(l.length * 4)
    for (let F = 0; F < l.length; F += 3) {
      const T = l[F]
      const b = l[F + 1]
      const k = l[F + 2]
      if (d(T, b) > u || d(b, k) > u || d(k, T) > u) {
        R = true
        const _ = M(T, b)
        const D = M(b, k)
        const C = M(k, T)
        S.set([T, _, C, _, b, D, C, D, k, _, D, C], P)
        P += 12
      } else {
        S[P++] = T
        S[P++] = b
        S[P++] = k
      }
    }
    l = S.subarray(0, P)
    if (!R) break
  }
  const f = a.length
  const g = t.length
  const v = new Float64Array(g * 4)
  for (let E = 0; E < g; E++) {
    const x = t[E]
    const M = t[(E + 1) % g]
    v[E * 4] = x[0]
    v[E * 4 + 1] = x[1]
    v[E * 4 + 2] = M[0] - x[0]
    v[E * 4 + 3] = M[1] - x[1]
  }
  const y = new Float32Array(f * 3)
  const m = new Float32Array(f)
  for (let E = 0; E < f; E++) {
    const x = a[E]
    const M = c[E]
    let R = 1000000000000000000
    for (let P = 0; P < g * 4; P += 4) {
      const S = v[P]
      const F = v[P + 1]
      const T = v[P + 2]
      const b = v[P + 3]
      const k = x - S
      const _ = M - F
      const D = Math.max(0, Math.min(1, (k * T + _ * b) / (T * T + b * b || 1)))
      const C = k - T * D
      const L = _ - b * D
      const V = C * C + L * L
      if (V < R) R = V
    }
    y[E * 3] = x - world.W / 2
    y[E * 3 + 1] = (i ? i(x, M) : groundHeight(x, M)) + n
    y[E * 3 + 2] = M - world.H / 2
    m[E] = Math.sqrt(R)
  }
  const p = new BufferGeometry()
  p.setAttribute('position', new BufferAttribute(y, 3))
  p.setAttribute('aEdge', new BufferAttribute(m, 1))
  for (const [E, x] of Object.entries(s))
    p.setAttribute(E, new BufferAttribute(new Float32Array(f).fill(x), 1))
  p.setIndex(
    new BufferAttribute(f > 65535 ? new Uint32Array(l) : new Uint16Array(l), 1)
  )
  return p
}
function combineGeometry(t) {
  const e = new BufferGeometry()
  const n = Object.keys(t[0].attributes)
  const i = t.reduce((a, c) => a + c.attributes.position.count, 0)
  for (const a of n) {
    const c = t[0].attributes[a].itemSize
    const l = new Float32Array(i * c)
    let u = 0
    for (const d of t) {
      l.set(d.attributes[a].array, u)
      u += d.attributes[a].array.length
    }
    e.setAttribute(a, new BufferAttribute(l, c))
  }
  const s = new Uint32Array(t.reduce((a, c) => a + c.index.count, 0))
  let o = 0
  let r = 0
  for (const a of t) {
    const c = a.index.array
    for (let l = 0; l < c.length; l++) s[r++] = c[l] + o
    o += a.attributes.position.count
  }
  e.setIndex(new BufferAttribute(s, 1))
  return e
}
const uniformDeclarations = (t) =>
  Object.entries(t).map(([e, n]) => {
    const i = n.value
    return `uniform ${typeof i === 'number' ? 'float' : i?.isVector2 ? 'vec2' : i?.isVector3 || i?.isColor ? 'vec3' : i?.isVector4 ? 'vec4' : 'sampler2D'} ${e};`
  }).join(`
`)
const overlayMaterial = (t, e = {}, n = null, { wash, ...options } = {}) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    side: DoubleSide,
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
      ...e,
    },
    vertexShader:
      n ??
      `
    attribute vec2 aUV; attribute float aEdge; attribute float aAngle; attribute float aKind; attribute float aTone;
    varying vec2 vUV; varying float vEdge; varying float vAngle; varying float vKind; varying float vTone; varying vec3 vWPos;
    void main() { vUV = aUV; vEdge = aEdge; vAngle = aAngle; vKind = aKind; vTone = aTone;
      vec4 w = modelMatrix * vec4(position, 1.0); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
    varying vec2 vUV; varying float vEdge; varying float vAngle; varying float vKind; varying float vTone; varying vec3 vWPos;
    ${commonGLSL}
    ${uniformDeclarations(e)}
    ${wash ? regionGLSL : ''}
    void main() {
      vec2 mp = vWPos.xz + (uMapSize * 0.5);
      float fg = eastFog(mp, vWPos.y);
      ${t}
    }`,
    ...options,
  })
function buildOverlays() {
  const group = new Group()
  group.name = 'overlays'
  const fields = combineGeometry(
    world.parcels.map((S) =>
      polygonGeometry(S.poly, {
        maxEdge: 4.5,
        lift: 0.18,
        attrs: {
          aAngle: (S.angle * Math.PI) / 180,
          aKind: S.kind,
          aTone: S.tone ?? 0.5,
        },
      })
    )
  )
  fields.setAttribute(
    'aUV',
    new Float32BufferAttribute(
      new Float32Array(fields.attributes.position.count * 2),
      2
    )
  )
  const vertexShader = `
    attribute vec2 aUV; attribute float aEdge; attribute float aAngle; attribute float aKind; attribute float aTone;
    varying vec2 vUV; varying float vEdge; varying float vAngle; varying float vKind; varying float vTone; varying vec3 vWPos;
    void main() { vUV = aUV; vEdge = aEdge; vAngle = aAngle; vKind = aKind; vTone = aTone;
      vec4 w = modelMatrix * vec4(position, 1.0); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
  const fieldMesh = new Mesh(
    fields,
    overlayMaterial(
      `
      vec2 dir = vec2(cos(vAngle), sin(vAngle));
      vec2 nrm = vec2(-dir.y, dir.x);
      float kind = floor(vKind + 0.5);
      float t = vTone - 0.5;
      float zoomFar = smoothstep(0.25, 1.1, fwidth(mp.x));
      // light from the north-west: a ridge is lit on that flank and shaded on the other
      vec2 Ls = normalize(vec2(-0.75, -0.66));
      vec3 wash; float washA; float dark = 0.0, light = 0.0;
      if (kind < 2.5 || (kind > 3.5 && kind < 4.5)) {
        // vine rows and plough furrows, pressed into the ground like the reference: each row a broken,
        // knotted shadow stroke with a pale lit flank beside it
        bool plough = kind > 3.5;
        float sp = kind < 0.5 ? 4.1 : (kind < 1.5 ? 2.9 : (kind < 2.5 ? 3.5 : 1.7));
        float along = dot(mp, dir);
        float u = dot(mp, nrm) / sp;
        float rI = floor(u);
        float fwu = max(fwidth(u), 1e-5);
        float rowsPx = 1.0 / fwu;
        // rows wander a little, and every vine is its own knot of leaves
        float wav = (vnoise(vec2(along * 0.45, rI * 2.3)) - 0.5) * 0.12 + (vnoise(vec2(along * 2.1, rI * 5.1)) - 0.5) * 0.06;
        float fu = fract(u + wav);
        float plant = plough ? 1.0 : 0.55 + 0.45 * abs(sin(along * 1.43 + rI * 1.7));
        float knots = plough ? 0.75 + 0.25 * vnoise(vec2(along * 0.3, rI * 1.7))
                             : (0.3 + 0.7 * vnoise(vec2(along * 1.9, rI * 3.1))) * plant;
        float side = sign(dot(nrm, Ls) + 1e-3);
        float wD = clamp(rowsPx * (plough ? 0.26 : 0.3) * (0.45 + 0.7 * knots), 0.7 * uPx, 4.0 * uPx);
        float dC = abs(fu - 0.5 + side * 0.1) / fwu;
        float lC = abs(fu - 0.5 - side * 0.22) / fwu;
        float shadowS = 1.0 - smoothstep(wD * 0.5 - 0.6, wD * 0.5 + 0.9, dC);
        float lightS = 1.0 - smoothstep(wD * 0.35 - 0.6, wD * 0.35 + 0.9, lC);
        float fade = smoothstep(2.6 * uPx, 5.0 * uPx, rowsPx);
        float farRows = lodLines(dot(mp, nrm), 4.6 * uPx, 0.8 * uPx, sp);
        dark = mix(farRows * 0.2 + 0.04, shadowS * (0.3 + 0.32 * knots), fade);
        light = lightS * 0.55 * fade;
        // stakes along the vine rows when close
        float v = along / 2.2;
        float stake = (1.0 - smoothstep(0.0, 0.14, abs(fract(v) - 0.5))) * (1.0 - smoothstep(0.06, 0.16, abs(fu - 0.5))) * smoothstep(10.0 * uPx, 20.0 * uPx, rowsPx);
        dark = max(dark, stake * 0.45 * (plough ? 0.0 : 1.0));
        wash = plough ? vec3(0.84, 0.79, 0.69) : vec3(0.88, 0.85, 0.75);
        washA = (plough ? 0.32 : 0.28) + 0.12 * t;
      } else if (kind < 3.5) {        // meadow: short grass strokes
        wash = vec3(0.9, 0.89, 0.79); washA = 0.2 + 0.1 * t;
        vec2 q = mp * 0.42; vec2 c = floor(q), f = fract(q);
        vec2 o = hash22(c) * 0.6 + 0.2;
        vec2 dd = (f - o) / max(fwidth(q.x), 1e-5);
        float tuft = (1.0 - smoothstep(0.4 * uPx, 1.1 * uPx, abs(dd.x + dd.y * 0.25))) * step(-3.2 * uPx, dd.y) * step(dd.y, 0.0) * step(0.45, hash12(c + 3.1));
        dark = tuft * 0.4 * (1.0 - smoothstep(0.35, 0.8, fwidth(q.x)));
      } else if (kind < 5.5) {        // wheat: pale, softly combed
        wash = vec3(0.95, 0.91, 0.77); washA = 0.3 + 0.1 * t;
        float comb = lodLines(dot(mp, nrm) + 0.6 * sin(dot(mp, dir) * 0.35), 3.2 * uPx, 0.7 * uPx, 0.4);
        float brk = smoothstep(0.3, 0.6, vnoise(mp * vec2(0.6, 0.6)));
        dark = comb * brk * 0.16;
      } else if (kind < 6.5) {        // orchard: grass between the trees
        wash = vec3(0.88, 0.86, 0.75); washA = 0.24 + 0.08 * t;
        vec2 q = mp * 0.3; vec2 c = floor(q);
        float st = (1.0 - smoothstep(0.5 * uPx, 1.2 * uPx, length(fract(q) - hash22(c) * 0.8 - 0.1) / max(fwidth(q.x), 1e-4))) * step(0.6, hash12(c));
        dark = st * 0.3 * (1.0 - smoothstep(0.3, 0.7, fwidth(q.x)));
      } else if (kind < 7.5) {        // fallow: stipple
        wash = vec3(0.9, 0.86, 0.76); washA = 0.22 + 0.1 * t;
        vec2 q = mp * 0.7; vec2 c = floor(q);
        float st = (1.0 - smoothstep(0.5 * uPx, 1.2 * uPx, length(fract(q) - hash22(c) * 0.7 - 0.15) / max(fwidth(q.x), 1e-4))) * step(0.55, hash12(c));
        dark = st * 0.36 * (1.0 - smoothstep(0.3, 0.7, fwidth(q.x)));
      } else {                        // pixel plots (BluePaper): small raised square beds in a few close shades
        vec2 q = vec2(dot(mp, dir), dot(mp, nrm)) / 3.4;
        vec2 c = floor(q), f = fract(q);
        float hsh = hash12(c);
        wash = mix(vec3(0.92, 0.89, 0.8), vec3(0.76, 0.71, 0.62), floor(hsh * 3.0) / 2.0); washA = 0.36 + 0.08 * t;
        vec2 fq = max(fwidth(q), vec2(1e-4));
        vec2 Lq = vec2(dot(Ls, dir), dot(Ls, nrm));
        float sx = Lq.x < 0.0 ? (1.0 - f.x) / fq.x : f.x / fq.x;   // px to the shaded border
        float sy = Lq.y < 0.0 ? (1.0 - f.y) / fq.y : f.y / fq.y;
        float lx = Lq.x < 0.0 ? f.x / fq.x : (1.0 - f.x) / fq.x;   // px to the lit border
        float ly = Lq.y < 0.0 ? f.y / fq.y : (1.0 - f.y) / fq.y;
        float near = 1.0 - smoothstep(0.15, 0.4, fwidth(q.x));
        dark = (1.0 - smoothstep(0.6 * uPx, 1.6 * uPx, min(sx, sy))) * 0.3 * near;
        light = (1.0 - smoothstep(0.4 * uPx, 1.3 * uPx, min(lx, ly))) * 0.5 * near;
      }
      // the headland: a soft groove inside every edge, then a fine edge
      float fe = max(fwidth(vEdge), 1e-4);
      float edge = (1.0 - smoothstep(0.45 * uPx, 1.2 * uPx, vEdge / fe)) * mix(0.34, 0.14, zoomFar);
      float head = (1.0 - smoothstep(0.5, 1.6, vEdge)) * 0.1 * (1.0 - zoomFar);
      washA *= mix(1.0, 0.8, zoomFar);
      vec3 inkW = mix(uInk, vec3(0.52, 0.47, 0.4), 0.3);
      vec3 col = mix(wash, inkW, clamp(dark + head, 0.0, 1.0));
      col = mix(col, vec3(0.995, 0.978, 0.935), light);
      col = mix(col, inkW, edge);
      col = regionWash(col, mp, 1.0, 0.0);
      float alpha = clamp(washA + dark * 0.85 + light * 0.55 + head + edge * 0.9, 0.0, 0.95);
      gl_FragColor = vec4(col, alpha * (1.0 - fg));`,
      {
        uSel: terrainUniforms.uSel,
        uSelAmt: terrainUniforms.uSelAmt,
        uHover: terrainUniforms.uHover,
        uHoverAmt: terrainUniforms.uHoverAmt,
      },
      vertexShader,
      { wash: true }
    )
  )
  fieldMesh.renderOrder = 2
  fieldMesh.name = 'fields'
  group.add(fieldMesh)
  if (world.lanes.length) {
    const S = new Mesh(
      combineGeometry(
        world.lanes.map((F) =>
          strokeGeometry(F, { half: 1.5, lift: 0.22, step: 1, skip: bridgeAt })
        )
      ),
      overlayMaterial(
        `
        float fv = max(fwidth(vUV.y), 1e-5);
        float across = abs(vUV.y);
        float bed = 1.0 - smoothstep(0.7, 1.0, across);
        float rim = (1.0 - smoothstep(0.0, 1.6 * uPx * fv, abs(across - 0.86))) ;
        float rut = 1.0 - smoothstep(0.0, 0.07, abs(across - 0.42));
        float near = 1.0 - smoothstep(230.0,475.0,uCamDist);
        vec3 col = mix(vec3(0.965, 0.935, 0.85), uInk, rim * 0.55 + rut * 0.25 * near);
        float a = max(bed * .44, rim * .26) * mix(.82,1.24,near);
        gl_FragColor = vec4(col, a * (1.0 - fg));`
      )
    )
    S.renderOrder = 3
    S.name = 'lanes'
    group.add(S)
  }
  const s = []
  for (const [, F] of Object.entries(world.rivers)) {
    const T = F.slice()
    const b = T[T.length - 2]
    const k = T[T.length - 1]
    const _ = k[0] - b[0]
    const D = k[1] - b[1]
    const C = Math.hypot(_, D) || 1
    if (shoreDistance(k[0], k[1]) < 6)
      for (let L = 1; L <= 4; L++)
        T.push([
          k[0] + (_ / C) * 4 * L,
          k[1] + (D / C) * 4 * L,
          k[2],
          k[3] * (1 + L * 0.25),
        ])
    s.push(
      strokeGeometry(T, {
        half: (L, V) => V[3],
        lift: 0,
        step: 1,
        height: (L, V, K) =>
          shoreDistance(K[0], K[1]) < 0.5 ? -0.6 : Math.max(K[2], 0.42),
      })
    )
  }
  const rivers = new Mesh(
    combineGeometry(s),
    overlayMaterial(`
      float across = abs(vUV.y);
      float fwv = max(fwidth(vUV.x), 1e-5);
      float near = smoothstep(0.35, 0.08, fwv);
      float laneI = floor(vUV.y * 1.5 + 1.5);
      float lane = abs(fract(vUV.y * 1.5 + 1.5) - 0.5);
      float f = fract(vUV.x * 0.07 - uTime * 0.22 + hash12(vec2(laneI, 3.0)) * 5.0);
      float dash = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.22, 0.32, f));
      float flow = dash * (1.0 - smoothstep(0.05, 0.12, lane)) * step(across, 0.75);
      vec3 col = mix(uInk, uPaper * 0.9, flow * near * 0.45);
      float a = 1.0 - smoothstep(0.82, 1.0, across);
      gl_FragColor = vec4(col, a * 0.94 * (1.0 - fg));`)
  )
  rivers.renderOrder = 3
  rivers.name = 'rivers'
  group.add(rivers)
  const r = world.lakes.map((S) =>
    polygonGeometry(S.poly, {
      maxEdge: 6,
      lift: 0,
      height: () => S.level + 0.55,
    })
  )
  r.forEach((S) =>
    S.setAttribute(
      'aKind',
      new Float32BufferAttribute(
        new Float32Array(S.attributes.position.count),
        1
      )
    )
  )
  const a = (S, F) => {
    const T = S.reduce((k, _) => k + _[0], 0) / S.length
    const b = S.reduce((k, _) => k + _[1], 0) / S.length
    return S.map(([k, _]) => {
      const D = Math.hypot(k - T, _ - b) || 1
      return [k + ((k - T) / D) * F, _ + ((_ - b) / D) * F]
    })
  }
  const c = world.pools.map((S) =>
    polygonGeometry(a(S, 1.8), { maxEdge: 3, lift: 0, height: () => 0.62 })
  )
  c.forEach((S) =>
    S.setAttribute(
      'aKind',
      new Float32BufferAttribute(
        new Float32Array(S.attributes.position.count).fill(1),
        1
      )
    )
  )
  const waters = new Mesh(
    combineGeometry([...r, ...c]),
    overlayMaterial(
      `
      float fe = max(fwidth(vEdge), 1e-4);
      float shore = 1.0 - smoothstep(0.7 * uPx, 1.8 * uPx, vEdge / fe);
      float ln = lodLines(mp.y + 0.3 * sin(mp.x * 0.2 + uTime), 4.0 * uPx, 0.9 * uPx, 0.1) * smoothstep(1.0, 5.0, vEdge);
      vec3 col = vKind > 0.5 ? uInk : mix(mix(uSea * 1.15, vec3(0.86, 0.82, 0.72), ln * 0.35), uInk, shore);
      float glint = vKind > 0.5 ? smoothstep(0.92, 0.97, vnoise(mp * 0.5 + uTime * 0.3)) * smoothstep(1.0, 2.5, vEdge) : 0.0;
      col = mix(col, uPaper, glint * 0.5);
      gl_FragColor = vec4(col, (vKind > 0.5 ? 0.93 : 1.0) * (1.0 - fg));`,
      {},
      null,
      { transparent: true }
    )
  )
  waters.renderOrder = 3
  waters.name = 'waters'
  group.add(waters)
  const u = polygonGeometry(world.marsh, { maxEdge: 6, lift: 0.12 })
  u.setAttribute(
    'aKind',
    new Float32BufferAttribute(new Float32Array(u.attributes.position.count), 1)
  )
  const d = new Mesh(
    u,
    overlayMaterial(`
      // broken water lines that keep their spacing at any zoom
      float rowsL = lodLines(mp.y + 0.8 * sin(mp.x * 0.07), 6.0 * uPx, 0.9 * uPx, 1.2);
      float seg = vnoise(vec2(mp.x * 0.09, floor(mp.y / 3.0) * 1.7));
      float water = rowsL * smoothstep(0.42, 0.5, seg);
      // tufts of sedge: a little fan of three strokes, on two scales so they never vanish
      float tufts = 0.0;
      for (int L = 0; L < 2; L++) {
        float sc = L == 0 ? 0.22 : 0.075;
        vec2 q = mp * sc; vec2 c = floor(q), f = fract(q);
        vec2 o = hash22(c + float(L) * 13.0) * 0.6 + 0.2;
        float fq = max(fwidth(q.x), 1e-5);
        vec2 dd = (f - o) / fq;                       // pixels from the tuft's root
        float hgt = 5.0 * uPx;
        float up = step(-hgt, dd.y) * step(dd.y, 0.0);
        float s1 = 1.0 - smoothstep(0.45 * uPx, 1.1 * uPx, abs(dd.x));
        float s2 = 1.0 - smoothstep(0.45 * uPx, 1.1 * uPx, abs(dd.x - dd.y * 0.45));
        float s3 = 1.0 - smoothstep(0.45 * uPx, 1.1 * uPx, abs(dd.x + dd.y * 0.45));
        float keep = step(0.35, hash12(c + 5.3 + float(L)));
        float vis = L == 0 ? (1.0 - smoothstep(0.12, 0.3, fq)) : smoothstep(0.1, 0.3, fq) * (1.0 - smoothstep(0.6, 1.2, fq));
        tufts = max(tufts, max(s1, max(s2, s3)) * up * keep * vis);
      }
      float inside = smoothstep(1.0, 6.0, vEdge);
      vec3 col = mix(vec3(0.86, 0.84, 0.74), uInk, max(water * 0.55, tufts * 0.7));
      float a = max(0.24 * inside, max(water * 0.5, tufts * 0.6) * inside);
      gl_FragColor = vec4(col, a * (1.0 - fg));`)
  )
  d.renderOrder = 2
  group.add(d)
  const f = world.borders
    .filter((S) => S.length > 1)
    .map((S) => strokeGeometry(S, { half: 0.9, lift: 0.3, step: 1 }))
  const g = new Mesh(
    combineGeometry(f),
    overlayMaterial(`
      float fu = max(fwidth(vUV.x), 1e-5);
      float per = max(4.5, 6.0 * fu * uPx);
      float c = abs(fract(vUV.x / per) - 0.5) * per / fu;
      float r = length(vec2(c, abs(vUV.y) * 0.9 / fu));
      float dotA = 1.0 - smoothstep(0.9 * uPx, 1.7 * uPx, r);
      gl_FragColor = vec4(uInk, dotA * 0.5 * (1.0 - fg));`)
  )
  g.renderOrder = 4
  group.add(g)
  const v = new Mesh(
    combineGeometry(
      world.passes.map((S) =>
        strokeGeometry(S, { half: 0.8, lift: 0.4, step: 1 })
      )
    ),
    overlayMaterial(`
      float fu = max(fwidth(vUV.x), 1e-5);
      float dash = step(0.45, fract(vUV.x / 7.0));
      float a = (1.0 - smoothstep(0.55, 1.0, abs(vUV.y))) * dash;
      gl_FragColor = vec4(uInk, a * 0.7 * (1.0 - fg));`)
  )
  v.renderOrder = 4
  group.add(v)
  const ring = Array.from({ length: 128 }, (_, i) => {
    const angle = (i * Math.PI) / 64
    return [
      1010 + world.capital.ring * Math.cos(angle),
      588 + world.capital.ring * Math.sin(angle),
    ]
  })
  const y = combineGeometry([
    ...Object.values(world.roads).map((path) =>
      strokeGeometry(path, { half: 2.1, lift: 0.3, step: 1, skip: bridgeAt })
    ),
    strokeGeometry(ring, { closed: true, half: 2.6, lift: 0.32, step: 1 }),
  ])
  const road = new Mesh(
    y,
    overlayMaterial(
      `
      float fu = max(fwidth(vUV.x), 1e-5);
      // Transition the whole route together. UV derivatives vary with the
      // direction of each segment, even on a completely level road.
      float near = 1.0 - smoothstep(230.0, 475.0, uCamDist);
      // far: dots every 5.4 units
      float c = abs(fract(vUV.x / 5.4) - 0.5) * 5.4 / fu;
      float r = length(vec2(c, abs(vUV.y) * 2.1 / fu));
      float dotA = 1.0 - smoothstep(1.0 * uPx, 1.9 * uPx, r);
      // near: a worn path with red flagstones down the middle
      float bed = 1.0 - smoothstep(0.75, 1.0, abs(vUV.y));
      vec2 sp = vec2(vUV.x / 1.6, vUV.y * 1.25);
      vec2 cell = floor(sp + vec2(0.5 * mod(floor(sp.y), 2.0), 0.0));
      vec2 f = fract(sp + vec2(0.5 * mod(floor(sp.y), 2.0), 0.0));
      float stone = smoothstep(0.0, 0.12, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 1.6) * step(abs(vUV.y), 0.62);
      float rut = (1.0 - smoothstep(0.0, 0.06, abs(abs(vUV.y) - 0.78)));
      vec3 stoneCol = mix(uRed, uPaper, 0.18 + 0.25 * hash12(cell));
      vec3 nearCol = mix(vec3(0.9, 0.85, 0.74), stoneCol, stone);
      nearCol = mix(nearCol, uInk, rut * 0.5);
      vec3 faded = mix(nearCol, uPaper*.79, .43);
      vec3 col = mix(uRed, mix(faded,nearCol,1.0-smoothstep(115.,275.,uCamDist)), near);
      float a = mix(dotA * .76, bed * .83, near);
      gl_FragColor = vec4(col, a * (1.0 - fg));`
    )
  )
  road.renderOrder = 5
  road.name = 'road'
  group.add(road)
  const p = []
  const E = []
  const x = []
  world.footprints.forEach(([S, F, T]) => {
    const _ = (T * Math.PI) / 180
    const D = Math.cos(_)
    const C = Math.sin(_)
    const L = p.length / 3
    for (const [V, K] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const et = S + D * V * 1.4 - C * K * 0.75
      const nt = F + C * V * 1.4 + D * K * 0.75
      p.push(et - world.W / 2, groundHeight(et, nt) + 0.12, nt - world.H / 2)
      E.push(V, K)
    }
    x.push(L, L + 1, L + 2, L, L + 2, L + 3)
  })
  const M = new BufferGeometry()
  M.setAttribute('position', new Float32BufferAttribute(p, 3))
  M.setAttribute('aUV', new Float32BufferAttribute(E, 2))
  const R = new Float32Array(p.length / 3)
  for (let S = 0; S < R.length; S++)
    R[S] = Math.floor(S / 4) / Math.max(1, world.footprints.length - 1)
  M.setAttribute('aEdge', new BufferAttribute(R, 1))
  M.setIndex(x)
  const P = new Mesh(
    M,
    overlayMaterial(`
      float r = length(vUV * vec2(1.0, 1.0));
      float a = 1.0 - smoothstep(0.7, 1.0, r);
      // the trail is walked, then the tide takes it
      float cyc = fract(uTime / ${tidePeriod().toFixed(5)});
      float walked = step(vEdge, cyc * 1.6);
      float washed = smoothstep(0.55 + vEdge * 0.4, 0.62 + vEdge * 0.4, cyc);
      gl_FragColor = vec4(uInk, a * 0.7 * walked * (1.0 - washed));`)
  )
  P.renderOrder = 4
  group.add(P)
  return group
}
export {
  polygonGeometry,
  combineGeometry,
  overlayMaterial,
  strokeGeometry,
  buildOverlays,
}
