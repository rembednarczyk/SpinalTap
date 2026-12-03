/** FNV-1a of a string, for a fixed choice from a content key: the same thing whatever its entity's id. */
export const keyHash = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
};
