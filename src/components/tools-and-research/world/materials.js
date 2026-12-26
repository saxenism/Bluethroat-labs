import {
  ColorManagement,
  Color,
  Vector3,
  Vector2,
  Vector4,
  FrontSide,
  MeshLambertMaterial,
} from 'three'
// The engraving shaders expect unconverted RGB channel values.
const originalColorManagement = ColorManagement.enabled
ColorManagement.enabled = false
const palette = {
  paper: new Color('#f1e7cf'),
  paper2: new Color('#e7dbbd'),
  stone: new Color('#ece2c8'),
  roof: new Color('#d6c6a2'),
  wood: new Color('#c2a77f'),
  dark: new Color('#4a4035'),
  ink: new Color('#3a3229'),
  red: new Color('#b4412d'),
  blue: new Color('#2f56b0'),
  sepia: new Color('#987654'),
  bg: new Color('#ebe3d0'),
  sea: new Color('#211f1b'),
  redB: new Color('#e8361b'),
}
ColorManagement.enabled = originalColorManagement
const uniforms = {
  uTime: { value: 0 },
  uInk: { value: palette.ink.clone() },
  uPaper: { value: palette.paper.clone() },
  uRed: { value: palette.red.clone() },
  uPx: { value: 1 },
  uCamDist: { value: 1500 },
  uCamPos: { value: new Vector3() },
  uMapSize: { value: new Vector2() },
  uFog: { value: new Vector2() },
  uSel: { value: null },
  uHover: { value: null },
  uSelAmt: { value: 0 },
  uHoverAmt: { value: 0 },
  uBg: { value: palette.bg.clone() },
  uSea: { value: palette.sea.clone() },
  uRedB: { value: palette.redB.clone() },
  uMist: { value: new Vector4(1, 0, 0, 0) },
  uSunDir: { value: new Vector3(-0.7, 0.7, 0.2).normalize() },
  uWaveAxis: { value: 0 },
}
const commonGLSL = `
uniform float uTime;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uRed;
uniform float uPx;
uniform float uCamDist;
uniform vec2 uMapSize;
uniform vec2 uFog;
uniform vec3 uBg;
uniform vec3 uSea;
uniform vec3 uRedB;
uniform float uWaveAxis;

float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm2(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }

// parallel lines across coordinate u that keep ~targetPx spacing on screen at any zoom.
// odd lines of the finer octave fade out as the coarser one takes over, so zooming never pops.
float lodLines(float u, float targetPx, float widthPx, float baseW) {
  float fw = max(fwidth(u), 1e-6);
  float lvl = log2(max(targetPx * fw / baseW, 1e-6));
  float l0 = floor(lvl), t = lvl - l0;
  float s0 = baseW * exp2(l0);
  float k = u / s0;
  float idx = floor(k + 0.5);
  float dpx = abs(k - idx) * s0 / fw;
  float a = 1.0 - smoothstep(widthPx * 0.5 - 0.5, widthPx * 0.5 + 0.6, dpx);
  float odd = mod(abs(idx), 2.0);
  return a * mix(1.0, 1.0 - smoothstep(0.0, 1.0, t), odd);
}
// screen-space engraving for objects: diagonal hatch, cross-hatch in deep shade
float screenHatch(vec2 fc, float shade) {
  float sp = 3.6 * uPx;
  vec2 p = fc / sp;
  float a1 = abs(fract(p.x * 0.7071 + p.y * 0.7071) - 0.5) * sp;
  float a2 = abs(fract(p.x * 0.7071 - p.y * 0.7071) - 0.5) * sp;
  float w1 = clamp((shade - 0.04) * 1.7, 0.0, 1.0) * sp * 0.36;
  float w2 = clamp((shade - 0.68) * 2.6, 0.0, 1.0) * sp * 0.3;
  float l1 = 1.0 - smoothstep(w1 - 0.6, w1 + 0.6, a1);
  float l2 = 1.0 - smoothstep(w2 - 0.6, w2 + 0.6, a2);
  return max(l1 * step(0.01, w1), l2 * step(0.01, w2));
}
// drifting engraved mist strokes over the uncharted east
float mistStrokes(vec2 mp) { return 0.0; }
float mistStrokesOld(vec2 mp) {
  float mz = smoothstep(uFog.x - 20.0, uFog.x + 70.0, mp.x);
  if (mz <= 0.0) return 0.0;
  float row = (mp.y + sin(mp.x * 0.021 + uTime * 0.12) * 7.0) / 8.0;
  float rI = floor(row);
  float sp = 0.5 + hash12(vec2(rI, 1.0));
  float seg = fract((mp.x + uTime * 2.5 * sp) / 70.0 + hash12(vec2(rI, 4.0)));
  float len = 0.18 + 0.32 * hash12(vec2(rI, floor((mp.x + uTime * 2.5 * sp) / 70.0)));
  float on = smoothstep(0.0, 0.04, seg) * (1.0 - smoothstep(len - 0.04, len, seg)) * step(0.35, hash12(vec2(rI, 9.0)));
  float fy = max(fwidth(mp.y), 1e-4);
  float ln = 1.0 - smoothstep(0.35 * uPx, 1.1 * uPx, abs(fract(row) - 0.5) * 8.0 / fy);
  float dense = 1.0 - smoothstep(0.6, 1.6, fy);
  return ln * on * mz * dense;
}
float eastFog(vec2 mp, float h) {
  // a fog bank over the uncharted east, land and sea alike: a broken, drifting edge and slow billows
  if (mp.x < uFog.x - 170.0) return 0.0;
  float x = mp.x + (fbm2(mp * 0.008 + vec2(uTime * 0.012, 0.0)) - 0.5) * 240.0;
  float f = smoothstep(uFog.x, uFog.y, x) * (0.8 - 0.2 * smoothstep(20.0, 90.0, h)) + 0.2 * smoothstep(uMapSize.x - 90.0, uMapSize.x + 40.0, x);
  f *= 0.8 + 0.3 * fbm2(mp * 0.015 - vec2(uTime * 0.02, 0.0));
  return clamp(f, 0.0, 0.96);
}
`
const regionGLSL = `
vec3 regionWash(vec3 col, vec2 mp, float k, float coastal) {
  if (uSelAmt <= 0.0 && uHoverAmt <= 0.0) return col;   // nothing washed: skip the two mask reads (same for every pixel)
  vec2 uvM = mp / uMapSize;
  vec2 S2 = texture2D(uSel, uvM).rg, H2 = texture2D(uHover, uvM).rg;
  // The sea already clips the beach. Reduce the mask's soft fringe there
  // so the wash reaches the waterline even on narrow stretches of sand.
  S2.r = mix(S2.r, smoothstep(0.04, 0.67, S2.r), coastal);
  H2.r = mix(H2.r, smoothstep(0.04, 0.67, H2.r), coastal);
  float sRim = clamp(S2.r - S2.g, 0.0, 1.0), hRim = clamp(H2.r - H2.g, 0.0, 1.0);
  col = mix(col, mix(col * vec3(1.0, 0.93, 0.9), uRedB, 0.2), S2.r * uSelAmt * k);
  col = mix(col, uRedB, sRim * uSelAmt * 0.5 * k);
  col = mix(col, mix(col * vec3(1.0, 0.93, 0.9), uRedB, 0.24), H2.r * uHoverAmt * k);
  col = mix(col, uRedB, hRim * uHoverAmt * 0.6 * k);
  return col;
}
`
const materials = new Map()
export function clearMaterials() {
  materials.clear()
}
function inkMaterial(
  color,
  {
    hatch = 1,
    flat = false,
    emissive = 0,
    side = FrontSide,
    vertexColors = false,
    opacity = 1,
    rim = 0,
    course = 0,
    ao = 0,
  } = {}
) {
  const key = [
    color && color.getHexString?.(),
    hatch,
    flat,
    emissive,
    side,
    vertexColors,
    opacity,
    rim,
    course,
    ao,
  ].join('|')
  if (materials.has(key)) return materials.get(key)
  const material = new MeshLambertMaterial({
    color: color ?? 16777215,
    side,
    vertexColors,
    flatShading: flat,
    transparent: opacity < 1,
    opacity,
  })
  material.userData.hatch = hatch
  material.onBeforeCompile = (f) => {
    f.uniforms.uTime = uniforms.uTime
    f.uniforms.uInk = uniforms.uInk
    f.uniforms.uPaper = uniforms.uPaper
    f.uniforms.uRed = uniforms.uRed
    f.uniforms.uPx = uniforms.uPx
    f.uniforms.uCamDist = uniforms.uCamDist
    f.uniforms.uMapSize = uniforms.uMapSize
    f.uniforms.uFog = uniforms.uFog
    f.uniforms.uBg = uniforms.uBg
    f.uniforms.uSea = uniforms.uSea
    f.uniforms.uRedB = uniforms.uRedB
    f.uniforms.uWaveAxis = uniforms.uWaveAxis
    f.uniforms.uSel = uniforms.uSel
    f.uniforms.uSelAmt = uniforms.uSelAmt
    f.uniforms.uHover = uniforms.uHover
    f.uniforms.uHoverAmt = uniforms.uHoverAmt
    f.uniforms.uHatch = { value: hatch }
    f.uniforms.uEmis = { value: emissive }
    f.uniforms.uRim = { value: rim }
    f.uniforms.uCourse = { value: course }
    f.uniforms.uAO = { value: ao }
    f.vertexShader = f.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWPos;
varying vec3 vLocal;
attribute float aRoof;
varying float vRoof;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 wp4 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4;
        #endif
        vWPos = (modelMatrix * wp4).xyz;
        vLocal = position; vRoof = aRoof;`
      )
    f.fragmentShader = f.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWPos;
varying vec3 vLocal;
varying float vRoof;
uniform float uHatch;
uniform float uEmis;
uniform float uRim;
uniform float uCourse;
uniform float uAO;
uniform sampler2D uSel; uniform float uSelAmt; uniform sampler2D uHover; uniform float uHoverAmt;
` +
          commonGLSL +
          regionGLSL
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float baseL = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.05);
        float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114)) / baseL;
        lum = mix(lum, 1.0, uEmis);
        float tone = smoothstep(0.15, 0.95, lum);
        // far away the hatching can't resolve, so the shade turns into tone
        float farK = smoothstep(250.0, 1400.0, uCamDist) * step(0.01, uHatch);
        vec3 col = diffuseColor.rgb * mix(mix(0.8, 0.62, farK), 1.03, tone);
        float shade = clamp((0.74 - lum) * 1.6, 0.0, 1.0) * uHatch;
        // crowns darken toward their underside, so a wood reads as a crowd of trees from afar
        if (uAO > 0.0) {
          float k = smoothstep(0.7, 2.1, vLocal.y);
          col *= mix(1.0 - uAO * (0.45 + 0.25 * farK), 1.0, k);
          col *= mix(1.0, mix(0.7, 1.04, tone), farK * uAO);
          shade = max(shade, (1.0 - k) * 0.55 * uAO);
        }
        // shade as soft tone, the way light falls on a model, not as drawn lines
        vec3 shadeCol = mix(col * vec3(0.5, 0.47, 0.44), uInk, 0.18);
        col = mix(col, shadeCol, smoothstep(0.0, 1.0, shade) * 0.82);
        if (uCourse > 0.0 && vRoof > 0.5) {
          float k = vLocal.y / uCourse;
          float fk = max(fwidth(k), 1e-5);
          float cl = (1.0 - smoothstep(0.35 * uPx, 1.0 * uPx, abs(fract(k) - 0.5) / fk)) * (1.0 - smoothstep(0.25, 0.6, fk));
          col = mix(col, col * 0.62, cl * 0.6);
        }
        if (uRim > 0.0) {
          float rf = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
          float rk = smoothstep(0.6, 0.86, rf) * uRim * mix(1.0, 0.55, smoothstep(500.0, 2200.0, uCamDist));
          col = mix(col, mix(col, uInk, 0.7), rk * 0.8);
        }
        col = regionWash(col, vWPos.xz + (uMapSize * 0.5), 0.7, 0.0);
        float fg = eastFog(vWPos.xz + (uMapSize * 0.5), vWPos.y);
        col = mix(col, uBg, fg);
        outgoingLight = col;
        #include <opaque_fragment>`
      )
  }
  material.customProgramCacheKey = () =>
    'ink' + hatch + emissive + '|' + (rim > 0) + (course > 0) + (ao > 0)
  materials.set(key, material)
  return material
}
export { uniforms, commonGLSL, regionGLSL, inkMaterial, palette }
