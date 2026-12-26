import { CatmullRomCurve3, Vector3 } from 'three'
import { world, roadHeight, worldX, worldZ } from './world'

// One clock drives the whole simulation, independent of camera and UI time.
// Speeds below are ratios to a pedestrian's world units per simulated second.
export const simulationRate = 1
const walkingPace = 1.6
export const speed = {
  walk: walkingPace,
  courier: walkingPace * 1.18,
  cart: walkingPace * 1.2,
  oxCart: walkingPace * 0.78,
  boat: walkingPace * 0.85,
  merchant: walkingPace * 1.45,
  harborTrader: walkingPace * 2.1,
  patrol: walkingPace * 1.6,
  serpent: walkingPace * 1.1,
  eagle: walkingPace * 6,
}

export function path(points) {
  const curve = new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, 0, z))
  )
  // Align distance samples with spline knots even at sharp corners.
  const segments = points.length - 1
  curve.arcLengthDivisions = segments * Math.max(6, Math.ceil(160 / segments))
  return curve
}

// Integrate a linear acceleration ramp at each end. Short journeys have
// a triangular profile, so even the shortest leg never exceeds its cap.
export function journey(length, limit, ramp = 1) {
  const peak = Math.min(limit, Math.sqrt((length * limit) / ramp))
  const rise = (ramp * peak) / limit
  const duration = length / peak + rise
  function fraction(time) {
    if (time <= 0) return 0
    if (time >= duration) return 1
    const edge = Math.min(time, duration - time)
    if (edge >= rise) return ((time - rise / 2) * peak) / length
    const eased = (edge * edge * peak) / (2 * rise * length)
    return time < rise ? eased : 1 - eased
  }
  return { duration, fraction }
}

export function shuttle(length, limit, pause, phase, ramp = 1) {
  const { duration, fraction } = journey(length, limit, ramp)
  const leg = duration + pause
  return (time) => {
    const t = (time + 2 * leg * phase) % (2 * leg)
    const back = t >= leg
    const f = fraction(t % leg)
    return { u: back ? 1 - f : f, back, resting: t % leg >= duration }
  }
}

export function pedestrian(context, route, tunic, rng) {
  const walk = shuttle(
    route.getLength(),
    speed.walk * (0.82 + 0.28 * rng()),
    2 + 7 * rng(),
    rng()
  )
  const pt = new Vector3(),
    dir = new Vector3()
  const actor = context.people.add({ p: pt, tunic })
  const phase = rng() * 6
  function step(_, time, distance) {
    if (distance > 1000) return
    const { u, back, resting } = walk(time)
    route.getPointAt(u, pt)
    route.getTangentAt(u, dir)
    const drift = 0.45 * Math.sin(u * 14 + phase)
    const x = pt.x + Math.cos(phase) * drift,
      z = pt.z + Math.sin(phase) * drift
    actor.p.set(worldX(x), roadHeight(x, z) + 0.22, worldZ(z))
    actor.rot = Math.atan2(dir.x, dir.z) + (back ? Math.PI : 0)
    actor.bob = resting ? 0 : Math.abs(Math.sin(time * 6 + phase)) * 0.13
    context.people.write(actor)
  }
  step(0, 0, 0)
  context.anim.push(step)
}

// The beach walker, fading trail and erased markings share a tide cycle.
export function tidePeriod() {
  return path(world.footprints).getLength() / (speed.walk * 0.625)
}
