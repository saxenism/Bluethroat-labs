import { path, pedestrian } from './motion'
import { Group, Vector3, InstancedMesh } from 'three'
import {
  box,
  cylinder,
  cone,
  hipRoof,
  gabledRoof,
  colors as c,
  addHouse,
  addTower,
  addPavilion,
  buildModel,
} from './architecture'
import { transform } from './models'
import { groundHeight, world, worldX, worldZ, seededRandom } from './world'

// Repeat shop fronts in a single draw per style. +Z faces the lane.
function shop(style) {
  const parts = []
  if (style >= 5) {
    // Low byres and timber-framed longhouses with overhanging thatch.
    const hall = style === 5
    const width = hall ? 9 : 5
    const height = hall ? 3.7 : 2.8
    parts.push([
      box(width, height + 1.5, 5),
      hall ? c.stone : c.wood,
      transform(0, height / 2 - 0.75, 0),
    ])
    parts.push([
      gabledRoof(width + 1, 6.6, hall ? 3.7 : 2.8),
      hall ? c.thatch : c.roof,
      transform(0, height, 0),
    ])
    parts.push([box(1.6, 2.6, 0.25), c.woodDark, transform(-0.65, 1.3, 2.5)])
    for (const side of [-1, 1]) {
      for (const x of [-width / 2, 0, width / 2])
        parts.push([
          box(0.32, height + 0.5, 0.38),
          c.woodDark,
          transform(x, height / 2, side * 2.5),
        ])
      parts.push([
        box(width, 0.35, 0.38),
        c.woodDark,
        transform(0, height - 0.22, side * 2.5),
      ])
      if (hall)
        parts.push([box(1.2, 1, 0.2), c.ink, transform(side * 2.6, 2.15, 2.5)])
    }
    if (!hall) {
      for (const x of [-2, 2]) {
        parts.push([box(0.2, 1.4, 4), c.wood, transform(x, 0.55, 4.5)])
        parts.push([box(0.34, 1.8, 0.34), c.woodDark, transform(x, 0.7, 6.5)])
      }
    }
    return buildModel(parts)
  }
  const w = [7, 8, 6, 7, 8][style],
    depth = 6,
    h = [5, 7, 4, 5, 6][style]
  addHouse(
    parts,
    0,
    0,
    0,
    w,
    depth,
    h,
    3,
    c.stone,
    style % 2 ? c.roofDark : c.tile,
    style === 1
  )
  for (const side of [-1, 1]) {
    parts.push([box(1.1, 1.4, 0.2), c.ink, transform(side * 2, 2.2, 3)])
    parts.push([
      box(1.3, 1.25, 0.22),
      c.woodDark,
      transform(side * 1.8, h - 1.75, -3),
    ])
    parts.push([box(0.2, 1.55, 1.3), c.ink, transform((side * w) / 2, 2.2, 0)])
    if (style === 1 || style === 4)
      parts.push([
        box(1.3, 1.5, 0.2),
        c.woodDark,
        transform(side * 2, h - 1.5, 3),
      ])
  }
  if (style === 0 || style === 3) {
    // A sheet drying rack under a projecting awning.
    parts.push([
      box(w, 0.25, 2.6),
      style === 3 ? c.red : c.canvas,
      transform(0, h - 1, 4, -0.19),
    ])
    for (const x of [-3, 3])
      parts.push([box(0.22, 4, 0.22), c.woodDark, transform(x, 1.8, 5)])
    for (const x of [-2, 1, 2])
      parts.push([box(0.8, 1.3, 0.12), c.paper, transform(x, 2.7, 4.8)])
  }
  if (style === 2)
    parts.push([box(1.2, 4, 1.1), c.granite2, transform(-2, 5, -1)])
  if (style === 4) {
    parts.push([box(3, 3, 0.3), c.woodDark, transform(0, 1.5, 3)])
    for (let i = 0; i < 3; i++)
      parts.push([
        cylinder(0.65, 0.7, 1.5, 8),
        c.wood,
        transform(-2.5 + i * 1.45, 0.75, 4.5),
      ])
  }
  return buildModel(parts)
}
function centrepiece(ward, parts) {
  const { kind } = ward
  const block = (w, h, d, x, y, z, color = c.granite) =>
    parts.push([box(w, h, d), color, transform(x, y, z)])
  block(20, 0.6, kind === 'wharf' ? 15 : 12, 0, 0.12, 0, c.granite2)
  if (kind === 'aviary') {
    // Messenger pigeons enter the dark nesting openings below the eaves.
    addTower(parts, 0, 0, 5, 14, { roof: false, merlons: false })
    parts.push([cone(7, 7, 12), c.roofDark, transform(0, 17.5, 0)])
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      for (const h of [8, 10, 12])
        parts.push([
          box(0.85, 0.85, 0.6),
          c.ink,
          transform(5.3 * Math.sin(a), h, 5.3 * Math.cos(a), 0, a),
        ])
    }
  } else if (kind === 'bindery') {
    // Open-sided binding hall with paired screw presses and drying benches.
    addPavilion(parts, transform(0, 0.3, 0), {
      w: 15,
      d: 9,
      cols: 4,
      rows: 2,
      h: 6,
    })
    parts.push([hipRoof(18, 12, 4), c.roofDark, transform(0, 8, 0)])
    for (const x of [-4, 4]) {
      for (const k of [-1, 1])
        block(0.5, 4, 0.65, x + k * 1.6, 3, 5, c.woodDark)
      block(4, 0.5, 2, x, 1.7, 5, c.wood)
      block(4, 0.5, 1, x, 5, 5, c.woodDark)
      block(0.45, 4, 0.45, x, 4, 5, c.iron)
      for (let i = 0; i < 5; i++)
        block(2, 0.18, 1.5, x, 2 + i * 0.2, 5, i % 2 ? c.paper : c.roof)
    }
  } else if (kind === 'registry') {
    // Long clerks' gallery with a raised central lantern.
    addPavilion(parts, transform(0, 0.5, 0), {
      w: 17,
      d: 9,
      h: 6,
      cols: 6,
      rows: 2,
    })
    parts.push([gabledRoof(19, 12, 3), c.tile, transform(0, 8, 0)])
    block(4, 4, 4, 0, 11, 0)
    parts.push([hipRoof(6, 6, 3), c.roofDark, transform(0, 13, 0)])
  } else {
    for (const x of [-5, 5]) {
      const warehouse = kind === 'wharf'
      const h = warehouse ? 6 : 4
      parts.push([
        hipRoof(8, 14, 3),
        warehouse ? c.roofDark : c.canvas,
        transform(x, h + 0.5, 0),
      ])
      if (warehouse) block(7, h, 12, x, 3, 0, c.wood)
      for (const z of [-5, 0, 5]) {
        for (const side of [-1, 1])
          block(0.34, h, 0.34, x + side * 3, h / 2 + 0.4, z, c.woodDark)
        block(4, 1, 2, x, 1, z, c.wood)
        for (let i = 0; i < 3; i++)
          block(0.8, 0.55, 1.5, x + i - 1, 1.8, z, i === 1 ? c.paper : c.thatch)
      }
    }
  }
}

