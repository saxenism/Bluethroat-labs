import {
  ShaderChunk,
  DepthTexture,
  UnsignedIntType,
  LessEqualCompare,
  LinearFilter,
  WebGLRenderTarget,
  RedFormat,
  UnsignedByteType,
  NearestFilter,
  Frustum,
  Matrix4,
  Box3,
} from 'three'
// Hardware depth comparisons use the map’s four-tap directional filter.
const original = ShaderChunk.shadowmap_pars_fragment
const filtered = original
  .replace(
    'uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];',
    'uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];'
  )
  .replace(
    '\tfloat getShadow(',
    `
	float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		if ( inFrustum && shadowCoord.z <= 1.0 ) {
			vec2 ts = 1.0 / shadowMapSize;
			vec2 tc = shadowCoord.xy * shadowMapSize - 0.5;   // texel space, texel centres on integers
			vec2 b = floor( tc ), f = tc - b;
			vec2 w0 = 2.0 - f, w1 = 1.0 + f;                   // weights of texel pairs (b-1, b) and (b+1, b+2)
			vec2 p0 = ( b - 0.5 + 1.0 / w0 ) * ts, p1 = ( b + 1.5 + f / w1 ) * ts;
			shadow = ( w0.x * w0.y * texture( shadowMap, vec3( p0.x, p0.y, shadowCoord.z ) )
				+ w1.x * w0.y * texture( shadowMap, vec3( p1.x, p0.y, shadowCoord.z ) )
				+ w0.x * w1.y * texture( shadowMap, vec3( p0.x, p1.y, shadowCoord.z ) )
				+ w1.x * w1.y * texture( shadowMap, vec3( p1.x, p1.y, shadowCoord.z ) ) ) * ( 1.0 / 9.0 );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	float getShadow(`
  )
function configureShadows(renderer, sun, culling = null) {
  ShaderChunk.shadowmap_pars_fragment = filtered
  const { x: width, y: height } = sun.shadow.mapSize
  const depth = new DepthTexture(width, height, UnsignedIntType)
  depth.compareFunction = LessEqualCompare
  depth.minFilter = depth.magFilter = LinearFilter
  const target = new WebGLRenderTarget(width, height, {
    format: RedFormat,
    type: UnsignedByteType,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthTexture: depth,
  })
  target.texture.name = 'sun.shadowMap'
  const sampler = {
    texture: depth,
    dispose() {
      target.dispose()
      ShaderChunk.shadowmap_pars_fragment = original
    },
  }
  sun.shadow.map = sampler
  const shadowMap = renderer.shadowMap
  const render = shadowMap.render.bind(shadowMap)
  shadowMap.render = (u, d, f) => {
    sun.shadow.map = target
    if (culling && u.length && shadowMap.enabled && shadowMap.autoUpdate)
      culling.hide(f)
    render(u, d, f)
    culling?.restore()
    sun.shadow.map = sampler
  }
}
const frustum = new Frustum()
const projection = new Matrix4()
const bounds = new Box3()
function shadowCulling(direction) {
  const dx = -direction.x / direction.y
  const dz = -direction.z / direction.y
  let meshes = []
  const hidden = []
  const boxFor = (r) => {
    if (r.isInstancedMesh) {
      if (!r.boundingBox) r.computeBoundingBox()
      return r.boundingBox
    }
    if (!r.geometry.boundingBox) r.geometry.computeBoundingBox()
    return r.geometry.boundingBox
  }
  return {
    collect(r, a = []) {
      meshes = []
      r.traverse((c) => {
        if (
          c.isMesh &&
          c.frustumCulled !== false &&
          !a.some((l) => l === c || isDescendant(c, l))
        )
          meshes.push(c)
      })
      return meshes.length
    },
    hide(r) {
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse)
      )
      for (const a of meshes) {
        if (!a.castShadow || !a.visible) continue
        bounds.copy(boxFor(a)).applyMatrix4(a.matrixWorld)
        const c = bounds.max.y - Math.min(bounds.min.y, -2)
        if (dx > 0) bounds.max.x += c * dx
        else bounds.min.x += c * dx
        if (dz > 0) bounds.max.z += c * dz
        else bounds.min.z += c * dz
        bounds.min.y = Math.min(bounds.min.y, -2)
        if (!frustum.intersectsBox(bounds)) {
          a.castShadow = false
          hidden.push(a)
        }
      }
    },
    restore() {
      for (const r of hidden) r.castShadow = true
      hidden.length = 0
    },
  }
}
const isDescendant = (t, e) => {
  for (let n = t.parent; n; n = n.parent) if (n === e) return true
  return false
}
export { shadowCulling, configureShadows }
