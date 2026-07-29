/**
 * Deterministic PRNG (mulberry32) + helpers. Every generated dataset in
 * this package is seeded, so a corpus is reproducible byte-for-byte and a
 * failure names the seed that produced it.
 */
export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function uniform(rng: Rng, min: number, max: number): number {
  return min + (max - min) * rng();
}

export function int(rng: Rng, min: number, max: number): number {
  return Math.floor(uniform(rng, min, max + 1));
}

export function pick<Item>(rng: Rng, items: readonly Item[]): Item {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

/** Standard normal via Box-Muller (two rng draws per call). */
export function normal(rng: Rng): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Log-normal multiplicative noise with median 1. */
export function logNormalNoise(rng: Rng, sigma: number): number {
  return Math.exp(sigma * normal(rng));
}
