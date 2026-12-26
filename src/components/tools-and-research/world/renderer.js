import { simulationRate } from './motion'
import { clearAnimals } from './actors'
import { clearFarms } from './farms'
import { loadWorld, world, groundHeight, mapX, mapY } from './world'
import {
  ColorManagement,
  WebGLRenderer,
  LinearSRGBColorSpace,
  PCFSoftShadowMap,
  DataUtils,
  DataTexture,
  RedFormat,
  HalfFloatType,
  LinearFilter,
  Scene,
  PerspectiveCamera,
  DirectionalLight,
  Vector3,
  HemisphereLight,
  Group,
  MOUSE,
  TOUCH,
  Vector2,
  Clock,
  MathUtils,
} from 'three'
import { palette, uniforms, clearMaterials } from './materials'
import { shadowCulling, configureShadows } from './shadows'
import { buildTerrain, sea, terrainUniforms, terrainLOD } from './terrain'
import { buildOverlays } from './overlays'
import { createClouds } from './clouds'
import { buildFlora, clearFlora } from './flora'
import { buildPlaces } from './places'
import { buildLife, clearCraft } from './life'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createPostProcessing } from './post'
import { createNavigation } from './navigation'
export async function startWorld(
  root,
  signal,
  panel,
  onReady,
  onError,
  assets
) {
  const params = new URLSearchParams(location.search)
  const quality =
    Number(params.get('q')) ||
    (matchMedia('(pointer: coarse)').matches ? 0.6 : 1)
  signal.throwIfAborted()
  const canvas = root.querySelector('canvas')
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
  })
  loadWorld(assets)
  uniforms.uMapSize.value.set(world.W, world.H)
  uniforms.uFog.value.set(1752, 1960)
  performance.mark('b:world')
  renderer.outputColorSpace = LinearSRGBColorSpace
  const fixedDpr = params.get('dpr') ? +params.get('dpr') : 0
  const pixelRatio =
    fixedDpr || Math.min(window.devicePixelRatio || 1, quality < 1 ? 1.5 : 2)
  renderer.setPixelRatio(pixelRatio)
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.setClearColor(palette.bg, 1)
  uniforms.uPx.value = pixelRatio
  if (!renderer.extensions.has('OES_texture_float_linear')) {
    const heights = world.heights
    const halfHeights = new Uint16Array(heights.length)
    for (let index = 0; index < heights.length; index++)
      halfHeights[index] = DataUtils.toHalfFloat(heights[index])
    const heightTexture = new DataTexture(
      halfHeights,
      world.NX,
      world.NY,
      RedFormat,
      HalfFloatType
    )
    heightTexture.magFilter = heightTexture.minFilter = LinearFilter
    heightTexture.needsUpdate = true
    world.heightTex = heightTexture
  }
  const previousColorManagement = ColorManagement.enabled
  ColorManagement.enabled = false
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, innerWidth / innerHeight, 1, 8000)
  const sun = new DirectionalLight(16777215, 3.7)
  sun.castShadow = true
  sun.shadow.mapSize.set(quality < 1 ? 2048 : 4096, quality < 1 ? 2048 : 4096)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.4
  scene.add(sun, sun.target)
  const direction = new Vector3(-0.7, 0.7, 0.2).normalize()
  const culling = shadowCulling(direction)
  configureShadows(renderer, sun, culling)
  let frame, controls, post
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      controls?.dispose()
      post?.dispose()
      ColorManagement.enabled = previousColorManagement
      disposeScene(scene)
      renderer.dispose()
      renderer.forceContextLoss()
    },
    { once: true }
  )
  scene.add(new HemisphereLight(16777215, 13616296, 1.3))
  performance.mark('b:renderer')
  async function yieldTask() {
    if (window.scheduler?.yield) await window.scheduler.yield()
    else await new Promise((resolve) => setTimeout(resolve, 0))
    signal.throwIfAborted()
  }
  await yieldTask()
  scene.add(await buildTerrain(quality, yieldTask))
  performance.mark('b:terrain')
  await yieldTask()
  scene.add(buildOverlays())
  performance.mark('b:overlays')
  const clouds = createClouds()
  const still =
    params.get('still') !== null ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  const empty = { update() {} }
  let flora = empty
  let places = empty
  let life = empty
  let complete = false
  let dynamicGroup = null
  let warmupTarget = null
  const buildLayer = async (build, dynamic = false, pause = null) => {
    const group = new Group()
    let result = build(group)
    if (typeof result?.next === 'function') {
      let step
      while (!(step = result.next()).done) {
        performance.mark('s:' + step.value)
        if (pause) await pause()
      }
      result = step.value
    }
    group.traverse((object) => {
      if (object.geometry && !object.geometry.boundingSphere)
        object.geometry.computeBoundingSphere()
      if (
        object.isInstancedMesh &&
        object.frustumCulled &&
        !object.boundingSphere
      )
        object.computeBoundingSphere()
    })
    if (pause) await pause()
    const hidden = []
    group.traverse((object) => {
      if (!object.visible) {
        hidden.push(object)
        object.visible = true
      }
    })
    await renderer.compileAsync(group, camera, scene)
    signal.throwIfAborted()
    scene.add(group)
    // Warm GPU resources in a single pixel before revealing this layer.
    if (warmupTarget && pause) {
      await pause()
      const culled = []
      const otherGroups = scene.children.filter(
        (object) => object !== group && object.visible && !object.isLight
      )
      group.traverse((object) => {
        if (object.frustumCulled) {
          culled.push(object)
          object.frustumCulled = false
        }
      })
      otherGroups.forEach((object) => (object.visible = false))
      const target = warmupTarget
      const viewport = target.viewport.clone()
      target.viewport.set(0, 0, 1, 1)
      target.scissor.set(0, 0, 1, 1)
      target.scissorTest = true
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      target.viewport.copy(viewport)
      target.scissorTest = false
      otherGroups.forEach((object) => (object.visible = true))
      culled.forEach((object) => (object.frustumCulled = true))
    }
    for (const at of hidden) at.visible = false
    if (dynamic) dynamicGroup = group
    return result
  }
  // Yield between batches without idling a full frame after tiny steps.
  let lastYield = performance.now()
  const nextFrame = async () => {
    signal.throwIfAborted()
    if (performance.now() - lastYield < 7) return
    await yieldTask()
    lastYield = performance.now()
  }
  const loadLayers = async (pause) => {
    await pause()
    flora = await buildLayer(
      (group) => buildFlora(group, quality),
      false,
      pause
    )
    performance.mark('b:flora')
    await pause()
    places = await buildLayer(buildPlaces, false, pause)
    performance.mark('b:places')
    await pause()
    life = await buildLayer(
      (group) => buildLife(group, camera, quality, places),
      true,
      pause
    )
    performance.mark('b:life')
    await pause()
    culling.collect(scene, [dynamicGroup])
    complete = true
  }
  if (still) await loadLayers(yieldTask)
  signal.throwIfAborted()
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.screenSpacePanning = false
  controls.zoomToCursor = true
  controls.minDistance = 5
  controls.maxDistance = 4450
  controls.zoomSpeed = 1.1
  controls.mouseButtons = {
    LEFT: MOUSE.PAN,
    MIDDLE: MOUSE.DOLLY,
    RIGHT: MOUSE.ROTATE,
  }
  controls.touches = { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE }
  camera.position.set(0, 1250, 900)
  controls.target.set(0, 0, 40)
  post = createPostProcessing(renderer)
  warmupTarget = post.rt
  const navigation = createNavigation({
    camera,
    controls,
    renderer,
    root,
    signal,
    panel,
  })
  function resize() {
    const width = innerWidth
    const height = innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov = width / height < 0.8 ? 48 : 32
    camera.updateProjectionMatrix()
    const size = renderer.getDrawingBufferSize(new Vector2())
    post.setSize(size.x, size.y, renderer.getPixelRatio())
  }
  addEventListener('resize', resize, { signal })
  resize()
  const clock = new Clock()
  let elapsed = 0
  const focus = new Vector3()
  const forward = new Vector3()
  // In the overview the sun covers the whole continent. Only small moving
  // objects change the shadow texture while the camera is stationary.
  const shadowEye = new Vector3()
  const shadowTarget = new Vector3()
  let lastShadow = -1
  let firstFrame = true
  function renderFrame(delta) {
    const tick = delta * simulationRate
    elapsed += tick
    uniforms.uTime.value = elapsed
    sea.y = 0.18 * Math.sin(elapsed * 0.21) + 0.06 * Math.sin(elapsed * 0.53)
    terrainUniforms.uSeaY.value = sea.y
    navigation.update(delta)
    controls.update(delta)
    const target = controls.target
    target.x = MathUtils.clamp(target.x, -world.W / 2, world.W / 2)
    target.z = MathUtils.clamp(target.z, -world.H / 2, world.H / 2)
    const elevation = Math.max(groundHeight(mapX(target.x), mapY(target.z)), 0)
    target.y += (elevation - target.y) * Math.min(1, delta * 4)
    const distance = camera.position.distanceTo(target)
    const proximity = 1 - MathUtils.smoothstep(distance, 60, 1100)
    controls.maxPolarAngle = MathUtils.lerp(0.98, 1.45, proximity)
    const floorHeight = groundHeight(
      mapX(camera.position.x),
      mapY(camera.position.z)
    )
    if (camera.position.y < floorHeight + 2.5)
      camera.position.y = floorHeight + 2.5
    camera.near = Math.max(0.15, distance * 0.02)
    camera.far = distance * 6 + 4000
    camera.updateProjectionMatrix()
    uniforms.uCamDist.value = distance
    {
      const dx = camera.position.x - target.x
      const dz = camera.position.z - target.z
      uniforms.uWaveAxis.value = Math.abs(dx) > Math.abs(dz) ? 1 : 0
    }
    uniforms.uCamPos.value.copy(camera.position)
    const extent = MathUtils.clamp(distance * 1.9, 110, 2500)
    const shadowCamera = sun.shadow.camera
    shadowCamera.left = -extent
    shadowCamera.right = extent
    shadowCamera.top = extent
    shadowCamera.bottom = -extent
    shadowCamera.near = 1
    shadowCamera.far = extent * 2 + 900
    shadowCamera.updateProjectionMatrix()
    const heading = forward.subVectors(target, camera.position).setY(0)
    const length = heading.length() || 1
    const center = focus.set(
      target.x + (heading.x / length) * distance * 0.55,
      0,
      target.z + (heading.z / length) * distance * 0.55
    )
    center.x = MathUtils.clamp(center.x, -world.W / 2, world.W / 2)
    center.z = MathUtils.clamp(center.z, -world.H / 2, world.H / 2)
    if (distance > 1200) center.set(0, 0, 0)
    sun.target.position.copy(center)
    sun.position.copy(center).addScaledVector(direction, extent + 400)
    sun.shadow.normalBias = 0.25 + extent * 0.0006
    terrainLOD.update(camera, innerHeight)
    flora.update(tick, elapsed, camera, distance)
    life.update(tick, elapsed, camera, distance)
    places.update(tick, elapsed, camera, distance)
    clouds.update(tick, elapsed, camera)
    renderer.shadowMap.autoUpdate =
      !complete ||
      distance < 1500 ||
      elapsed - lastShadow >= 1 / 12 ||
      shadowEye.distanceToSquared(camera.position) > 0.01 ||
      shadowTarget.distanceToSquared(target) > 0.01
    if (renderer.shadowMap.autoUpdate) {
      lastShadow = elapsed
      shadowEye.copy(camera.position)
      shadowTarget.copy(target)
    }
    post.render(scene, camera)
    if (firstFrame) {
      firstFrame = false
      performance.mark('b:frame1')
    }
  }
  const maxDpr = pixelRatio
  let dpr = pixelRatio
  let sampleTime = 0
  let frameCount = 0
  let fastSamples = 0
  let sampled = false
  let previous = null
  // Estimate fixed vs pixel-dependent cost before trading resolution for fps.
  function adaptResolution(delta) {
    if (!complete || uniforms.uMist.value.x > 0.01) return
    sampleTime += delta
    frameCount++
    if (sampleTime < (sampled ? 1.5 : 1)) return
    const fps = frameCount / sampleTime
    const ms = (sampleTime * 1000) / frameCount
    sampleTime = 0
    frameCount = 0
    sampled = true
    let nextDpr = dpr
    if (fps < 52 && dpr > 1) {
      const pixels = dpr * dpr
      let fixedMs = 0
      let pixelMs = ms / pixels
      if (previous && previous.d !== dpr) {
        pixelMs = Math.max(
          0,
          (previous.ms - ms) / (previous.d * previous.d - pixels)
        )
        fixedMs = Math.max(0, ms - pixelMs * pixels)
      }
      const budget = 1000 / 58
      const candidate =
        pixelMs > 0
          ? Math.max(
              1,
              Math.floor(
                Math.min(
                  dpr,
                  Math.sqrt(Math.max(0, budget - fixedMs) / pixelMs)
                ) * 4
              ) / 4
            )
          : dpr
      if (fixedMs + pixelMs * candidate * candidate < ms * 0.9)
        nextDpr = candidate
      fastSamples = 0
    } else if (fps > 72 && dpr < maxDpr && ++fastSamples > 3) {
      nextDpr = Math.min(maxDpr, dpr + 0.25)
      fastSamples = 0
    }
    previous = { d: dpr, ms }
    if (nextDpr === dpr) return
    dpr = nextDpr
    renderer.setPixelRatio(dpr)
    uniforms.uPx.value = dpr
    resize()
  }
  function tick() {
    if (signal.aborted) return
    const delta = clock.getDelta()
    if (!document.hidden) {
      if (delta < 0.5 && !fixedDpr) adaptResolution(delta)
      renderFrame(Math.min(delta, 0.05))
    }
    frame = requestAnimationFrame(tick)
  }
  if (!complete) culling.collect(scene)
  performance.mark('b:ui')
  await renderer.compileAsync(scene, camera)
  performance.mark('b:compiled')
  signal.throwIfAborted()
  navigation.start()
  frame = requestAnimationFrame(tick)
  onReady(navigation)
  // Let the browser present the terrain before generating the first forest.
  if (!still) {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!signal.aborted) loadLayers(nextFrame).catch(onError)
      })
    )
  }
}

