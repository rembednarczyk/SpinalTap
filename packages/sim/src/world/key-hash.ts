/** FNV-1a of a string, for a fixed choice from a content key: the same thing whatever its entity's id. */
export const keyHash = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
};

/**
 * `keyHash` through MurmurHash3's finalizer (fmix32), so every bit of it depends on every character:
 * FNV-1a's top bits barely feel the last one, and keys of one group differ only there (G-1063).
 */
export const keyMix = (s: string): number => {
  let h = keyHash(s);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