export function buildTownships(parent, context) {
  const rng = seededRandom(728)
  const plots = Array.from({ length: 7 }, () => [])
  const crowd = seededRandom(818)
  for (const ward of world.wards) {
    const {
      center: [x, z],
      plots: frontage,
      kind,
    } = ward
    const parts = []
    const group = new Group()
    group.position.set(worldX(x), groundHeight(x, z), worldZ(z))
    parent.add(group)
    centrepiece(ward, parts)
    // Three-sided wattle enclosures open toward the back of each croft.
    for (const [a, b, yaw] of ward.gardens) {
      const yard = transform(
        a - x,
        groundHeight(a, b) - group.position.y,
        b - z,
        0,
        yaw
      )
      const rail = (w, h, d, u, y, v, color = c.wood) => {
        parts.push([
          box(w, h, d),
          color,
          yard.clone().multiply(transform(u, y, v)),
        ])
      }
      for (const height of [0.5, 1.1]) {
        rail(7.5, 0.16, 0.2, 0, height, -3.4)
        for (const side of [-1, 1]) rail(0.2, 0.16, 6.8, side * 3.7, height, 0)
      }
      for (const u of [-3.7, 3.7]) {
        for (const v of [-3.4, 0, 3.4])
          rail(0.26, 2, 0.26, u, 0.4, v, c.woodDark)
      }
      if (kind === 'bindery' || kind === 'sorting') {
        rail(5, 0.18, 0.2, 0, 2.9, -1.8, c.woodDark)
        for (const u of [-2.4, 2.4]) rail(0.17, 3.4, 0.17, u, 1.25, -1.8)
        for (const u of [-1.6, 0, 1.6])
          rail(1.2, 1.85, 0.12, u, 2, -1.8, c.paper)
      }
    }
    const styles = {
      aviary: [5, 6, 2, 5],
      bindery: [0, 5, 6, 0],
      dispatch: [5, 3, 6, 2],
      sorting: [3, 6, 4, 6],
      wharf: [4, 5, 4, 2],
      registry: [1, 5, 0, 6],
    }[kind]
    for (const [a, b, yaw] of frontage) {
      const style = styles[Math.floor(rng() * styles.length)]
      const pos = new Vector3(worldX(a), groundHeight(a, b), worldZ(b))
      plots[style].push(
        transform(pos.x, pos.y, pos.z, 0, yaw, 0, 0.86 + rng() * 0.23)
      )
      if (style === 2 && rng() < 0.42)
        context.puffs.emitter(pos.clone().add(new Vector3(0, 7, 0)), {
          size: 1.4,
          rate: 0.6,
          life: 5,
        })
      if (rng() < 0.5) {
        const px = a + Math.sin(yaw) * 6,
          pz = b + Math.cos(yaw) * 6
        context.people.add({
          p: new Vector3(worldX(px), groundHeight(px, pz), worldZ(pz)),
          rot: yaw,
          tunic: rng() < 0.3 ? c.red : c.wood,
        })
      }
    }
    for (const side of [-1, 1]) {
      const x = side * 9
      // Tables, stacked rolls, handcarts, storage jars and canvas stalls.
      parts.push([box(4, 1.4, 2), c.woodDark, transform(x, 1, 7)])
      for (let i = 0; i < 4; i++)
        parts.push([
          cylinder(0.33, 0.33, 1.8, 6),
          c.paper,
          transform(x + i - 0.9, 2, 7, Math.PI / 2),
        ])
      for (const k of [-1, 1])
        parts.push([
          cylinder(0.9, 0.9, 0.25, 10),
          c.iron,
          transform(x + 1.6 * k, 1, -6, 0, 0, Math.PI / 2),
        ])
      parts.push([box(3, 1.3, 4), c.wood, transform(x, 1.6, -6)])
    }
    group.add(buildModel(parts))
    for (const [index, street] of ward.streets.entries()) {
      const route = path(world.lanes[street])
      for (let i = 0; i < (index ? 2 : 4); i++)
        pedestrian(
          context,
          route,
          i === 0 ? c.red : i % 2 ? c.woodDark : c.stone,
          crowd
        )
    }
  }
  for (const [index, batch] of plots.entries()) {
    const model = shop(index)
    const mesh = new InstancedMesh(model.geometry, model.material, batch.length)
    batch.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
  }
}
export function buildBridges(parent) {
  for (const { x, y, half, level, angle, width } of world.bridges) {
    const parts = []
    const beam = (w, h, d, x, y, z, color) =>
      parts.push([box(w, h, d), color, transform(x, y, z)])
    beam(10, 1.3, 2 * half, 0, -0.65, 0, c.granite2)
    for (const side of [-1, 1]) {
      beam(0.6, 0.55, half * 2, side * 4.7, 1.2, 0, c.stone)
      for (let z = -half; z <= half; z += 3) {
        beam(0.8, 1.65, 0.8, side * 4.7, 0.8, z, c.stone)
        beam(8, 0.08, 0.12, 0, 0.03, z, c.granite)
      }
      for (const z of [-half * 0.64, half * 0.64])
        beam(2, 13, 3, side * 3, -7, z, c.granite2)
    }
    const bridge = buildModel(parts)
    bridge.position.set(worldX(x), level, worldZ(y))
    bridge.rotation.y = angle
    bridge.scale.x = width / 10
    parent.add(bridge)
  }
}