// The map is a single full-screen scene. Release its shared terrain and
// material caches as well as objects attached to the Three.js scene graph.
function disposeScene(scene) {
  const resources = new Set([
    world.layerTex,
    world.heightTex,
    world.outer?.tex,
    uniforms.uSel.value,
    uniforms.uHover.value,
  ])
  scene.traverse((object) => {
    if (object.isInstancedMesh) resources.add(object)
    resources.add(object.geometry)
    resources.add(object.customDepthMaterial)
    if (object.shadow) resources.add(object.shadow)
    for (const material of [object.material].flat()) {
      if (!material) continue
      resources.add(material)
      if (material.map) resources.add(material.map)
      for (const uniform of Object.values(material.uniforms ?? {})) {
        if (uniform.value?.isTexture) resources.add(uniform.value)
      }
    }
  })
  for (const tile of terrainLOD.tiles)
    for (const lod of tile.lods) resources.add(lod.geo)
  for (const resource of resources) resource?.dispose()
  scene.clear()
  terrainLOD.tiles = []
  terrainUniforms.uHeight.value = terrainUniforms.uLayers.value = null
  uniforms.uSel.value = uniforms.uHover.value = null
  uniforms.uHoverAmt.value = 0
  sea.mat = null
  sea.y = 0
  clearCraft()
  clearAnimals()
  clearFarms()
  clearFlora()
  clearMaterials()
  for (const key of Object.keys(world)) delete world[key]
}
