import { shuttle, speed } from './motion'
import { CylinderGeometry, Group, Vector3 } from 'three'
import {
  addHouse,
  addPavilion,
  addSpire,
  addSteps,
  addTower,
  box,
  buildModel,
  colors as c,
  cone,
  cylinder,
  dome,
  gabledRoof,
  sphere,
} from './architecture'
import { transform } from './models'
import { groundHeight, world, worldX, worldZ } from './world'

const pi = Math.PI
const block = (x, y, z, w, h, d, color = c.stone, angle = 0) => [
  box(w, h, d),
  color,
  transform(x, y, z, 0, 0, angle),
]
const drum = (x, y, z, r, h, color = c.stone) => [
  cylinder(r, r, h, 24),
  color,
  transform(x, y, z),
]

function court(parent, id) {
  const [x, z] = world.regions.find((r) => r.id === id).anchor
  const group = new Group()
  group.position.set(worldX(x), groundHeight(x, z), worldZ(z))
  parent.add(group)
  return group
}

// Routes use the local paving and stair heights, including the climb to the temple.
function courier(
  group,
  context,
  route,
  phase,
  approved = false,
  summoned = false
) {
  const person = context.people.add({
    p: group.position,
    tunic: approved ? c.red : c.woodDark,
    scale: 1.28,
  })
  const scroll = buildModel([
    [cylinder(0.27, 0.27, 1.55, 7), c.paper, transform(0, 0, 0, 0, 0, pi / 2)],
    [cylinder(0.31, 0.31, 0.35, 7), c.red, transform(0, 0, 0, 0, 0, pi / 2)],
  ])
  group.add(scroll)
  const points = route.map((p) => new Vector3(...p))
  const stops = [0]
  for (let i = 1; i < points.length; i++)
    stops.push(stops[i - 1] + points[i].distanceTo(points[i - 1]))
  const length = stops.at(-1)
  const run = shuttle(length, speed.courier, 2 + phase * 3, phase)
  context.anim.push((_, time, distance) => {
    if (distance > 850 && scroll.position.lengthSq() > 0) return
    const { u, back, resting } = run(time)
    const done = u * length
    let i = 0
    while (stops[i + 1] < done && i < points.length - 2) i++
    const step = (done - stops[i]) / (stops[i + 1] - stops[i])
    const a = points[i],
      b = points[i + 1]
    // A summoned figure materializes at the book before leaving for a workshop.
    const scale = summoned ? Math.min(1, done / 4) : 1
    person.scale = Math.max(0.001, scale * 1.28)
    scroll.scale.setScalar(scale)
    person.p.lerpVectors(a, b, step)
    person.rot = Math.atan2(b.x - a.x, b.z - a.z) + (back ? pi : 0)
    person.bob = resting ? 0 : Math.abs(Math.sin(time * 6 + phase)) * 0.15
    scroll.position.copy(person.p)
    scroll.position.y += 1.65 * scale + person.bob
    scroll.rotation.y = person.rot
    scroll.translateZ(0.56)
    person.p.add(group.position)
    context.people.write(person)
  })
}

function standard(parts, group, context, x, y, z) {
  parts.push([cylinder(0.12, 0.19, 8, 7), c.ink, transform(x, y + 4, z)])
  context.flags.add(
    group.position.clone().add(new Vector3(x, y + 7.7, z)),
    0.2,
    3.6,
    c.red
  )
}

