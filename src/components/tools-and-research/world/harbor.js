import { journey, path, speed } from './motion'
import { Group, MathUtils, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import {
  addHouse,
  addPavilion,
  box,
  buildModel,
  colors as c,
  cone,
  cylinder,
  hipRoof,
} from './architecture'
import { cart, animalModel } from './actors'
import { transform } from './models'
import { inkMaterial } from './materials'
import { glowSprite } from './metaphors'
import { sea } from './terrain'
import { groundHeight, roadHeight, world, worldX, worldZ } from './world'

const quayHeight = 2.75
const lantern = new Vector3(239, 23.5, 639)
const interval = 160
const harborTime = (elapsed) => elapsed + 32
const progress = (time, start, end) => MathUtils.smoothstep(time, start, end)
const position = (x, y, z) => new Vector3(worldX(x), y, worldZ(z))

function crate(parts, x, y, z) {
  parts.push([box(1.7, 1.36, 1.45), c.wood, transform(x, y + 0.68, z)])
  for (const i of [-0.55, 0.55])
    parts.push([
      box(0.14, 1.43, 1.53),
      c.woodDark,
      transform(x + i, y + 0.7, z),
    ])
}

function buildQuay(root, people, flags) {
  const parts = []
  const beam = (x, y, z, w, h, d, color) =>
    parts.push([box(w, h, d), color, transform(x, y, z)])
  const post = (x, y, z, r, h, color) =>
    parts.push([cylinder(r, r, h, 8), color, transform(x, y, z)])
  // addHouse builds around a local floor at y=0.
  function houseAt(x, z, ...dimensions) {
    const start = parts.length
    addHouse(parts, x, z, 0, ...dimensions)
    const base = transform(0, groundHeight(x, z), 0)
    for (let i = start; i < parts.length; i++) parts[i][2].premultiply(base)
  }
  // Stepped lanes behind the quayside lead to the sail lofts.
  for (const [i, x] of [
    250, 263, 277, 298, 311, 326, 352, 366, 378,
  ].entries()) {
    const z = 531 + Math.sin(x * 0.2) * 2.5
    const y = groundHeight(x, z)
    const tall = i === 1 || i === 5 || i === 7
    const h = tall ? 10 : 6
    houseAt(
      x,
      z,
      tall ? 9 : 11,
      9,
      h,
      tall ? 4 : 3,
      c.stone,
      i % 3 ? c.roof : c.roofDark,
      true
    )
    for (const dx of [-2.5, 2.5]) {
      beam(x + dx, y + h - 2, z + 4.56, 1.6, 2, 0.23, c.ink)
      beam(x + dx, y + h - 3, z + 4.75, 2, 0.18, 0.6, c.stone)
    }
    if (!tall) beam(x + 3, y + 8, z - 2, 1.2, 6, 1.5, c.granite)
  }
  // Dress the retaining wall in two courses of staggered blocks.
  for (let i = 0; i < 34; i++) {
    beam(244 + i * 4, 1, 589.7, 3.96, 3.1, 2.2, c.granite2)
    beam(242 + i * 4, 2.45, 589.7, 3.96, 0.6, 2.5, c.stone)
    if (i % 3 === 0) post(244 + i * 4, 3, 589, 0.34, 1.3, c.iron)
  }
  for (const [index, x] of world.port.berths.entries()) {
    const length = world.port.pierLengths[index]
    // Timber jetty and loading platform, with exposed piles below the deck.
    for (const side of [-1, 1]) {
      beam(x + side * 3.8, 2, 590 + length / 2, 0.65, 0.8, length, c.woodDark)
      for (let i = 0; i <= length / 5.5; i++) {
        post(x + side * 4.1, 1, 589.5 + i * 5.5, 0.43, 5, c.woodDark)
        post(x + side * 4.1, 3.26, 589.5 + i * 5.5, 0.49, 0.32, c.granite)
      }
    }
    for (let i = 0; i < Math.round(length / 1.1); i++)
      beam(x, 2.51, 590 + i * 1.1, 8.8, 0.48, 1.06, i % 4 ? c.wood : c.thatch)
    for (let i = 0; i < 3; i++) {
      crate(parts, x + 2.6, quayHeight, 627 + i * 1.8)
      post(x + 2.7, quayHeight + 0.8, 600 + i * 1.8, 0.74, 1.6, c.woodDark)
    }
    crate(parts, x + 2.6, quayHeight + 1.36, 628)
    // The customs hall sits between two counting houses.
    const y = groundHeight(x, 563)
    if (index === 1) {
      addPavilion(parts, transform(x, y, 563), {
        w: 28,
        d: 13,
        h: 8,
        cols: 7,
        rows: 3,
      })
      parts.push([hipRoof(31, 16, 5), c.roofDark, transform(x, y + 10, 563)])
      beam(x, y + 14, 563, 11, 9, 8, c.stone)
      parts.push([hipRoof(14, 11, 4), c.tile, transform(x, y + 18.5, 563)])
      for (const dx of [-3, 0, 3])
        beam(x + dx, y + 16, 567, 1.3, 2.4, 0.3, c.ink)
      post(x, y + 22, 563, 0.18, 6, c.woodDark)
      flags.add(position(x, y + 25, 563), 0.55, 3, c.red)
    } else {
      for (const dx of [-7, 7]) {
        const px = x + dx
        const roofHeight = index === 0 ? 8 : 11
        houseAt(
          px,
          563,
          12.5,
          15,
          roofHeight,
          5,
          c.stone,
          index === 0 ? c.roofDark : c.tile
        )
        if (index === 2)
          for (const side of [-1, 1]) {
            beam(px + side * 2.8, y + 9, 570.6, 2.5, 2, 0.2, c.woodDark)
            beam(px + side * 2.8, y + 8, 571, 3, 0.2, 1.6, c.stone)
          }
        beam(px, y + 3, 570.5, 6, 6, 0.35, c.woodDark)
        for (let i = -2; i <= 2; i++)
          beam(px + i * 1.06, y + 2.9, 570.8, 0.94, 5.6, 0.2, c.wood)
        beam(px, y + 5.9, 572.7, 12, 0.35, 4, c.tile)
        for (const side of [-1, 1])
          beam(px + side * 5, y + 2.9, 574, 0.33, 6, 0.33, c.woodDark)
      }
    }
    for (let i = 0; i < 8; i++) {
      const px = x - 12 + (i % 4) * 2,
        pz = 584 + Math.floor(i / 4) * 1.7
      crate(parts, px, groundHeight(px, pz), pz)
      if (i % 3 === 0) crate(parts, px, groundHeight(px, pz) + 1.36, pz)
    }
    for (const dx of [-18, 18]) {
      const px = x + dx,
        py = groundHeight(px, 571)
      parts.push([
        hipRoof(7, 7, 2),
        dx > 0 ? c.canvas : index === 1 ? c.red : c.tile,
        transform(px, py + 4, 571),
      ])
      for (const a of [-2.6, 2.6])
        for (const b of [-2.6, 2.6])
          beam(px + a, py + 2, 571 + b, 0.24, 4, 0.24, c.woodDark)
      beam(px, py + 1, 573, 6, 1.3, 1.6, c.wood)
      for (const z of [572, 575])
        people.add({
          p: position(px, py, z),
          rot: z === 572 ? 0 : Math.PI,
          tunic: z === 572 ? c.red : c.wood,
        })
    }
  }
  // Rolled canvas and a second loading yard flank the eastern slip.
  for (const x of [279, 328, 370]) {
    for (let i = 0; i < 6; i++) {
      parts.push([
        cylinder(0.54, 0.54, 3.7, 10),
        i % 2 ? c.canvas : c.thatch,
        transform(
          x + (i % 3) * 1.15,
          3.2 + Math.floor(i / 3),
          585,
          Math.PI / 2
        ),
      ])
    }
    for (const dx of [-1, 4.5]) {
      post(x + dx, 5, 585, 0.15, 5, c.woodDark)
      flags.add(position(x + dx, 7.5, 585), 0.4, 2, dx < 0 ? c.red : c.canvas)
    }
  }
  // A light at the end of the western mole marks the harbour entrance.
  for (let i = 0; i < 15; i++) {
    beam(239, 1, 580 + i * 4, 9, 3.6, 3.95, c.granite2)
    for (const dx of [-4, 4])
      beam(239 + dx, 3, 580 + i * 4, 0.9, 1, 3.96, c.stone)
  }
  parts.push([cylinder(7, 8, 4, 12), c.granite2, transform(239, 1, 639)])
  parts.push([cylinder(3.3, 5.5, 18, 12), c.stone, transform(239, 12, 639)])
  post(239, 20.8, 639, 5, 1.1, c.granite)
  post(lantern.x, lantern.y, lantern.z, 2.3, 5, c.red)
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    post(
      239 + Math.cos(angle) * 3.5,
      23.5,
      639 + Math.sin(angle) * 3.5,
      0.2,
      5,
      c.woodDark
    )
    parts.push([
      box(1.2, 2, 0.35),
      c.ink,
      transform(
        239 + Math.sin(angle) * 4.25,
        13,
        639 + Math.cos(angle) * 4.25,
        0,
        angle
      ),
    ])
  }
  parts.push([cone(5.4, 5, 12), c.roofDark, transform(239, 28.4, 639)])
  post(239, 31.5, 639, 0.22, 3, c.iron)
  flags.add(position(239, 33, 639), 0.5, 3, c.red)
  root.add(buildModel(parts))
}

