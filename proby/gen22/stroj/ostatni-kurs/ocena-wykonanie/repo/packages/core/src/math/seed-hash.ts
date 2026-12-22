/**
 * A well-mixed hash of a seed and a salt (a murmur3-style finaliser): the same seed always gives the same
 * number. The renderer picks a model by it (`propHash`, the same function), and the simulation the body of
 * a car of a drawn kind by its tint seed (`bodyOf`), so a car's body and its look go by one hash.
 */
export const seedHash = (seed: number, salt = 0): number => {
  let h = Math.imul((seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