export function summoningCitadel(parent, context) {
  const group = court(parent, 'grimoire')
  const parts = []
  for (const side of [-1, 1]) {
    addSteps(parts, [side * 52, -42], [side * 52, 41], 7)
    addSteps(parts, [side * 52, 41], [side * 5, 55], 6)
    addSteps(parts, [side * 52, -42], [0, -52], 8)
    for (const [x, z, r, h] of [
      [52, -42, 8, 27],
      [52, 41, 7, 17],
      [52, 1, 5, 14],
      [9, 54, 4, 12],
      [22, -43, 6, 33],
    ]) {
      addTower(parts, x * side, z, r, h, {
        roofH: r * 1.15,
        roofColor: c.roofDark,
      })
      for (let row = 0; row < 3; row++)
        for (let k = 0; k < 10; k++) {
          const angle = (k * pi) / 5
          const radius = r * (1.04 + row * 0.045)
          parts.push([
            box(0.9, 2.6, 0.75),
            c.ink,
            transform(
              x * side + radius * Math.sin(angle),
              h * (0.83 - 0.21 * row),
              z + radius * Math.cos(angle),
              0,
              angle
            ),
          ])
        }
      parts.push(
        drum(x * side, h + r * 0.36, z, r * 0.64, r * 0.74, c.granite2)
      )
      standard(parts, group, context, x * side, h + r * 1.65, z)
    }
    for (let i = -1; i <= 1; i++) {
      addHouse(
        parts,
        side * 39,
        i * 21,
        (-side * pi) / 2,
        16,
        11,
        6,
        5,
        c.stone2,
        c.tile,
        true
      )
      addHouse(parts, side * 66, i * 18, (-side * pi) / 2, 12, 8, 4, 3)
    }
    addPavilion(parts, transform(26 * side, 0, 34), { w: 18, d: 10, h: 6 })
    // Twin rows of carved obelisks circle the summoning dais.
    for (let j = 0; j < 5; j++) {
      const angle = (j - 2) * 0.51
      const x = side * 26 * Math.cos(angle),
        z = 26 * Math.sin(angle)
      parts.push(
        drum(x, 0.4, z, 2.4, 1),
        [cylinder(0.85, 1.4, 9, 6), c.granite2, transform(x, 5, z)],
        [cone(1.6, 3, 6), c.iron, transform(x, 11, z)],
        drum(x, 8.5, z, 1.4, 0.6, c.red)
      )
    }
  }
  // Radial paving, brass studs and the approach to the gate.
  for (let i = 0; i < 32; i++) {
    const a = (2 * pi * i) / 32
    parts.push(
      [
        box(4.6, 0.25, 6),
        c.granite,
        transform(Math.sin(a) * 25, 0.07, Math.cos(a) * 25, 0, a),
      ],
      drum(Math.sin(a) * 19.1, 1.65, Math.cos(a) * 19.1, 0.54, 0.36, c.gold)
    )
  }
  for (let i = 0; i < 21; i++)
    parts.push(block(0, 0.1, 29 + i * 2, 7, 0.2, 1.85, c.granite2))
  // Archive with a lantern above the sealed vault.
  parts.push(
    block(0, 15, -42, 41, 31, 22),
    [gabledRoof(46, 26, 8), c.roofDark, transform(0, 30, -42)],
    block(0, 6, -30.8, 10, 12, 0.5, c.ink),
    [dome(13, 14, 16), c.granite2, transform(0, 36, -42)],
    block(0, 11, 54, 12, 3, 5, c.stone2)
  )
  addSpire(parts, transform(0, 49, -42), { r: 3, h: 6 })
  for (let x = -14; x <= 14; x += 4)
    parts.push(block(x, 24, -30.8, 1.5, 8, 0.55, c.ink))
  for (const side of [-1, 1]) {
    for (const k of [8, 13, 17])
      parts.push(block(side * k, 12, -30.8, 1.6, 6, 0.55, c.ink))
    addTower(parts, side * 16, -31, 3, 32, { roofColor: c.roofDark })
  }
  for (const level of [17, 29])
    parts.push(block(0, level, -30.5, 40, 1, 2, c.granite2))
  const gate = buildModel([
    block(0, 4.7, 0, 10, 9.5, 1, c.woodDark),
    [cylinder(2, 2, 0.6, 12), c.red, transform(0, 5, 0.5, pi / 2, 0, 0)],
  ])
  gate.position.z = 54
  group.add(gate)
  for (let i = 0; i < 7; i++)
    parts.push(
      drum(0, i * 0.6, 0, 22 - i * 1.3, 0.72, i % 2 ? c.granite2 : c.stone)
    )
  parts.push(drum(0, 5, 0, 9, 3, c.iron), drum(0, 7, 0, 12, 1, c.gold))
  // Bind the open folios to a common spine.
  for (const side of [-1, 1]) {
    const hinge = transform(0, 8, 0, -0.25, 0, side * 0.25)
    const leaf = (x, y, z, w, h, d, color) =>
      parts.push([
        box(w, h, d),
        color,
        hinge.clone().multiply(transform(side * x, y, z)),
      ])
    leaf(8, 0, 0, 16, 1.1, 23, c.woodDark)
    leaf(7.6, 1.5, 0, 15, 2, 21, c.paper)
    for (let j = -4; j <= 4; j++)
      leaf(
        7.5,
        2.55,
        j * 1.8,
        j === -4 ? 7 : 10,
        0.14,
        0.42,
        j === -4 ? c.red : c.ink
      )
    for (const z of [-10, 10]) leaf(15.2, 0.8, z, 1.7, 1.6, 2.6, c.gold)
  }
  // Curl each taper independently, anchored to the spine of the book.
  const flames = [
    [0, 0, 3.2, 14, c.red],
    [-3, -0.4, 2.1, 9, c.red],
    [2.8, -1, 2.3, 11, c.red],
    [0, 1.95, 2.2, 8, '#ff8839'],
    [-1, 3.25, 1.25, 4.8, '#ffe8ad'],
  ].map(([x, z, radius, height, color], index) => {
    const geometry = new CylinderGeometry(0.01, 1, 1, 9, 9)
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5
      const width = radius * (0.65 + 0.85 * Math.sin(t * pi))
      const bend = Math.sin(t * pi * 2.2 + index) * radius * t * 0.68
      p.setXYZ(i, p.getX(i) * width + bend, t * height, p.getZ(i) * width)
    }
    geometry.computeVertexNormals()
    const flame = buildModel([[geometry, color, transform(0, 0, 0)]], {
      shadow: false,
      hatch: 0,
    })
    flame.position.set(x, 10.6 + 0.25 * (Math.abs(x) + z), z)
    group.add(flame)
    return flame
  })
  context.puffs.emitter(group.position.clone().add(new Vector3(0, 13, 0)), {
    kind: 1,
    size: 1.1,
    rate: 8,
    life: 2.1,
    rise: 6,
    spread: 2.4,
  })
  group.add(buildModel(parts))
  context.anim.push((_, time, distance) => {
    if (distance > 950) return
    gate.position.set(
      0,
      9.6 * Math.min(1, Math.max(0, 2 + 3 * Math.cos((time * pi) / 12))),
      54
    )
    flames.forEach((flame, i) => {
      const pulse = time * (4.4 + i * 0.38) + i * 2
      flame.scale.y = 1 + 0.12 * Math.sin(pulse) + 0.07 * Math.sin(2.1 * pulse)
      flame.rotation.z = 0.1 * Math.sin(pulse * 0.67) - 0.06
      flame.rotation.y = 0.48 * Math.cos(pulse * 0.55)
    })
  })
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1
    courier(
      group,
      context,
      [
        [side * 6, 0, 23],
        [side * 22, 0, 25],
        [side * 29, 0, 16],
        [side * 31, 0, 0],
        [side * 31, 0, -20],
        [side * 12, 0, -32],
      ],
      i / 6,
      i % 3 === 0,
      true
    )
  }
  courier(
    group,
    context,
    [
      [0, 0.2, 61],
      [0, 0, 40],
      [0, 0, 23],
    ],
    0,
    24,
    true
  )
}

