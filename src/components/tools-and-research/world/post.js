import {
  DataUtils,
  DataTexture,
  RedFormat,
  HalfFloatType,
  RepeatWrapping,
  LinearFilter,
  Vector2,
  DepthTexture,
  UnsignedIntType,
  WebGLRenderTarget,
  UnsignedByteType,
  OrthographicCamera,
  ShaderMaterial,
  Matrix4,
  Vector3,
  Mesh,
  PlaneGeometry,
  Scene,
} from 'three'
import { uniforms } from './materials'
function noiseTexture() {
  const e = new Uint16Array(65536)
  const n = (s) => s - Math.floor(s)
  for (let s = 0; s < 256; s++)
    for (let o = 0; o < 256; o++) {
      let r = n(o * 0.1031)
      let a = n(s * 0.1031)
      let c = n(o * 0.1031)
      const l = r * (a + 33.33) + a * (c + 33.33) + c * (r + 33.33)
      r += l
      a += l
      c += l
      e[s * 256 + o] = DataUtils.toHalfFloat(n((r + a) * c))
    }
  const i = new DataTexture(e, 256, 256, RedFormat, HalfFloatType)
  i.wrapS = i.wrapT = RepeatWrapping
  i.magFilter = i.minFilter = LinearFilter
  i.needsUpdate = true
  return i
}
function createPostProcessing(renderer) {
  const size = renderer.getDrawingBufferSize(new Vector2())
  const depth = new DepthTexture(size.x, size.y)
  depth.type = UnsignedIntType
  const target = new WebGLRenderTarget(size.x, size.y, {
    samples: 4,
    depthTexture: depth,
    type: UnsignedByteType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
  })
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const material = new ShaderMaterial({
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: depth },
      tNoise: { value: noiseTexture() },
      uMapSize: uniforms.uMapSize,
      uCamDist: uniforms.uCamDist,
      uRes: { value: size.clone() },
      uNear: { value: 1 },
      uFar: { value: 5000 },
      uInk: uniforms.uInk,
      uBg: uniforms.uBg,
      uPx: uniforms.uPx,
      uTime: uniforms.uTime,
      uEdge: { value: 1 },
      uHaze: { value: new Vector2(4000, 9000) },
      uInvProj: { value: new Matrix4() },
      uCamWorld: { value: new Matrix4() },
      uCamPos: { value: new Vector3() },
      uMist: uniforms.uMist,
      uSunDir: uniforms.uSunDir,
    },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tColor; uniform sampler2D tDepth;
      uniform vec2 uMapSize; uniform vec2 uRes; uniform float uNear; uniform float uFar; uniform vec3 uInk; uniform vec3 uBg; uniform float uPx; uniform float uTime; uniform float uEdge;
      uniform vec2 uHaze;
      uniform float uCamDist;
      uniform mat4 uInvProj; uniform mat4 uCamWorld; uniform vec3 uCamPos; uniform vec4 uMist; uniform vec3 uSunDir;
      float lin(float d) { float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
      float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
      uniform sampler2D tNoise;
      float vnt(vec2 p) { vec2 i = mod(floor(p), 256.0), f = fract(p); return texture2D(tNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnt(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(13.7, 7.3); a *= 0.5; } return s / 0.97; }
      float fbm3(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { s += a * vnt(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(13.7, 7.3); a *= 0.5; } return s / 0.875; }

      vec3 worldAt(vec2 uv, float d) {
        vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
        v /= v.w;
        return (uCamWorld * v).xyz;
      }
      // where the mist lives, in map units: round the margins of the charted sheet and over the fog
      // beyond the gate. Inside it the air is clear (except while the map opens).
      float cover(vec2 mp) {
        vec2 q = abs(mp - uMapSize * 0.5) - (uMapSize * 0.5 - 82.0) + 160.0;
        float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 160.0;
        float m = smoothstep(-80.0, 420.0, sd) * 0.86;
        m = max(m, smoothstep(uMapSize.x - 210.0, uMapSize.x + 20.0, mp.x) * 0.8);
        return max(m, uMist.x);
      }
      vec2 mistP(vec2 xz, float H) {
        vec2 mp = xz + (uMapSize * 0.5);
        return (mp + uMist.yz * (0.7 + H * 0.003)) * 0.0036 + vec2(H * 0.37, uMist.w * 0.012);
      }
      float density(float n, float cov) {
        float thr = mix(0.74, 0.14, cov);
        return smoothstep(thr, thr + 0.28, n);
      }

      void main() {
        vec2 px = 1.0 / uRes;
        float d0 = texture2D(tDepth, vUv).r;
        vec4 c = texture2D(tColor, vUv);
        vec3 col = c.rgb;
        float z0 = lin(d0);
        bool sky = d0 >= 0.99999;
        // distance haze: far land sinks into the air
        float haze = sky ? 1.0 : smoothstep(uHaze.x, uHaze.y, z0);
        // depth silhouettes -> ink (only on the nearer side of a jump, never in the haze or the faded margins)
        float o = 1.0 * uPx;
        float e = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 dir = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1);
          float z1 = lin(texture2D(tDepth, vUv + dir * px * o).r);
          e = max(e, (z1 - z0) / z0);
        }
        float edge = smoothstep(0.035, 0.09, e) * uEdge * smoothstep(0.25, 0.85, c.a) * (1.0 - haze);
        col = mix(col, uInk, edge * 0.85);

        vec3 P = worldAt(vUv, sky ? 0.99999 : d0);
        vec3 Rd = P - uCamPos;
        float tS = length(Rd);
        Rd /= tS;

        // cloud shadows drifting over the ground
        if (!sky) {
          float H = 150.0;
          vec2 xz = P.xz + uSunDir.xz * max(H - P.y, 0.0) / uSunDir.y;
          float cov = cover(xz + (uMapSize * 0.5));
          if (cov > 0.01) col *= 1.0 - density(fbm3(mistP(xz, H)), cov) * 0.16 * cov;
        }
        col = mix(col, uBg, haze);

        // Fade the screen-edge mist as we approach a settlement. The fog
        // beyond BlueGate and the opening clouds stay anchored to the map.
        float viewMist = smoothstep(240.0, 1250.0, uCamDist);
        vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
        float rr = length(q * vec2(0.74, 1.0));
        float vg = smoothstep(0.36, 0.86, rr);
        if (vg * viewMist > 0.0) {
          float wn = fbm3((P.xz + uMist.yz * 0.8) * 0.0042 + vec2(0.0, uMist.w * 0.01));
          float hz = vg * (0.26 + 0.34 * smoothstep(0.3, 0.75, wn)) + smoothstep(0.66, 1.05, rr) * 0.2;
          col = mix(col, mix(vec3(0.8, 0.78, 0.74), uBg, 0.5 + 0.5 * wn), clamp(hz, 0.0, 0.75) * viewMist);
        }

        // two layers of soft mist; the lower one first, the upper one over it
        for (int L = 0; L < 2; L++) {
          float H = L == 0 ? 150.0 : 290.0;
          if (Rd.y > -0.01) continue;
          float tH = (uCamPos.y - H) / -Rd.y;
          if (tH <= 0.0 || tH >= tS) continue;
          vec2 xz = uCamPos.xz + Rd.xz * tH;
          float cov = max(cover(xz + (uMapSize * 0.5)), vg * viewMist * (L == 0 ? 0.75 : 0.6));
          float nearK = smoothstep(30.0, 380.0, tH);        // never a wall of cloud against the lens
          if (cov * nearK < 0.01) continue;
          vec2 p = mistP(xz, H);
          float n = fbm(p);
          float dn = density(n, cov);
          // lit on the sun side, a soft grey belly on the other
          float n2 = fbm3(p + uSunDir.xz * 0.05);
          float lit = clamp(0.62 + (n - n2) * 5.0, 0.0, 1.0);
          vec3 cc = mix(vec3(0.7, 0.68, 0.645), vec3(0.978, 0.966, 0.935), lit);
          float a = dn * nearK * mix(0.78, 0.97, uMist.x) * (L == 0 ? 0.92 : 0.82);
          col = mix(col, cc, a);
        }

        // paper: grain, long fibres, a faint tooth
        vec2 fc = gl_FragCoord.xy / max(1.0, uPx);
        float g = hash(floor(gl_FragCoord.xy / max(1.0, uPx * 0.75)));
        float fib = vn(vec2(fc.x * 0.006, fc.y * 0.22)) * vn(vec2(fc.x * 0.02 + 7.0, fc.y * 0.5));
        float tooth = vn(fc * 0.35);
        col *= (0.978 + 0.036 * g) * (1.0 - 0.035 * smoothstep(0.25, 0.7, fib)) * (0.99 + 0.02 * tooth);
        // the world in grey, no sepia: only true reds (roads, banners, the hover wash) and the bluethroats' blue keep their colour
        float cmx = max(col.r, max(col.g, col.b)), cmn = min(col.r, min(col.g, col.b)), cd = cmx - cmn;
        float hue = 0.0;
        if (cd > 1e-4) {
          if (cmx == col.r) hue = mod((col.g - col.b) / cd, 6.0) / 6.0;
          else if (cmx == col.g) hue = ((col.b - col.r) / cd + 2.0) / 6.0;
          else hue = ((col.r - col.g) / cd + 4.0) / 6.0;
        }
        // red family: up to ~22 degrees (the roads, banners, and the hover wash, which is red mixed into the paper);
        // the browns (wood, roofs, ink) start at ~26 degrees and go grey with everything else
        float isRed = max(1.0 - smoothstep(0.061, 0.072, hue), smoothstep(0.94, 0.97, hue)) * smoothstep(0.2, 0.3, cd / max(cmx, 1e-4));
        float isBlue = smoothstep(0.53, 0.56, hue) * (1.0 - smoothstep(0.70, 0.73, hue)) * smoothstep(0.3, 0.5, cd / max(cmx, 1e-4));
        vec3 grey = vec3(dot(col, vec3(0.2126, 0.7152, 0.0722)));
        // a kept red is re-tinted to the map's one red (#e8361b) at the same strength, so the cream mixed into it doesn't turn it orange
        vec3 redDir = vec3(0.91, 0.212, 0.106) - dot(vec3(0.91, 0.212, 0.106), vec3(0.2126, 0.7152, 0.0722));
        vec3 red = grey + redDir * (cd / 0.804);
        col = mix(mix(grey, red, isRed), col, isBlue);
        // the whole map a touch darker, so the names and the sigils stand out on it
        col *= 0.92;
        gl_FragColor = vec4(col, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  const scene = new Scene()
  scene.add(quad)
  return {
    dispose() {
      target.dispose()
      quad.geometry.dispose()
      material.uniforms.tNoise.value.dispose()
      material.dispose()
    },
    rt: target,
    mat: material,
    setSize(width, height, pixelRatio = 1) {
      const samples = pixelRatio >= 1.5 ? 2 : 4
      if (target.samples !== samples) {
        target.samples = samples
        target.dispose()
      }
      target.setSize(width, height)
      depth.image.width = width
      depth.image.height = height
      material.uniforms.uRes.value.set(width, height)
    },
    render(worldScene, worldCamera) {
      material.uniforms.uNear.value = worldCamera.near
      material.uniforms.uFar.value = worldCamera.far
      const distance = uniforms.uCamDist.value
      material.uniforms.uHaze.value.set(
        distance * 1.5 + 420,
        distance * 4.2 + 2600
      )
      renderer.setRenderTarget(target)
      renderer.render(worldScene, worldCamera)
      renderer.setRenderTarget(null)
      material.uniforms.uInvProj.value.copy(worldCamera.projectionMatrixInverse)
      material.uniforms.uCamWorld.value.copy(worldCamera.matrixWorld)
      material.uniforms.uCamPos.value.copy(worldCamera.position)
      renderer.render(scene, camera)
    },
  }
}
export { createPostProcessing }
