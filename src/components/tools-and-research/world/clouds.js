import { uniforms } from './materials'
import { MathUtils } from 'three'
function createClouds() {
  let elapsed =
    new URLSearchParams(location.search).get('still') !== null ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 99
      : 0
  const mist = uniforms.uMist.value
  const apply = (o) => {
    const r = 1 - MathUtils.smootherstep(elapsed, 0.7, 5.2)
    mist.set(r, o * 5.5, o * 2.2, o)
  }
  apply(0)
  return {
    update(o, r) {
      elapsed += o
      apply(r)
    },
    replay() {
      elapsed = 0
    },
  }
}
export { createClouds }