function hall(parts, x, y, z, scale) {
  const frame = transform(x, y, z, 0, 0, 0, scale)
  const add = (geo, color, ...pos) =>
    parts.push([geo, color, frame.clone().multiply(transform(...pos))])
  add(box(57, 2, 33), c.granite2, 0, 1, 0)
  add(box(43, 17, 20), c.stone, 0, 10, -3)
  add(box(10, 13, 1), c.woodDark, 0, 8, 7)
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue
    const col = i * 5.9
    add(cylinder(1.28, 1.7, 17, 12), c.stone, col, 10.5, 13)
    for (const h of [2.6, 18.4]) add(box(4, 1.2, 4), c.stone2, col, h, 13)
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++)
      add(cylinder(1.28, 1.7, 17, 12), c.stone, side * 23.6, 10.5, 7 - i * 5)
  add(box(57, 3, 33), c.stone2, 0, 20, 0)
  for (let j = -12; j <= 12; j++)
    add(box(0.8, 1.6, 0.6), c.iron, j * 2.2, 20, 16.5)
  add(gabledRoof(36, 60, 11), c.roofDark, 0, 21, 0, 0, pi / 2)
  for (let i = -7; i <= 7; i++) {
    for (const side of [-1, 1]) {
      add(
        box(31, 0.42, 0.55),
        c.tile,
        side * 15,
        26.55,
        i * 2.4,
        0,
        0,
        -side * 0.35
      )
    }
  }
  add(gabledRoof(1, 53, 9), c.stone, 0, 21, 18, 0, pi / 2)
  // A plain stone pediment with recessed vertical fluting.
  for (let i = -5; i <= 5; i++) {
    const h = 6 - Math.abs(i)
    add(box(0.7, h, 0.55), c.granite2, i * 3.9, 21.8 + h / 2, 18.5)
  }
}

