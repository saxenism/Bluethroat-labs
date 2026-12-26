import {
  Vector3,
  CanvasTexture,
  LinearFilter,
  MathUtils,
  Raycaster,
  Vector2,
  Spherical,
} from 'three'
import {
  world,
  worldX,
  groundHeight,
  worldZ,
  raycastGround,
  findRegion,
} from './world'
import { uniforms } from './materials'
const views = {
  'tee-handbook': [330, -12, 50, [0, 20]],
  grimoire: [300, -16, 52, [0, 10]],
  bluetriage: [306, 18, 57, [0, 10]],
  blueskills: [230, 18, 54, [0, 6]],
  bluemask: [260, -25, 52, [-30, 0]],
  bluepaper: [230, 20, 55, [0, 0]],
  blueexif: [240, -55, 56, [10, 0]],
  bluegate: [300, 62, 60, [30, 0]],
}
const landmarks = new Set(['bluethroat'])
const wideCourts = new Set(['grimoire', 'bluetriage'])
const overviewPose = {
  target: new Vector3(55, 0, 30),
  dist: 2200,
  az: -4,
  polar: 50,
}
const easeInOut = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
function createNavigation({ camera, controls, renderer, root, signal, panel }) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const find = (selector) => root.querySelector(selector)
  const listen = (target, type, handler, options) =>
    target.addEventListener(type, handler, { ...options, signal })
  const navHeight = () => (innerWidth >= 1024 ? 74 : 50)
  const list = find('[aria-label="Tools"] ol')
  const compass = find('[aria-label="Back to the whole map"]')
  const hint = find('[data-hint]')
  let gap = null
  function measurePanels() {
    if (!selected) {
      gap = null
      return
    }
    const left = find('[aria-label="Tool"]')
    const right = find('[aria-label="About the tool"]')
    if (!right) return
    gap =
      innerWidth < 700
        ? {
            cx: innerWidth / 2,
            cy: (navHeight() + innerHeight - right.offsetHeight) / 2,
          }
        : {
            width:
              right.offsetLeft -
              (innerWidth >= 1200 ? left.offsetLeft + left.offsetWidth : 0),
            cx:
              ((innerWidth >= 1200 ? left.offsetLeft + left.offsetWidth : 0) +
                right.offsetLeft) /
              2,
            cy:
              (navHeight() +
                24 +
                innerHeight -
                list.parentElement.offsetHeight) /
              2,
          }
  }
  listen(window, 'resize', measurePanels)
  const regions = world.regions.filter((region) => !landmarks.has(region.id))
  const byId = Object.fromEntries(regions.map((region) => [region.id, region]))
  const makeMask = () => {
    const maskCanvas = document.createElement('canvas')
    maskCanvas.width = Math.ceil((world.NX - 1) / 2)
    maskCanvas.height = Math.ceil((world.NY - 1) / 2)
    const texture = new CanvasTexture(maskCanvas)
    texture.minFilter = LinearFilter
    texture.magFilter = LinearFilter
    texture.flipY = false
    return {
      c: maskCanvas,
      t: texture,
      ctx: maskCanvas.getContext('2d'),
      id: null,
    }
  }
  const selectionMask = makeMask()
  const hoverMask = makeMask()
  uniforms.uSel.value = selectionMask.t
  uniforms.uHover.value = hoverMask.t
  const drawMask = (mask, region) => {
    if (mask.id === (region?.id ?? null)) return
    mask.id = region?.id ?? null
    mask.ctx.clearRect(0, 0, mask.c.width, mask.c.height)
    if (region) {
      const fillPolygons = (color, blur) => {
        mask.ctx.fillStyle = color
        mask.ctx.filter = `blur(${blur}px)`
        for (const polygon of region.polygons) {
          mask.ctx.beginPath()
          polygon.forEach(([x, y], index) =>
            index
              ? mask.ctx.lineTo(
                  (x * mask.c.width) / world.W,
                  (y * mask.c.height) / world.H
                )
              : mask.ctx.moveTo(
                  (x * mask.c.width) / world.W,
                  (y * mask.c.height) / world.H
                )
          )
          mask.ctx.closePath()
          mask.ctx.fill()
        }
      }
      mask.ctx.globalCompositeOperation = 'source-over'
      fillPolygons('rgb(255,0,0)', 1.2)
      mask.ctx.globalCompositeOperation = 'lighter'
      fillPolygons('rgb(0,255,0)', 9)
      mask.ctx.globalCompositeOperation = 'source-over'
      mask.ctx.filter = 'none'
    }
    mask.t.needsUpdate = true
  }
  // React owns the label contents. Only projected positions and visibility
  // are written in the frame loop.
  const markers = world.regions.map((region) => {
    const [x, y] = region.anchor
    const lift =
      region.id === 'tee-handbook' ? 24 : region.id === 'bluegate' ? 52 : 30
    return {
      region,
      element: find('[data-marker="' + region.id + '"]'),
      still: landmarks.has(region.id),
      anchor: new Vector3(worldX(x), groundHeight(x, y) + lift, worldZ(y)),
    }
  })
  const onboarding =
    !(() => {
      try {
        return localStorage.getItem('bt-map-onboarded') === '1'
      } catch {
        return false
      }
    })() || new URLSearchParams(location.search).has('onboard')
      ? { el: null, marker: null }
      : null
  if (onboarding) hint.classList.add('opacity-0')
  function showOnboarding() {
    const centerX = innerWidth / 2
    const centerY = innerHeight / 2
    onboarding.marker = markers
      .filter((a) => !a.still && a.opacity > 0.9)
      .sort(
        (a, b) =>
          Math.hypot(a.x - centerX, a.y - centerY) -
          Math.hypot(b.x - centerX, b.y - centerY)
      )[0]
    if (!onboarding.marker) return
    const card = find('[data-onboarding]')
    card.hidden = false
    onboarding.el = card
    const emblem = onboarding.marker.element.querySelector('.float')
    onboarding.fy = emblem.offsetTop + emblem.offsetHeight * 0.42
    onboarding.fw = emblem.offsetWidth
    onboarding.width = card.offsetWidth
    onboarding.height = card.offsetHeight
    onboarding.marker.element.classList.add('cue')
    positionOnboarding()
    requestAnimationFrame(() => card.classList.add('on'))
  }
  function positionOnboarding() {
    const { marker, el: card } = onboarding
    const width = innerWidth
    const height = innerHeight
    const top = marker.y - marker.height
    const centerY = top + onboarding.fy
    let x
    let y
    let side = 'r'
    if (marker.x + onboarding.fw / 2 + 16 + onboarding.width < width - 12)
      x = marker.x + onboarding.fw / 2 + 16
    else if (marker.x - onboarding.fw / 2 - 16 - onboarding.width > 12) {
      x = marker.x - onboarding.fw / 2 - 16 - onboarding.width
      side = 'l'
    } else {
      x = marker.x - onboarding.width / 2
      side = 'b'
    }
    y = side === 'b' ? marker.y + 10 : centerY - onboarding.height / 2
    x = MathUtils.clamp(x, 12, width - onboarding.width - 12)
    y = MathUtils.clamp(
      y,
      navHeight() + 12,
      height - 64 - onboarding.height - 12
    )
    if (card.dataset.side !== side) card.dataset.side = side
    card.style.setProperty(
      '--py',
      `${MathUtils.clamp(centerY - y, 14, onboarding.height - 14)}px`
    )
    card.style.setProperty(
      '--px',
      `${MathUtils.clamp(marker.x - x, 14, onboarding.width - 14)}px`
    )
    card.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  }
  function dismiss() {
    if (!onboarding || onboarding.done) return
    onboarding.done = true
    try {
      localStorage.setItem('bt-map-onboarded', '1')
    } catch {}
    onboarding.marker?.element.classList.remove('cue')
    const card = onboarding.el
    if (card) {
      card.classList.remove('on')
      setTimeout(() => (card.hidden = true), 400)
    }
  }
  let hovered = null
  let selected = null
  let flight = null
  let interactive = false
  let pendingHover = null
  const raycaster = new Raycaster()
  const pointer = new Vector2()
  let press = null
  const canvas = renderer.domElement
  function hover(region, anchor) {
    if (!interactive) {
      pendingHover = region ? [region, anchor] : null
      region = null
    } else pendingHover = null
    panel.showTip(region && region !== selected ? region : null, anchor)
    if (hovered === region) return
    hovered = region
    drawMask(hoverMask, region)
    canvas.style.cursor = region ? 'pointer' : ''
    markers.forEach((marker) =>
      marker.element.classList.toggle('hov', marker.region === region)
    )
    list
      .querySelectorAll('button')
      .forEach((button) =>
        button.classList.toggle(
          'hov',
          region && button.dataset.id === region.id
        )
      )
  }
  function pick(event) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    )
    raycaster.setFromCamera(pointer, camera)
    const point = raycastGround(raycaster.ray)
    const region = point ? findRegion(point.x, point.y) : null
    return region && byId[region.id] ? region : null
  }
  listen(canvas, 'pointerdown', (event) => {
    press = { x: event.clientX, y: event.clientY, t: performance.now() }
    flight = null
    controls.enabled = true
    hideHint()
    dismiss()
    hover(null)
  })
  listen(canvas, 'pointerleave', () => hover(null))
  listen(window, 'blur', () => hover(null))
  listen(canvas, 'pointermove', (event) => {
    if (event.buttons !== 0 || event.pointerType !== 'mouse') return
    hover(pick(event), { mode: 'point', x: event.clientX, y: event.clientY })
  })
  listen(window, 'pointermove', (event) => {
    if (
      interactive &&
      pendingHover &&
      event.pointerType === 'mouse' &&
      event.buttons === 0
    )
      hover(...pendingHover)
  })
  listen(canvas, 'pointerup', (event) => {
    if (!press) return
    if (
      Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6 &&
      performance.now() - press.t < 600 &&
      event.button === 0
    ) {
      const region = pick(event)
      if (region) select(region.id)
      else deselect()
    }
    press = null
  })
  listen(
    canvas,
    'wheel',
    () => {
      hideHint()
      dismiss()
    },
    { passive: true }
  )
  listen(window, 'keydown', (event) => {
    if (
      event.defaultPrevented ||
      find('#site-mobile-menu')?.getAttribute('aria-hidden') === 'false'
    )
      return
    if (event.key === 'Escape') {
      dismiss()
      deselect()
      resetView()
    }
    const index = selected ? regions.indexOf(selected) : -1
    if (event.key === 'ArrowRight')
      select(regions[(index + 1) % regions.length].id)
    if (event.key === 'ArrowLeft')
      select(regions[(index - 1 + regions.length) % regions.length].id)
  })
  function hideHint() {
    hint.classList.add('opacity-0')
  }
  function select(id) {
    const region = byId[id]
    if (!Object.hasOwn(byId, id)) return
    clearTimeout(autoOpen)
    dismiss()
    selected = region
    drawMask(selectionMask, region)
    markers.forEach((marker) =>
      marker.element.classList.toggle('on', marker.region === region)
    )
    list
      .querySelectorAll('button')
      .forEach((button) =>
        button.setAttribute('aria-current', button.dataset.id === id)
      )
    if (list.scrollWidth > list.clientWidth + 1) {
      const buttonRect = list
        .querySelector(`[data-id="${id}"]`)
        .getBoundingClientRect()
      const listRect = list.getBoundingClientRect()
      list.scrollBy({
        left:
          buttonRect.left +
          buttonRect.width / 2 -
          (listRect.left + listRect.width / 2),
        behavior: 'smooth',
      })
    }
    const url = new URL(location.href)
    url.searchParams.set('project', id)
    history.replaceState(null, '', url)
    panel.select(region.id)
    measurePanels()
    const [distance, azimuth, polar, [dx, dy]] = views[id]
    const [x, y] = region.anchor
    // Use the resting panel bounds, even while panels are sliding into view.
    // Leave room under the phone navbar for the tall domes and pediment.
    const court = wideCourts.has(id)
    const phone = innerWidth < 700
    const fit = !court
      ? 1
      : phone
        ? 1.12
        : MathUtils.clamp(
            (innerHeight * 0.59) / (gap?.width ?? innerWidth),
            1,
            1.82
          )
    const focusY = y + dy - (court && phone ? 14 : 0)
    flyTo(
      new Vector3(
        worldX(x + dx),
        Math.max(groundHeight(x + dx, focusY), 0),
        worldZ(focusY)
      ),
      distance *
        fit *
        (innerWidth < 700 ? 1.5 : innerWidth < 1200 ? 1.25 : 1.35),
      azimuth,
      polar
    )
    document.dispatchEvent(
      new CustomEvent('region:select', {
        detail: {
          id: region.id,
          name: region.name,
          url: region.url,
          description: region.real,
          comingSoon: !!region.soon,
        },
      })
    )
  }
  function deselect() {
    panel.select(null)
    gap = null
    if (!selected) return
    selected = null
    drawMask(selectionMask, null)
    markers.forEach((marker) => marker.element.classList.remove('on'))
    list
      .querySelectorAll('button')
      .forEach((button) => button.setAttribute('aria-current', false))
    const url = new URL(location.href)
    url.searchParams.delete('project')
    url.searchParams.delete('region')
    history.replaceState(null, '', url)
    document.dispatchEvent(new CustomEvent('region:select', { detail: null }))
  }
  const overview = () => {
    const aspect = innerWidth / innerHeight
    if (aspect >= 0.8)
      return {
        ...overviewPose,
        dist: Math.max(overviewPose.dist, 3320 / aspect),
      }
    const halfWidth = Math.tan(MathUtils.degToRad(camera.fov / 2)) * aspect
    return {
      target: new Vector3(90, 0, 0),
      dist: MathUtils.clamp(755 / halfWidth, 2900, 4450),
      az: -90,
      polar: 30,
    }
  }
  function resetView(duration) {
    const pose = overview()
    flyTo(pose.target.clone(), pose.dist, pose.az, pose.polar, duration)
  }
  function zoom(factor) {
    const relative = camera.position.clone().sub(controls.target)
    const pose = new Spherical().setFromVector3(relative)
    flyTo(
      controls.target.clone(),
      MathUtils.clamp(
        pose.radius * factor,
        controls.minDistance,
        controls.maxDistance
      ),
      MathUtils.radToDeg(pose.theta),
      MathUtils.radToDeg(pose.phi),
      0.9
    )
  }
  function flyTo(target, distance, azimuth, polar, duration) {
    hover(null)
    const relative = camera.position.clone().sub(controls.target)
    const pose = new Spherical().setFromVector3(relative)
    const from = controls.target.clone()
    let theta = MathUtils.degToRad(azimuth)
    while (theta - pose.theta > Math.PI) theta -= Math.PI * 2
    while (theta - pose.theta < -Math.PI) theta += Math.PI * 2
    const travel = from.distanceTo(target)
    const hop = Math.min(1.2, (travel / Math.max(pose.radius, distance)) * 0.9)
    flight = {
      t: 0,
      dur: reducedMotion.matches
        ? 0.001
        : (duration ??
          MathUtils.clamp(
            1.2 +
              travel / 900 +
              Math.abs(Math.log(distance / pose.radius)) * 0.35,
            1.2,
            3.2
          )),
      t0: from,
      t1: target,
      r0: pose.radius,
      r1: distance,
      th0: pose.theta,
      th1: theta,
      p0: pose.phi,
      p1: MathUtils.degToRad(polar),
      hop,
    }
    controls.enabled = false
  }
  const projection = new Vector3()
  listen(window, 'resize', () =>
    markers.forEach((marker) => (marker.width = marker.height = 0))
  )
  let autoOpen
  signal.addEventListener('abort', () => clearTimeout(autoOpen), { once: true })
  const offset = { x: 0, y: 0 }
  return {
    select,
    zoom,
    dismiss,
    hover(id, el, mode) {
      hover(byId[id] ?? null, el ? { mode, el } : null)
    },
    deselect,
    overview: resetView,
    start() {
      camera.position.set(0, 4100, 260)
      controls.target.set(0, 0, 0)
      controls.update()
      const params = new URLSearchParams(location.search)
      const id = params.get('project') || params.get('region')
      if (params.get('still') !== null || reducedMotion.matches) {
        resetView(0.001)
        if (id && byId[id]) autoOpen = setTimeout(() => select(id), 50)
        return
      }
      resetView(4.2)
      if (id && byId[id]) autoOpen = setTimeout(() => select(id), 3400)
    },
    update(delta) {
      const center = gap
      const targetX = center ? center.cx - innerWidth / 2 : 0
      const targetY = center ? center.cy - innerHeight / 2 : 0
      const smoothing = reducedMotion.matches ? 1 : Math.min(1, delta * 3.2)
      offset.x += (targetX - offset.x) * smoothing
      offset.y += (targetY - offset.y) * smoothing
      if (Math.abs(offset.x) + Math.abs(offset.y) > 0.3)
        camera.setViewOffset(
          innerWidth,
          innerHeight,
          -offset.x,
          -offset.y,
          innerWidth,
          innerHeight
        )
      else if (camera.view?.enabled) camera.clearViewOffset()
      if (flight) {
        flight.t += delta / flight.dur
        const progress = easeInOut(Math.min(1, flight.t))
        controls.target.lerpVectors(flight.t0, flight.t1, progress)
        const radius =
          Math.exp(
            MathUtils.lerp(Math.log(flight.r0), Math.log(flight.r1), progress)
          ) *
          (1 + flight.hop * Math.sin(Math.PI * progress))
        const pose = new Spherical(
          radius,
          MathUtils.lerp(flight.p0, flight.p1, progress),
          MathUtils.lerp(flight.th0, flight.th1, progress)
        )
        camera.position.setFromSpherical(pose).add(controls.target)
        camera.lookAt(controls.target)
        if (flight.t >= 1) {
          flight = null
          controls.enabled = true
        }
      }
      layoutMarkers()
      const direction = projection.subVectors(camera.position, controls.target)
      const angle = Math.atan2(direction.x, direction.z)
      compass.firstElementChild.style.transform = `rotate(${(-angle * 180) / Math.PI}deg)`
      updateHighlights(delta)
    },
  }
  function layoutMarkers() {
    const width = innerWidth
    const height = innerHeight
    for (const marker of markers) {
      projection.copy(marker.anchor).project(camera)
      const distance = camera.position.distanceTo(marker.anchor)
      const visible =
        projection.z < 1 &&
        Math.abs(projection.x) < 1.2 &&
        Math.abs(projection.y) < 1.2
      const fade =
        (marker.region === selected && wideCourts.has(selected.id)
          ? MathUtils.smoothstep(distance, 800, 1100)
          : 1) *
        MathUtils.smoothstep(distance, 70, 190) *
        (1 - MathUtils.smoothstep(distance, 5100, 5900))
      marker.opacity =
        (visible ? fade : 0) *
        (1 - MathUtils.smoothstep(uniforms.uMist.value.x, 0.3, 0.75))
      marker.width ||= marker.element.offsetWidth || 120
      marker.height ||= marker.element.offsetHeight || 40
      marker.x = ((projection.x + 1) / 2) * width
      marker.y =
        ((1 - projection.y) / 2) * height + (width < 700 && !selected ? 23 : 0)
    }
    const minX = (marker) => marker.width / 2 + 6
    const maxX = (marker) =>
      width - marker.width / 2 - (width < 700 && marker.y < 300 ? 60 : 6)
    for (const marker of markers)
      marker.x = MathUtils.clamp(marker.x, minX(marker), maxX(marker))
    // A second pass keeps crowded phone labels clear of the capital.
    for (let pass = 0; pass < (width < 700 ? 3 : 1); pass++) {
      // Resolve pairs along the smaller overlap, respecting screen edges.
      for (let first = 0; first < markers.length; first++)
        for (let second = first + 1; second < markers.length; second++) {
          const a = markers[first]
          const b = markers[second]
          if (a.opacity < 0.05 || b.opacity < 0.05) continue
          const overlapX = (a.width + b.width) / 2 - 14 - Math.abs(a.x - b.x)
          const ay = a.y - a.height / 2 - 3
          const by = b.y - b.height / 2 - 3
          const overlapY =
            (a.height + b.height) / 2 -
            (width < 700 ? 2 : 14) -
            Math.abs(ay - by)
          if (overlapX <= 0 || overlapY <= 0) continue
          if (overlapX < overlapY) {
            const [left, right] = a.x < b.x ? [a, b] : [b, a]
            const moveRight = Math.min(
              overlapX - Math.min(overlapX / 2, left.x - minX(left)),
              Math.max(0, maxX(right) - right.x)
            )
            const moveLeft = Math.min(
              overlapX - moveRight,
              Math.max(0, left.x - minX(left))
            )
            left.x -= moveLeft
            right.x += moveRight
          } else {
            const sign = ay < by ? -0.5 : 0.5
            a.y += sign * overlapY
            b.y -= sign * overlapY
          }
        }
    }
    if (!interactive && !flight && uniforms.uMist.value.x < 0.12)
      interactive = true
    if (onboarding && !onboarding.done) {
      if (!onboarding.el && !selected && uniforms.uMist.value.x < 0.3)
        showOnboarding()
      else if (onboarding.el) positionOnboarding()
    }
    for (const marker of markers) {
      marker.element.style.opacity = marker.opacity.toFixed(3)
      marker.element.style.pointerEvents =
        marker.opacity > 0.3 && !marker.still ? 'auto' : 'none'
      marker.element.style.transform = `translate(${marker.x}px, ${marker.y}px) translate(-50%, -100%)`
    }
  }
  function updateHighlights(delta) {
    uniforms.uSelAmt.value = 0
    uniforms.uHoverAmt.value +=
      ((hovered && hovered !== selected ? 1 : 0) - uniforms.uHoverAmt.value) *
      Math.min(1, delta * 6)
  }
}
export { createNavigation }