function lighthouseSignal(root, animations) {
  // Light only the glass and a soft halo behind the lantern's framework.
  const lamp = new Mesh(
    cylinder(2.34, 2.34, 4.9, 8),
    new MeshBasicMaterial({
      color: c.ivory,
      transparent: true,
      depthWrite: false,
    })
  )
  const halo = glowSprite('#ffe7d9', 0)
  lamp.position.copy(lantern)
  halo.position.copy(lantern)
  lamp.visible = halo.visible = false
  root.add(lamp, halo)

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const pulse = (t) => progress(t, 0, 0.45) - progress(t, 0.58, 1.3)
  animations.push((_, elapsed) => {
    // The next trader turns into the channel 36 seconds before mooring.
    const t = (harborTime(elapsed) % interval) - (interval - 36)
    const intensity = reducedMotion.matches ? 0 : pulse(t) + pulse(t - 1.9)
    lamp.visible = halo.visible = intensity > 0.001
    if (!lamp.visible) return
    lamp.material.opacity = intensity
    halo.material.opacity = intensity * 0.6
    halo.scale.setScalar(13 + intensity * 5)
  })
}

function derrick(root, x) {
  const parts = []
  parts.push([cylinder(2.2, 2.6, 1, 12), c.granite, transform(0, 3.25, 0)])
  parts.push([box(1, 12, 1), c.woodDark, transform(0, 9, 0)])
  parts.push([box(15, 0.68, 0.85), c.wood, transform(-3.5, 12, 0)])
  parts.push([
    box(11, 0.45, 0.6),
    c.woodDark,
    transform(-5, 9.4, 0, 0, 0, 0.47),
  ])
  parts.push([box(2.8, 2.1, 2.5), c.granite2, transform(2.5, 10.7, 0)])
  for (const side of [-1, 1])
    parts.push([
      box(11, 0.1, 0.1),
      c.iron,
      transform(-5.25, 13.55, side * 0.3, 0, 0, 0.27),
    ])
  parts.push([
    cylinder(0.78, 0.78, 0.65, 12),
    c.iron,
    transform(-10.5, 12, 0, Math.PI / 2),
  ])
  const arm = buildModel(parts)
  arm.position.set(x, 0, 617)
  const line = buildModel([
    [cylinder(0.08, 0.08, 1, 6), c.ink, transform(0, -0.5, 0)],
  ])
  line.position.set(-10.5, 12, 0)
  arm.add(line)
  root.add(arm)
  return { arm, line }
}

