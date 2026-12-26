import { tidePeriod } from './motion'
import {
  Group,
  Vector3,
  CanvasTexture,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Shape,
  Vector2,
  ExtrudeGeometry,
  MathUtils,
  IcosahedronGeometry,
} from 'three'
import {
  groundHeight,
  worldX,
  worldZ,
  seededRandom,
  world,
  shoreDistance,
} from './world'
import {
  box,
  colors,
  addPavilion,
  addSpire,
  buildModel,
  cone,
  cylinder,
  addTower,
  sphere,
  addFinial,
} from './architecture'
import { transform } from './models'
import { cart, animalModel } from './actors'
const tau = Math.PI * 2
function linePart(t, e, n) {
  const i = new Group()
  const s = groundHeight(e, n)
  i.position.set(worldX(e), s, worldZ(n))
  t.add(i)
  return {
    g: i,
    y0: s,
    gh: (a, c) => groundHeight(e + a, n + c) - s,
    wp: (a, c, l) => new Vector3(worldX(e + a), s + c, worldZ(n + l)),
  }
}
const groundPoint = (t, e, n = 0) =>
  new Vector3(worldX(t), groundHeight(t, e) + n, worldZ(e))
export function glowSprite(t = '#fff6dc', rays = 8) {
  const e = document.createElement('canvas')
  e.width = e.height = 128
  const n = e.getContext('2d')
  const i = n.createRadialGradient(64, 64, 0, 64, 64, 64)
  i.addColorStop(0, 'rgba(255,255,255,1)')
  i.addColorStop(0.18, t)
  i.addColorStop(1, 'rgba(255,240,210,0)')
  n.fillStyle = i
  n.fillRect(0, 0, 128, 128)
  n.strokeStyle = 'rgba(58,50,41,.9)'
  n.lineWidth = 2.2
  for (let r = 0; r < rays; r++) {
    const a = (r / rays) * tau
    const l = r % 2 ? 40 : 62
    n.beginPath()
    n.moveTo(64 + Math.cos(a) * 10, 64 + Math.sin(a) * 10)
    n.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l)
    n.stroke()
  }
  const s = new CanvasTexture(e)
  const o = new Sprite(
    new SpriteMaterial({ map: s, depthWrite: false, transparent: true })
  )
  o.renderOrder = 9
  return o
}
function buildMetaphors(t, e, n) {
  const i = seededRandom(1234)
  {
    const { g: r, gh: a } = linePart(t, 968, 318)
    const c = []
    let l = -1e9
    for (let m = -3; m <= 3; m++)
      for (let p = -3; p <= 3; p++) l = Math.max(l, a(m * 4, p * 4))
    const u = l - 0.2
    const d = 17
    const f = 6.5
    const g = 10
    for (const m of [-1, 1]) {
      c.push([
        box(d * 2 + 2, f + 3, 2),
        colors.stone2,
        transform(0, u + f / 2 - 1.5, m * (d + 1)),
      ])
      c.push([
        box(2, f + 3, d * 2 + 2),
        colors.stone2,
        transform(m * (d + 1), u + f / 2 - 1.5, 0),
      ])
    }
    for (let m = 0; m < g; m++) {
      const p = d - m * 1.35
      const E = u + f - m * ((f - 0.7) / g)
      const M = m % 2 ? colors.stone : colors.stone2
      for (const R of [-1, 1]) {
        c.push([
          box(p * 2, E - u + 1, 1.35),
          M,
          transform(0, (E + u) / 2 - 0.5, R * (p - 0.675)),
        ])
        c.push([
          box(1.35, E - u + 1, p * 2),
          M,
          transform(R * (p - 0.675), (E + u) / 2 - 0.5, 0),
        ])
      }
      if (m % 2 === 0) {
        const R = Math.max(2, Math.floor(p / 2.2))
        for (let P = 0; P < 3; P++) {
          const S = transform(0, 0, 0, 0, (P * Math.PI) / 2 + Math.PI / 2, 0)
          for (let F = 0; F < R; F++) {
            const T = -p + 1.6 + (F * (2 * p - 3.2)) / Math.max(1, R - 1)
            for (const b of [-1, 1])
              c.push([
                box(1.5, 0.12, 0.16),
                '#9c9282',
                S.clone().multiply(
                  transform(T + b * 0.5, E + 0.06, p - 0.675, 0, b * 0.75, 0)
                ),
              ])
          }
        }
      }
    }
    const v = d - g * 1.35
    c.push([
      box(v * 2 + 0.6, 0.3, v * 2 + 0.6),
      '#3b3a36',
      transform(0, u + 0.55, 0),
    ])
    addPavilion(c, transform(0, u + f, -d + 1.5), {
      w: d * 2 - 3,
      d: 3.4,
      h: 3.6,
      cols: 11,
      rows: 2,
      full: true,
      parapet: true,
    })
    for (const m of [-1, 1])
      addSpire(c, transform(m * (d - 0.5), u + f + 5.2, -d + 1.5), {
        r: 1.4,
        h: 2,
        color: colors.stone,
        crown: colors.roofDark,
      })
    const y = u + 0.75
    c.push([box(2.2, 0.3, 2.2), colors.stone, transform(0, y, 0)])
    c.push([
      box(0.12, 1, 1.1),
      colors.wood,
      transform(-0.3, y + 0.6, 0, 0, 0, 0.5),
    ])
    c.push([
      box(0.12, 1, 1.1),
      colors.wood,
      transform(0.3, y + 0.6, 0, 0, 0, -0.5),
    ])
    for (let m = 0; m < 6; m++)
      c.push([
        box(1.9, 0.04, 0.42),
        '#efe3c4',
        transform(0, y + 1.12 + m * 0.045, 0, 0, 0, (m - 2.5) * 0.04),
      ])
    c.push([box(0.06, 0.4, 0.48), colors.red, transform(0.3, y + 1.2, 0)])
    c.push([box(0.06, 0.4, 0.48), colors.red, transform(-0.3, y + 1.2, 0)])
    r.add(buildModel(c, { hatch: 1 }))
    e.people.add({
      p: groundPoint(969.6, 319).setY(r.position.y + y),
      rot: 2.2,
      tunic: colors.red,
      scale: 0.9,
    })
    for (let m = 0; m < 3; m++)
      e.people.add({
        p: groundPoint(960 + m * 6, 325.8).setY(
          r.position.y + u + f - 4 * ((f - 0.7) / g)
        ),
        rot: Math.PI,
        tunic: [colors.paper, '#7a6a57', colors.stone2][m],
        scale: 0.9,
      })
  }
  for (const [s, o, r] of [
    [1014.6, 288, 0],
    [1014.6, 314, 0],
    [1044, 264.6, Math.PI / 2],
  ]) {
    const a = r
    e.people.add({
      p: groundPoint(s, o),
      rot: -a + Math.PI / 2,
      tunic: '#4a4035',
      scale: 0.95,
    })
    const c = buildModel(
      [
        [cone(0.55, 1.6, 10), '#b08a4e', transform(0, 0, 0, 0, 0, Math.PI / 2)],
        [
          cylinder(0.08, 0.08, 0.6, 5),
          '#7a6550',
          transform(-1, 0, 0, 0, 0, Math.PI / 2),
        ],
      ],
      { hatch: 0.4 }
    )
    c.position.copy(
      groundPoint(s + Math.cos(a) * 0.9, o + Math.sin(a) * 0.9, 1.6)
    )
    c.rotation.y = -a + Math.PI
    t.add(c)
  }
  {
    const { g: r, gh: a, wp: c } = linePart(t, 1238, 360)
    const l = []
    addTower(l, 0, 0, 2.2, 9, {
      roof: false,
      base: a(0, 0),
      color: colors.granite,
    })
    l.push([
      box(0.2, 2.6, 0.2),
      colors.woodDark,
      transform(0, a(0, 0) + 10.6, 0),
    ])
    l.push([
      cylinder(1, 1, 0.15, 14),
      '#e9edf0',
      transform(0, a(0, 0) + 11.8, 0, Math.PI / 2, -0.9, 0),
    ])
    r.add(buildModel(l))
    const u = glowSprite()
    const d = glowSprite('#f3c9b9')
    u.position.copy(c(0, a(0, 0) + 12, 0))
    t.add(u)
    const f = n.aviary
      ? n.aviary.clone().add(new Vector3(0, 6, 0))
      : groundPoint(1010, 588, 60)
    d.position.copy(f)
    t.add(d)
    e.anim.push((g, v, y) => {
      const m = (v % 6) / 6
      const p = Math.max(0, 1 - Math.abs(m - 0.08) / 0.05)
      const E = Math.max(0, 1 - Math.abs(m - 0.32) / 0.05)
      const x = Math.max(6, y * 0.03)
      u.scale.setScalar(x * p)
      u.visible = p > 0.01
      d.scale.setScalar(x * E * 0.9)
      d.visible = E > 0.01
    })
  }
  {
    const s = world.roads.gate
    let o = 0
    for (let T = 4; T < s.length - 4 && o < 10; T += 3) {
      const [b, k] = s[T]
      if (b < 1496 || b > 1570) continue
      const [_, D] = s[T + 1]
      const C = Math.atan2(D - k, _ - b)
      for (const L of [-1, 1]) {
        const V = b - Math.sin(C) * 6.5 * L
        const K = k + Math.cos(C) * 6.5 * L
        const et = new Group()
        et.position.copy(groundPoint(V, K))
        et.rotation.y = -C
        t.add(et)
        const nt = []
        nt.push([box(4, 1.1, 2), colors.wood, transform(0, 0.55, 0)])
        for (const [J, st] of [
          [-1.9, -0.9],
          [1.9, -0.9],
          [-1.9, 0.9],
          [1.9, 0.9],
        ])
          nt.push([
            cylinder(0.07, 0.07, 3, 4),
            colors.woodDark,
            transform(J, 1.5, st),
          ])
        for (let J = 0; J < 5; J++)
          nt.push([
            box(0.8, 0.12, 2.6),
            J % 2 ? colors.red : colors.canvas,
            transform(-1.6 + J * 0.8, 3, L * 0.2, L * 0.25, 0, 0),
          ])
        for (let J = 0; J < 3; J++)
          nt.push([
            sphere(0.42, 8, 6),
            J === 1 ? '#d9c7a0' : '#9a7a5c',
            transform(-1.2 + J * 1.2, 1.4, 0, 0, 0, 0, 1, 0.9, 1),
          ])
        et.add(buildModel(nt))
        e.people.add({
          p: groundPoint(V + Math.sin(C) * 2.4 * L, K - Math.cos(C) * 2.4 * L),
          rot: -C + (L > 0 ? 0 : Math.PI),
          tunic: [colors.paper, '#7a6a57', colors.stone2][o % 3],
        })
        o++
      }
    }
    const r = 1446
    const a = 548
    const c = [...cart({ load: 'sacks' }), ...animalModel('cow')]
    for (let T = 0; T < 22; T++) {
      const b = (T / 22) * tau + i() * 0.12
      if (Math.abs(Math.sin(b)) < 0.25) continue
      const k = 46 + i() * 10
      const _ = r + Math.cos(b) * k
      const D = a + Math.sin(b) * k * 0.9
      const C = new Group()
      C.position.copy(groundPoint(_, D))
      C.rotation.y = -b + Math.PI / 2 + (i() - 0.5) * 0.4
      t.add(C)
      if (T % 3 === 0) {
        const L = [
          [
            cone(1.9, 2.6, 8),
            T % 2 ? colors.canvas : '#e9dcbb',
            transform(0, 1.3, 0),
          ],
          [cylinder(0.05, 0.05, 3.2, 4), colors.woodDark, transform(0, 1.6, 0)],
        ]
        C.add(buildModel(L, { hatch: 0.9 }))
      } else {
        const L = buildModel(c, { hatch: 0.9 })
        L.scale.setScalar(0.8)
        C.add(L)
      }
      if (i() < 0.5)
        e.people.add({
          p: groundPoint(_ + Math.cos(b) * 3, D + Math.sin(b) * 3),
          rot: i() * tau,
          tunic: ['#7a6a57', colors.paper, colors.stone2][T % 3],
        })
    }
    const l = 1400
    const u = 560
    const d = groundPoint(l, u)
    const f = []
    for (const T of [-1, 1]) {
      f.push([box(1.2, 0.6, 1.2), colors.stone2, transform(T * 7.8, 0.3, 0)])
      f.push([box(0.7, 11, 0.7), colors.granite, transform(T * 7.8, 6, 0)])
      addFinial(f, T * 7.8, 12.4, 0, 1, colors.gold)
    }
    f.push([box(17, 0.8, 0.9), colors.granite, transform(0, 11.9, 0)])
    f.push([box(17.6, 0.3, 1.2), colors.stone2, transform(0, 12.4, 0)])
    for (let T = 0; T < 5; T++)
      addFinial(f, -6 + T * 3, 12.55, 0, 0.7, colors.gold)
    f.push([cylinder(0.04, 0.04, 2.6, 3), colors.iron, transform(0, 10.4, 0)])
    const g = buildModel(f, { hatch: 0.8 })
    g.position.copy(d)
    t.add(g)
    const v = new Group()
    v.position.copy(d).add(new Vector3(0, 9, 0))
    t.add(v)
    v.add(
      buildModel(
        [
          [box(12, 0.45, 0.45), colors.wood, transform(0, 0, 0)],
          [cone(0.5, 1.2, 4), colors.gold, transform(0, 0.7, 0)],
        ],
        { hatch: 0.5 }
      )
    )
    const y = [-5.6, 5.6].map((T, b) => {
      const k = new Group()
      t.add(k)
      const _ = [
        [cylinder(0.03, 0.03, 4, 3), colors.iron, transform(0, -2, 0)],
        [cylinder(1.7, 1.4, 0.35, 12), colors.iron, transform(0, -4.1, 0)],
      ]
      if (b === 0)
        _.push([box(1.6, 1.4, 1.6), '#cdb48a', transform(0, -3.2, 0)])
      else
        _.push(
          [cylinder(0.6, 0.7, 1, 8), colors.ink, transform(-0.4, -3.4, 0)],
          [cylinder(0.5, 0.55, 0.8, 8), colors.ink, transform(0.6, -3.5, 0.2)]
        )
      k.add(buildModel(_, { hatch: 0.6 }))
      return { pg: k, ox: T }
    })
    e.anim.push((T, b) => {
      const k = Math.sin(b * 0.7) * 0.16 + Math.sin(b * 1.9) * 0.04
      v.rotation.z = k
      for (const { pg: _, ox: D } of y)
        _.position
          .copy(v.position)
          .add(new Vector3(Math.cos(k) * D, Math.sin(k) * D, 0))
    })
    e.people.add({
      p: groundPoint(l + 3, u + 3),
      rot: 1,
      tunic: colors.red,
      spear: true,
    })
    const m = 1446
    const p = 498
    const E = []
    for (let T = 0; T < 9; T++)
      E.push([
        box(1.3, 1, 1.3),
        T % 3 === 0 ? colors.ink : '#b89c74',
        transform(
          (i() - 0.5) * 4,
          0.5 + Math.floor(T / 4) * 0.9,
          (i() - 0.5) * 4,
          0,
          i() * 3,
          0
        ),
      ])
    for (let T = 0; T < 5; T++)
      E.push([
        cylinder(0.1, 0.1, 4, 4),
        colors.iron,
        transform(
          (i() - 0.5) * 3,
          1.6,
          (i() - 0.5) * 3,
          i() - 0.5,
          0,
          i() - 0.5
        ),
      ])
    const x = buildModel(E, { hatch: 0.9 })
    x.position.copy(groundPoint(m, p))
    t.add(x)
    e.puffs.emitter(groundPoint(m, p, 2.4), {
      kind: 1,
      size: 1.8,
      rate: 14,
      life: 0.8,
      rise: 2.4,
      spread: 2.2,
      drift: new Vector3(),
    })
    e.puffs.emitter(groundPoint(m, p, 4.5), {
      size: 3.4,
      rate: 2.2,
      life: 8,
      rise: 2.4,
    })
    for (let T = 0; T < 2; T++)
      e.people.add({
        p: groundPoint(m + 5 - T * 10, p + 3),
        rot: T ? 0.8 : -2.2,
        tunic: colors.paper,
        spear: true,
        shield: colors.red,
      })
    const M = 1476
    const R = 604
    const P = []
    for (let T = 0; T < 28; T++) {
      const b = (T / 28) * tau
      P.push([
        cylinder(0.16, 0.18, 2.4, 5),
        '#cdbb8f',
        transform(Math.cos(b) * 8, 1.2, Math.sin(b) * 6),
      ])
    }
    for (let T = 0; T < 6; T++)
      P.push([
        box(1.4, 1.2, 1.4),
        T % 2 ? '#cdb48a' : '#a68d68',
        transform(-3 + (T % 3) * 2.6, 0.6, T < 3 ? -1.4 : 1.4, 0, i() * 0.6, 0),
      ])
    const S = buildModel(P, { hatch: 0.9 })
    S.position.copy(groundPoint(M, R))
    t.add(S)
    e.flags.add(groundPoint(M + 7, R - 4, 6), 0.3, 1.6, '#d8b24a')
    const F = buildModel(
      [[cylinder(0.08, 0.08, 6, 4), colors.woodDark, transform(0, 3, 0)]],
      { hatch: 0 }
    )
    F.position.copy(groundPoint(M + 7, R - 4))
    t.add(F)
    e.people.add({
      p: groundPoint(M - 9, R),
      rot: 0,
      tunic: colors.paper,
      spear: true,
      shield: '#d8b24a',
    })
  }
  {
    const { g: r, gh: a } = linePart(t, 884, 902)
    const c = []
    const l = a(0, 0)
    c.push([box(10, 4, 10), colors.stone2, transform(0, l + 1, 0)])
    c.push([box(8.4, 1.2, 8.4), colors.stone, transform(0, l + 3.6, 0)])
    for (let v = 0; v < 4; v++)
      c.push([
        box(10.2, 0.3, 0.3),
        colors.granite2,
        transform(0, l + 0.6 + v * 0.7, 5.05),
      ])
    const u = colors.granite
    const d = colors.granite2
    const f = colors.gold
    const g = (v, y, m) =>
      c.push([v, y, transform(0, l + 4.2, 0, 0, 0, 0).multiply(m)])
    g(cylinder(0.8, 1.05, 5.6, 10), u, transform(1.4, 2.8, 0, 0, 0, 0.03))
    g(cylinder(0.8, 1, 5.4, 10), u, transform(-1.7, 2.7, 0.5, -0.12, 0, -0.1))
    g(box(1.7, 0.8, 2.8), d, transform(1.45, 0.4, 0.5))
    g(box(1.7, 0.8, 2.8), d, transform(-1.95, 0.4, 0.9, 0, 0.3, 0))
    for (const [v, y] of [
      [1.4, 0],
      [-1.8, 0.55],
    ])
      g(
        new TorusGeometry(0.95, 0.2, 5, 14),
        f,
        transform(v, 1.1, y, Math.PI / 2, 0, 0)
      )
    g(sphere(1, 14, 10), u, transform(0, 7, 0, 0, 0, 0.08, 2.9, 2.1, 1.9))
    g(
      new TorusGeometry(2.55, 0.32, 5, 18),
      f,
      transform(0, 8.3, 0, Math.PI / 2, 0, 0.08)
    )
    for (const v of [-1, 1])
      g(
        new TorusGeometry(1.1, 0.24, 5, 14, Math.PI),
        d,
        transform(v * 1.9, 7.2, 1.2, 0, v * 0.5, Math.PI)
      )
    g(box(0.9, 3.4, 0.4), d, transform(-0.6, 6.2, 1.9, 0.12, 0, 0.1))
    g(box(0.7, 2.8, 0.4), d, transform(0.5, 6, 1.85, 0.12, 0, -0.08))
    g(cylinder(1.75, 1.45, 2.4, 14), u, transform(0.1, 9.6, 0, 0, 0, -0.05))
    g(sphere(1, 14, 10), u, transform(0.2, 12.4, 0, 0, 0, -0.07, 3, 2.5, 1.95))
    for (const v of [-1, 1])
      g(sphere(1.25, 10, 8), u, transform(0.2 + v * 3, 13.9 - v * 0.2, 0))
    g(
      new TorusGeometry(1.55, 0.2, 5, 18),
      f,
      transform(0.25, 13.7, 0.75, Math.PI / 2 - 0.45, 0, 0)
    )
    g(
      new TorusGeometry(2.1, 0.18, 5, 18),
      f,
      transform(0.25, 13, 1, Math.PI / 2 - 0.55, 0, 0)
    )
    g(box(0.35, 6.4, 0.3), d, transform(0.2, 12, 1.85, 0, 0, 0.62))
    g(cylinder(0.85, 0.95, 1.4, 10), u, transform(0.3, 15.5, 0))
    g(sphere(1.75, 16, 12), u, transform(0.35, 17.5, 0, 0, 0, 0.06, 1, 1.12, 1))
    for (const v of [-1, 1])
      g(
        new TorusGeometry(0.55, 0.17, 5, 12),
        f,
        transform(0.35 + v * 1.8, 16.6, 0, 0, Math.PI / 2, 0)
      )
    g(box(1.5, 0.26, 0.3), d, transform(0.35, 16.9, 1.72))
    for (let v = 0; v < 6; v++) {
      const y = 1.75 - v * 0.24
      const m = 19.3 + v * 0.95
      g(
        cylinder(y - 0.12, y, 0.95, 14),
        v % 2 ? d : u,
        transform(0.45 + v * 0.02, m, 0, 0, 0, 0.06)
      )
      g(
        new TorusGeometry(y - 0.05, 0.12, 4, 16),
        f,
        transform(0.45 + v * 0.02, m - 0.45, 0, Math.PI / 2, 0, 0.06)
      )
    }
    g(sphere(0.75, 10, 8), u, transform(0.6, 25.4, 0))
    addFinial(c, 0.6, l + 4.2 + 25.9, 0, 1.2, f)
    for (const v of [-1, 1])
      g(cone(0.5, 1.6, 6), d, transform(0.4 + v * 1.6, 19.6, 0, 0, 0, -v * 0.5))
    g(
      cylinder(1.82, 1.82, 0.9, 20),
      '#1f1a15',
      transform(0.35, 17.9, 0, 0, 0, 0.06)
    )
    g(
      box(0.45, 2.6, 0.22),
      '#1f1a15',
      transform(-0.2, 16.8, -1.85, -0.4, 0, 0.15)
    )
    g(box(0.45, 2.2, 0.22), '#1f1a15', transform(0.8, 17, -1.85, -0.5, 0, -0.1))
    g(
      cylinder(0.75, 0.85, 3.6, 10),
      u,
      transform(-3.6, 12.3, 0.4, 0.2, 0, 0.25)
    )
    g(
      new TorusGeometry(0.86, 0.18, 4, 12),
      f,
      transform(-3.75, 12.9, 0.35, Math.PI / 2, 0, 0.25)
    )
    g(cylinder(0.6, 0.72, 3.4, 10), u, transform(-3.9, 10.9, 2.1, 1.25, 0, 0))
    g(
      cylinder(3, 3, 0.5, 24),
      '#1f1a15',
      transform(-4.3, 11.6, 3.9, Math.PI / 2 - 0.15, 0, 0)
    )
    for (let v = 0; v < 4; v++) {
      const y = (v / 4) * tau + 0.4
      g(
        sphere(0.32, 6, 4),
        '#3a332b',
        transform(-4.3 + Math.cos(y) * 1.3, 11.6 + Math.sin(y) * 1.3, 4.2)
      )
    }
    g(
      new TorusGeometry(2.8, 0.14, 4, 24),
      '#3a332b',
      transform(-4.3, 11.6, 4.18, -0.15, 0, 0)
    )
    g(cylinder(0.72, 0.85, 3.8, 10), u, transform(3.95, 11.8, 0.2, 0, 0, -0.12))
    g(
      new TorusGeometry(0.86, 0.18, 4, 12),
      f,
      transform(4.05, 12.6, 0.2, Math.PI / 2, 0, -0.12)
    )
    g(cylinder(0.62, 0.68, 3.2, 10), u, transform(4.25, 8.6, 0.4, 0, 0, -0.05))
    g(cylinder(0.38, 0.4, 5.6, 8), d, transform(4.5, 4.1, 0.6))
    g(sphere(1.55, 10, 8), u, transform(4.5, 0.9, 0.6, 0, 0, 0, 1, 1.2, 1))
    for (let v = 0; v < 3; v++)
      g(
        new TorusGeometry(1.5, 0.14, 4, 14),
        f,
        transform(4.5, 0.4 + v * 0.6, 0.6, Math.PI / 2, 0, 0)
      )
    g(sphere(0.55, 8, 6), u, transform(4.45, 7.1, 0.6))
    r.add(buildModel(c, { hatch: 1.1 }))
    r.rotation.y = -0.4
    for (let v = 0; v < 5; v++) {
      const y = 640 + v * 9
      const m = 958 + (v % 2) * 4
      if (groundHeight(y, m) < 0.5) continue
      e.people.add({
        p: groundPoint(y, m),
        rot: Math.PI * 0.75,
        tunic: '#2a241e',
        scale: 1,
      })
    }
  }
  {
    for (let r = 0; r < 26; r++) {
      const a = r / 25
      const c = 900 + -94 * a + Math.sin(a * 5) * 4
      const l = 870 + -10 * a
      const u = Math.atan2(-10, -94)
      const d = Math.max(groundHeight(c, l), 0.4)
      const f = buildModel(
        [
          [box(3.6, 0.22, 2), colors.wood, transform(0, 1.2, 0)],
          [
            cylinder(0.1, 0.1, 1.6, 4),
            colors.woodDark,
            transform(1.4, 0.5, 0.8),
          ],
          [
            cylinder(0.1, 0.1, 1.6, 4),
            colors.woodDark,
            transform(1.4, 0.5, -0.8),
          ],
        ],
        { hatch: 0.6 }
      )
      f.position.set(worldX(c), d, worldZ(l))
      f.rotation.y = -u + (i() - 0.5) * 0.08
      t.add(f)
    }
    const s = 900
    const o = 884
    for (let r = 0; r < 3; r++)
      for (let a = 0; a < 9; a++) {
        const c = s + a * 1.5 - 6
        const l = o + r * 2.2
        e.people.add({
          p: new Vector3(
            worldX(c),
            Math.max(groundHeight(c, l), 0.6),
            worldZ(l)
          ),
          rot: Math.PI,
          tunic: colors.paper,
          spear: r > 0,
          shield: '#1f1a15',
        })
      }
  }
  {
    const s = world.icons.filter((p) => p.kind === 'mill')
    const [o, r] = [s[0], s[2]]
    const a = o.x - 22
    const c = o.y + 8
    const l = []
    for (let p = 0; p < 16; p++) {
      const E = i() * tau
      const x = i() * 2.4
      l.push([
        box(2.2, 0.22, 0.5),
        '#efe3c6',
        transform(
          Math.cos(E) * x,
          0.3 + Math.floor(p / 6) * 0.35,
          Math.sin(E) * x,
          0,
          i() * 3,
          (i() - 0.5) * 0.4
        ),
      ])
      if (p % 4 === 0)
        l.push([
          box(0.08, 0.26, 0.54),
          colors.red,
          transform(
            Math.cos(E) * x,
            0.3 + Math.floor(p / 6) * 0.35,
            Math.sin(E) * x,
            0,
            i() * 3,
            0
          ),
        ])
    }
    const u = buildModel(l, { hatch: 0.7 })
    u.position.copy(groundPoint(a, c))
    t.add(u)
    e.puffs.emitter(groundPoint(a, c, 1.2), {
      kind: 1,
      size: 1.4,
      rate: 12,
      life: 0.7,
      rise: 2.2,
      spread: 1.6,
      drift: new Vector3(),
    })
    e.puffs.emitter(groundPoint(a, c, 3), {
      size: 2.6,
      rate: 1.8,
      life: 7,
      rise: 2,
    })
    e.people.add({ p: groundPoint(a + 3, c - 2), rot: 2.4, tunic: '#7a6a57' })
    const d = r.x + 26
    const f = r.y - 14
    const { g, gh: v } = linePart(t, d, f)
    const y = []
    addPavilion(y, transform(0, v(0, 0), 0, 0, 0.3, 0), {
      w: 11,
      d: 7,
      h: 3.8,
      cols: 5,
      rows: 3,
    })
    const m = transform(0, v(0, 0), 0, 0, 0.3, 0)
    for (let p = 0; p < 4; p++)
      for (let E = 0; E < 4; E++)
        y.push([
          box(1.6, 0.06, 0.4),
          '#fbf7ec',
          m.clone().multiply(transform(-3.6 + p * 2.4, 1 + E * 0.06, 5.6)),
        ])
    for (let p = 0; p < 3; p++)
      y.push([
        box(0.08, 0.3, 0.44),
        colors.red,
        m.clone().multiply(transform(-3.6 + p * 2.4, 1.1, 5.6)),
      ])
    y.push([
      box(2.6, 1.1, 1.8),
      colors.wood,
      m.clone().multiply(transform(7.5, 0.8, 2)),
    ])
    for (let p = 0; p < 6; p++)
      y.push([
        box(2.2, 0.08, 0.5),
        '#fbf7ec',
        m.clone().multiply(transform(7.5, 1.4 + p * 0.09, 2)),
      ])
    g.add(buildModel(y))
    for (let p = 0; p < 4; p++)
      e.people.add({
        p: groundPoint(d - 3 + p * 2, f + 0.5).setY(
          g.position.y + v(0, 0) + 0.8
        ),
        rot: Math.PI - 0.3,
        tunic: colors.paper,
        scale: 0.85,
      })
  }
  {
    const s = world.rivers.millrace
    let o = 0
    let r = 1e9
    s.forEach((E, x) => {
      const M = Math.hypot(E[0] - 1168, E[1] - 648)
      if (M < r) {
        r = M
        o = x
      }
    })
    const a = s[o]
    const c = s[Math.min(s.length - 1, o + 3)]
    const l = Math.atan2(c[1] - a[1], c[0] - a[0])
    const u = -Math.sin(l)
    const d = Math.cos(l)
    const f = []
    const g = a[0] + u * (a[3] + 1.5)
    const v = a[1] + d * (a[3] + 1.5)
    const y = Math.max(a[2], 0) + 0.15
    const m = new Group()
    m.position.set(worldX(g), y, worldZ(v))
    m.rotation.y = -l
    t.add(m)
    for (let E = 0; E < 4; E++)
      f.push([
        box(16, 0.5 + E * 0.5, 1.2),
        E % 2 ? colors.stone : colors.stone2,
        transform(0, (0.5 + E * 0.5) / 2 - 0.2, 0.6 + E * 1.2),
      ])
    for (let E = 0; E < 5; E++)
      f.push([
        box(1.3, 0.5, 0.9),
        colors.granite2,
        transform(-6 + E * 3, 0.1, -0.4, 0.25, 0, 0),
      ])
    const p = [
      colors.red,
      colors.paper,
      '#e9dcbb',
      colors.ink,
      colors.red,
      '#cfc4ad',
      colors.paper,
      colors.red,
    ]
    for (let E = 0; E < 3; E++) {
      const x = 7 + E * 2.6
      const M = groundHeight(g + u * x, v + d * x) - y
      f.push([
        cylinder(0.08, 0.08, 3, 4),
        colors.woodDark,
        transform(-8, M + 1.5, x),
      ])
      f.push([
        cylinder(0.08, 0.08, 3, 4),
        colors.woodDark,
        transform(8, M + 1.5, x),
      ])
      f.push([box(16, 0.04, 0.04), colors.ink, transform(0, M + 2.9, x)])
      for (let R = 0; R < 7; R++)
        f.push([
          box(1.7, 1.9 + (R % 3) * 0.4, 0.04),
          p[(R + E * 3) % p.length],
          transform(
            -6.6 + R * 2.2,
            M + 1.95 - (R % 3) * 0.2,
            x,
            0,
            0,
            R % 2 ? 0.03 : -0.03
          ),
        ])
    }
    m.add(buildModel(f, { hatch: 0.4 }))
    for (let E = 0; E < 5; E++) {
      const x = -6 + E * 3
      const M = g + Math.cos(l) * x + u * 0.6
      const R = v + Math.sin(l) * x + d * 0.6
      const P = e.people.add({
        p: new Vector3(worldX(M), y + 0.2, worldZ(R)),
        rot: -l + Math.PI,
        tunic: E % 2 ? colors.paper : '#7a6a57',
        scale: 0.92,
      })
      e.anim.push((S, F) => {
        P.bob = Math.max(0, Math.sin(F * 5 + E * 1.3)) * 0.22
        e.people.write(P)
      })
    }
  }
  {
    const s = (M) => {
      for (let R = 760; R > 520; R -= 0.5) if (shoreDistance(R, M) < 3) return R
      return 640
    }
    const r = s(618) + 20
    const { g: a, gh: c } = linePart(t, r, 618)
    const l = []
    let u = -1e9
    for (let M = -2; M <= 2; M++)
      for (let R = -2; R <= 2; R++) u = Math.max(u, c(M * 6.5, R * 4))
    l.push([box(30, 4, 19), colors.stone2, transform(0, u - 1.6, 0)])
    const d = 24
    const f = (22 * Math.PI) / 180
    const g = d * Math.tan(f)
    l.push([box(d + 4, 1.4, 17), colors.stone2, transform(0, u + 0.2, 0)])
    const v = new Shape([
      new Vector2(-d / 2, 0),
      new Vector2(d / 2, 0),
      new Vector2(d / 2, g),
    ])
    l.push([
      new ExtrudeGeometry(v, { depth: 2.4, bevelEnabled: false }),
      colors.stone,
      transform(0, u + 0.9, -1.2),
    ])
    for (let M = 0; M < 18; M++) {
      const R = (M + 0.5) / 18
      const P = -d / 2 + R * d
      l.push([
        box(d / 18 + 0.05, 0.24, 2.5),
        colors.stone2,
        transform(P, u + 0.9 + R * g + 0.06, 0),
      ])
    }
    l.push([
      box(0.7, g + 1, 3),
      colors.stone2,
      transform(d / 2 - 0.35, u + 0.9 + g / 2, 0),
    ])
    addSpire(l, transform(d / 2 - 0.35, u + 0.9 + g, 0), {
      r: 1.1,
      h: 1.5,
      color: colors.stone,
      crown: colors.roofDark,
    })
    const y = 0.62
    const m = -d / 2 + y * d
    const p = u + 0.9 + y * g
    const E = (y * g) / Math.cos(f) - 0.6
    for (const M of [-1, 1])
      for (let R = 0; R <= 14; R++) {
        const P = (R / 14) * (Math.PI / 2)
        const S = m + Math.cos(P) * E * Math.sin(f)
        const F = p - Math.cos(P) * E * Math.cos(f)
        const T = M * (1.3 + Math.sin(P) * E)
        l.push([box(1.6, 0.5, 1.15), colors.stone, transform(S, F, T, 0, 0, f)])
        if (R % 2 === 0)
          l.push([
            box(1.62, 0.06, 0.12),
            colors.ink,
            transform(S, F + 0.27, T, 0, 0, f),
          ])
        l.push([
          box(1.3, Math.max(0.2, F - u - 0.6), 1),
          colors.stone2,
          transform(S, (F + u) / 2 + 0.2, T),
        ])
      }
    a.add(buildModel(l, { hatch: 0.8 }))
    a.rotation.y = 0.15
    const x = []
    for (let M = 0; M < 5; M++) {
      const R = 588 + M * 26
      const P = s(R) + 7
      const S = buildModel(
        [
          [box(1.7, 3.4, 0.6), colors.stone2, transform(0, 1.3, 0)],
          [
            sphere(0.85, 8, 4, 0, tau, 0, Math.PI / 2),
            colors.stone2,
            transform(0, 3, 0, 0, 0, 0, 1, 0.55, 0.36),
          ],
        ],
        { hatch: 0.9 }
      )
      S.position.copy(groundPoint(P, R))
      S.rotation.y = Math.PI / 2 + (i() - 0.5) * 0.4
      t.add(S)
      const F = buildModel(
        [
          [box(0.36, 0.8, 0.12), colors.ink, transform(0.05, 2.3, 0.33)],
          [sphere(0.17, 6, 4), colors.ink, transform(0.05, 2.9, 0.33)],
          [
            box(0.12, 0.7, 0.1),
            colors.ink,
            transform(0.42, 2.85, 0.33, 0, 0, -0.5),
          ],
          [
            box(0.07, 0.9, 0.1),
            colors.ink,
            transform(0.62, 3.35, 0.33, 0, 0, -0.2),
          ],
          [
            cylinder(0.28, 0.28, 0.08, 10),
            colors.ink,
            transform(-0.32, 2.3, 0.35, Math.PI / 2, 0, 0),
          ],
          [
            box(0.12, 0.6, 0.1),
            colors.ink,
            transform(-0.05, 1.65, 0.33, 0, 0, 0.2),
          ],
          [
            box(0.12, 0.6, 0.1),
            colors.ink,
            transform(0.2, 1.65, 0.33, 0, 0, -0.2),
          ],
          [box(1.2, 0.1, 0.1), colors.ink, transform(0, 1.1, 0.33)],
          [box(0.9, 0.1, 0.1), colors.ink, transform(0, 0.75, 0.33)],
          [box(1.1, 0.1, 0.1), colors.ink, transform(0, 0.4, 0.33)],
        ],
        { hatch: 0, shadow: false }
      )
      S.add(F)
      x.push({ ins: F, k: M })
    }
    const period = tidePeriod()
    e.anim.push((M, R) => {
      const P = (R / period) % 1
      for (const { ins: S, k: F } of x) {
        const T = MathUtils.smoothstep(P, 0.55 + F * 0.05, 0.7 + F * 0.05)
        S.scale.set(1 - T, 1, 1)
        S.visible = T < 0.99
      }
    })
  }
  {
    const r = groundHeight(706, 508)
    const a = new IcosahedronGeometry(1, 2)
    const c = a.attributes.position
    const l = seededRandom(17)
    const u = new Map()
    for (let g = 0; g < c.count; g++) {
      const v = `${c.getX(g).toFixed(3)},${c.getY(g).toFixed(3)},${c.getZ(g).toFixed(3)}`
      if (!u.has(v)) u.set(v, 1 + (l() - 0.5) * 0.12)
      const y = u.get(v)
      c.setXYZ(g, c.getX(g) * y, c.getY(g) * y, c.getZ(g) * y)
    }
    a.computeVertexNormals()
    const d = [
      [a, colors.granite2, transform(0, 6.1, 0, 0.2, 0.4, 0.1, 6.4, 5.8, 5.6)],
      [box(9, 1.6, 7), colors.granite, transform(0.5, 0.2, 0, 0, 0.3, -0.12)],
      [
        new IcosahedronGeometry(1.8, 1),
        colors.granite,
        transform(-5.5, 0.9, 2.5, 0, 0, 0, 1, 0.6, 1),
      ],
    ]
    const f = buildModel(d, { hatch: 1.1 })
    f.position.set(worldX(706), r - 0.4, worldZ(508))
    f.rotation.y = 0.6
    t.add(f)
    e.people.add({
      p: groundPoint(700, 515),
      rot: 1.2,
      tunic: colors.paper,
      scale: 0.95,
    })
  }
  {
    const r = new Group()
    r.position.copy(groundPoint(1062, 596))
    t.add(r)
    const a = [
      [box(1.6, 0.6, 1.6), colors.stone2, transform(0, 0.3, 0)],
      [box(0.7, 7, 0.7), colors.granite, transform(0, 3.9, 0)],
    ]
    for (const c of [1.4, 4.2])
      a.push([box(0.9, 0.4, 0.9), colors.stone2, transform(0, c, 0)])
    addFinial(a, 0, 7.4, 0, 0.8, colors.gold)
    world.regions
      .filter((c) => c.id !== 'bluethroat')
      .forEach((c, l) => {
        const [u, d] = c.anchor
        const f = Math.atan2(d - 596, u - 1062)
        a.push([
          box(2.8, 0.42, 0.12),
          l % 2 ? colors.canvas : colors.red,
          transform(
            Math.cos(f) * 1.4,
            6.6 - l * 0.55,
            Math.sin(f) * 1.4,
            0,
            -f,
            0
          ),
        ])
      })
    r.add(buildModel(a, { hatch: 0.5 }))
  }
  {
    for (let l = 0; l < 18; l++) {
      const u = 1768 + l * 9
      const d = 572 + Math.sin(l * 0.45) * 6
      const f = groundPoint(u, d)
      const g = buildModel(
        [[cylinder(0.12, 0.12, 3.2, 4), colors.woodDark, transform(0, 1.6, 0)]],
        { hatch: 0, shadow: false }
      )
      g.position.copy(f)
      t.add(g)
      if (l % 2 === 0)
        e.flags.add(f.clone().add(new Vector3(0, 3.1, 0)), 0.2, 0.9, colors.red)
    }
    e.people.add({ p: groundPoint(1790, 578), rot: 0.2, tunic: '#7a6a57' })
    const s = buildModel(
      [
        [cylinder(0.06, 0.06, 4.2, 4), '#efe5cc', transform(0, 2.1, 0)],
        [box(0.3, 0.6, 0.1), colors.red, transform(0, 3.8, 0)],
      ],
      { hatch: 0 }
    )
    s.position.copy(groundPoint(1812, 566))
    t.add(s)
    e.people.add({
      p: groundPoint(1812.6, 566.4),
      rot: 2.9,
      tunic: colors.paper,
    })
    const o = world.roads.gate
    const r = [
      ...cart({ hood: false, load: 'stone' }),
      ...animalModel('bullock'),
    ]
    const a = [0.2, 0.55].map((l) => {
      const u = buildModel(r, { hatch: 0.9 })
      t.add(u)
      return { m: u, u0: l }
    })
    const c = o.length - 1
    e.anim.push((l, u) => {
      for (const d of a) {
        const f = ((u * 0.006 + d.u0) % 1) * 0.92 * c
        const g = Math.floor(f)
        const v = f - g
        const [y, m] = o[g]
        const [p, E] = o[Math.min(c, g + 1)]
        const x = y + (p - y) * v
        const M = m + (E - m) * v
        d.m.position.copy(groundPoint(x, M + 3.2))
        d.m.rotation.y = -Math.atan2(E - m, p - y)
      }
    })
  }
}
export { buildMetaphors }