export function scrollTemple(parent, context) {
  const group = court(parent, 'bluetriage')
  const parts = []
  parts.push(
    block(0, 3, -31, 95, 8, 43, c.granite2),
    block(0, 7, -31, 98, 1, 45)
  )
  hall(parts, 0, 7.5, -31, 1.27)
  for (let j = 0; j < 15; j++)
    parts.push(
      block(
        0,
        j * 0.25,
        12 - j * 1.45,
        40,
        j * 0.5 + 0.5,
        1.55,
        j % 2 ? c.granite : c.stone
      )
    )
  hall(parts, -42, 0, 13, 0.54)
  hall(parts, 42, 0, 13, 0.54)
  hall(parts, 42, 0, 48, 0.54)
  addPavilion(parts, transform(-42, 0, 48), { w: 23, d: 14, h: 9 })
  // Processional road, colonnade and standards.
  for (let i = 0; i < 29; i++)
    parts.push(
      block(0, 0.08, 14 + i * 2, 20, 0.22, 1.9, i % 2 ? c.granite : c.stone)
    )
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const x = side * 14,
        z = 17 + j * 10
      parts.push(
        drum(x, 0.6, z, 2, 1.2, c.granite2),
        drum(x, 5, z, 1.2, 8),
        drum(x, 9, z, 1.8, 0.7, c.stone2)
      )
      standard(parts, group, context, x, 9, z)
    }
    for (let j = 0; j < 3; j++) {
      addHouse(parts, side * 62, 30 - j * 21, pi / 2, 15, 7, 5, 5)
      addSpire(parts, transform(side * (41 - j * 9), 7.5, -15), { r: 3, h: 6 })
    }
  }
  // The scroll desks have a dark ink tray, paper rolls and a red seal.
  for (const x of [-7, 7])
    for (const z of [24, 44, 59]) {
      parts.push(
        block(x, 1, z, 4, 1.6, 2, c.woodDark),
        block(x, 1.9, z, 3, 0.2, 1.7, c.paper),
        drum(x, 2.06, z, 0.42, 0.12, c.red)
      )
      const stamp = buildModel([
        drum(0, 0.18, 0, 0.5, 0.36, c.iron),
        drum(0, 0.65, 0, 0.21, 0.65, c.woodDark),
        [sphere(0.37, 7, 5), c.red, transform(0, 1, 0)],
      ])
      stamp.position.set(x, 2.12, z)
      group.add(stamp)
      context.anim.push((_, time, distance) => {
        if (distance > 650) return
        const cycle = (time + z * 0.4 + x + 8) % 4
        stamp.position.y = 2.12 + Math.max(0, 1 - Math.abs(cycle - 1)) ** 2
      })
      context.people.add({
        p: group.position.clone().add(new Vector3(x, 0, z - 2)),
        tunic: c.red,
      })
    }
  group.add(buildModel(parts))
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1
    const approved = i % 3 === 0
    const route = [
      [side * 2, 0.2, 70],
      [side * 4, 0.2, 57],
      [side * 3, 0.2, 42],
      [side * 4, 0.2, 25],
    ]
    if (approved)
      route.push([side * 3, 0.2, 13], [side * 3, 4, 2], [side * 3, 7.6, -9])
    else route.push([side * 17, 0, 28], [side * 32, 0, 28], [side * 42, 0, 24])
    courier(group, context, route, i / 12, approved)
  }
}