function deliveryRoute(pier, index) {
  const { inland, coastal } = world.port
  const approach = world.lanes[inland]
  const { junction: fork, turn } = world.port
  const road = world.roads.summon
  const destination =
    index === 1
      ? world.lanes[coastal]
      : index === 0
        ? road.slice(turn + 1)
        : road.slice(world.port.gateStop, turn).reverse()
  return path([
    [pier, 606.5],
    [pier, 598],
    [pier, 590],
    [pier + 2, 582],
    [pier + 9, 580],
    ...(index === 1 ? approach.slice(0, fork) : approach),
    ...destination,
  ])
}

// Offset the lane before measuring travel. Applying the offset to a moving
// cart instead would fling it sideways at every sharp change of bearing.
function freightLane(centre, side) {
  const points = centre.getSpacedPoints(Math.ceil(centre.getLength() / 3))
  const end = points.length - 1
  const lane = path(
    points.map(({ x, z }, i) => {
      const ahead = points[Math.min(end, i + 2)],
        behind = points[Math.max(0, i - 2)]
      const dx = ahead.x - behind.x,
        dz = ahead.z - behind.z
      const taper = progress(Math.min(i, end - i), 1, 6)
      const offset = (side * 1.42 * taper) / Math.hypot(dx, dz)
      return [x - dz * offset, z + dx * offset]
    })
  )
  lane.arcLengthDivisions = (points.length - 1) * 32
  return lane
}

