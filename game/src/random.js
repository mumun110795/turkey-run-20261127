// A tiny seeded random generator (mulberry32). A run with the same seed always plays the
// same, which the screenshot scenes rely on: they steer a real run and must land on the
// same frame every time.

export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** An integer in [min, max], both ends included. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
    /** One item of a non-empty array. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
  };
}

/** A stable 0..1 hash of an integer, for scenery that must not swim as the camera moves. */
export function hash01(n) {
  let x = (n >>> 0) * 2654435761;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}
