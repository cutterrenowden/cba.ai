/**
 * Deterministic optimistic/expected/pessimistic arithmetic.
 *
 * Component-wise operations are a documented approximation (no correlation
 * model). Engine interfaces take Triplets so a sampling (Monte Carlo)
 * estimator can replace this later without contract changes, once real
 * historical distributions exist.
 */
import type { Triplet } from "@cba/contracts";

export const T = {
  zero(): Triplet {
    return { optimistic: 0, expected: 0, pessimistic: 0 };
  },

  /** Widen a point estimate by an uncertainty multiplier (>= 1). */
  fromNumber(value: number, uncertaintyMultiplier = 1): Triplet {
    if (uncertaintyMultiplier < 1) {
      throw new Error("uncertaintyMultiplier must be >= 1");
    }
    return {
      optimistic: value / uncertaintyMultiplier,
      expected: value,
      pessimistic: value * uncertaintyMultiplier,
    };
  },

  add(a: Triplet, b: Triplet): Triplet {
    return {
      optimistic: a.optimistic + b.optimistic,
      expected: a.expected + b.expected,
      pessimistic: a.pessimistic + b.pessimistic,
    };
  },

  sum(items: Triplet[]): Triplet {
    return items.reduce((acc, t) => T.add(acc, t), T.zero());
  },

  scale(t: Triplet, k: number): Triplet {
    if (k < 0) throw new Error("scale factor must be >= 0");
    return {
      optimistic: t.optimistic * k,
      expected: t.expected * k,
      pessimistic: t.pessimistic * k,
    };
  },

  /** Component-wise product (both triplets non-negative). */
  mul(a: Triplet, b: Triplet): Triplet {
    return {
      optimistic: a.optimistic * b.optimistic,
      expected: a.expected * b.expected,
      pessimistic: a.pessimistic * b.pessimistic,
    };
  },

  max(a: Triplet, b: Triplet): Triplet {
    return {
      optimistic: Math.max(a.optimistic, b.optimistic),
      expected: Math.max(a.expected, b.expected),
      pessimistic: Math.max(a.pessimistic, b.pessimistic),
    };
  },

  round(t: Triplet, decimals = 2): Triplet {
    const f = 10 ** decimals;
    return {
      optimistic: Math.round(t.optimistic * f) / f,
      expected: Math.round(t.expected * f) / f,
      pessimistic: Math.round(t.pessimistic * f) / f,
    };
  },

  isValid(t: Triplet): boolean {
    return t.optimistic <= t.expected && t.expected <= t.pessimistic;
  },
};