export function buildHarbor(
  parent,
  animations,
  places,
  merchantModel,
  addRipple
) {
  const root = new Group()
  root.name = 'Grimoire Harbor'
  root.position.copy(position(0, 0, 0))
  parent.add(root)
  buildQuay(root, places.people, places.flags)
  lighthouseSignal(root, animations)
  const material = inkMaterial(null, { vertexColors: true, hatch: 0.8 })
  const packageParts = []
  crate(packageParts, 0, 0, 0)
  const crateMesh = buildModel(packageParts)
  const vehicle = buildModel([
    ...cart({ hood: false }),
    ...animalModel('bullock'),
  ])
  // Stagger calls by 2m40s. Each berth gets one ship per rotation.
  // Each sails a continuous loop, backing straight out past the longest
  // pier, turning offshore and returning through a separate inbound lane.
  const period = interval * world.port.berths.length
  for (const [index, pier] of world.port.berths.entries()) {
    const scale = world.port.shipScales[index]
    const x = pier - 2
    const berth = x - 10.5
    const dock = 617 + 3.24 * scale
    const channel = path([
      [berth, dock],
      [berth, 663],
      [berth, 694],
      [berth - 20, 735],
      [155, 770],
      [berth - 315, 776],
      [berth - 378, 741],
      [berth - 351, 699],
      [90, 688],
      [berth - 48, 697],
      [berth - 8, 684],
      [berth, 665],
      [berth, dock],
    ])
    channel.arcLengthDivisions = (channel.points.length - 1) * 300
    const voyage = journey(channel.getLength(), speed.harborTrader, 30)
    const centre = deliveryRoute(x, index)
    const route = freightLane(centre, 1)
    const returning = freightLane(centre, -1)
    const haul = journey(
      Math.max(route.getLength(), returning.getLength()),
      speed.cart,
      3
    )
    const stay = period - voyage.duration
    const wake = addRipple(-9999, 0, 0, 0)
    const ship = new Mesh(merchantModel(true, index), material)
    ship.name = 'Merchant ' + (index + 1)
    ship.scale.setScalar(scale)
    ship.castShadow = true
    const cargo = crateMesh.clone()
    root.add(ship, cargo)
    const { arm, line } = derrick(root, x)
    // The capital run takes longer than a rotation. Alternate crews so
    // every crane has a wagon waiting without speeding up the oxen.
    const teamCount = Math.ceil((haul.duration * 2 + 30) / period)
    const teams = Array.from({ length: teamCount }, () => {
      const wagon = vehicle.clone()
      wagon.name = ['Citadel', 'BlueExif', 'Capital'][index] + ' freight'
      const load = crateMesh.clone()
      load.position.y = 1.41
      wagon.add(load)
      root.add(wagon)
      return { wagon, load }
    })
    const cycle = teamCount * period
    const { duration, fraction: travel } = haul
    const unload = cycle / 2 - duration
    const home = 2 * duration + unload
    const workers = Array.from({ length: 6 }, (_, i) =>
      places.people.add({
        p: position(pier, quayHeight, 590),
        tunic: i === 1 ? c.red : i % 2 ? c.wood : c.paper,
      })
    )
    const pt = new Vector3(),
      dir = new Vector3()
    animations.push((_, elapsed) => {
      // Moor, lift the consignment from the bow, swing it onto the cart,
      // then cast off. Stagger calls so the entrance stays clear.
      const time = harborTime(elapsed) + (index + 1) * interval
      const t = time % period
      const u = voyage.fraction(t - stay)
      channel.getPointAt(u, pt)
      channel.getTangentAt(u, dir)
      const sailed = u * channel.getLength()
      const yaw = -Math.atan2(dir.z, dir.x)
      ship.rotation.set(
        0.012 * Math.sin(elapsed * 1.4),
        yaw - Math.PI * (1 - progress(sailed, 57, 120)),
        0
      )
      ship.position.set(
        pt.x,
        sea.y - 0.454 * scale + 0.12 * Math.sin(elapsed * 1.2),
        pt.z
      )
      if (t < stay + 8 || t > period - 8) wake.x = -9999
      else wake.set(pt.x - dir.x * scale * 4, pt.z - dir.z * scale * 4, 0, 0)
      const swing = progress(t, 35, 42) - progress(t, 51, 56)
      arm.rotation.y = -Math.PI * 0.5 * swing
      const lift = progress(t, 31, 35) - progress(t, 42, 46)
      const deck = ship.position.y + 1.43 * scale
      const loadHeight =
        MathUtils.lerp(deck, quayHeight + 1.41, swing) + lift * 4.65
      line.scale.y =
        12 -
        MathUtils.lerp(
          9.4,
          loadHeight + 1.36,
          progress(t, 29, 31) - progress(t, 46, 49)
        )
      // Lift ends at 46 seconds. Leave one second for the rope to clear.
      for (const [team, { wagon, load }] of teams.entries()) {
        const trip = (time + team * period - 47) % cycle
        const fraction = travel(trip) - travel(trip - duration - unload)
        const lane = trip < duration ? route : returning
        lane.getPointAt(fraction, pt)
        lane.getTangentAt(fraction, dir)
        const onPier = pt.z >= 588 && pt.x < 380
        const y = onPier ? quayHeight : roadHeight(pt.x, pt.z) + 0.12
        wagon.position.set(pt.x, y, pt.z)
        const turn =
          progress(trip, duration, duration + 5) -
          progress(trip, home, home + 5)
        wagon.rotation.y = -Math.atan2(dir.z, dir.x) + Math.PI * turn
        load.visible = trip < duration + 2 || trip >= cycle - 1
      }
      if (t < 31 || u > 0.55) {
        ship.updateMatrix()
        cargo.position.set(3.24, 1.43, 0).applyMatrix4(ship.matrix)
        cargo.rotation.copy(ship.rotation)
      } else if (t < 46) {
        cargo.position.set(
          x - 10.5 * Math.cos(arm.rotation.y),
          loadHeight,
          617 + 10.5 * Math.sin(arm.rotation.y)
        )
        cargo.rotation.set(0, Math.PI / 2, 0)
      }
      cargo.visible = t < 46 || u > 0.55
      for (const [i, worker] of workers.entries()) {
        const phase = (elapsed * speed.walk) / 17 + i * 1.7 + index
        const z = i < 3 ? 607 + 17 * Math.sin(phase) : 581.7 + (i % 2)
        const px = i < 3 ? pier + 1.15 : pier + 15 * Math.sin(phase)
        worker.p.set(
          worldX(px),
          z >= 588 ? quayHeight : groundHeight(px, z),
          worldZ(z)
        )
        worker.rot =
          (i < 3 ? 0 : Math.PI / 2) + (Math.cos(phase) < 0 ? Math.PI : 0)
        worker.bob = Math.abs(Math.sin(elapsed * 6 + phase)) * 0.13
        places.people.write(worker)
      }
    })
  }
}
