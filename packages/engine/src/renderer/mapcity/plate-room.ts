import type { FacadeFrame, Wall } from "./facade-frame";

/** How far off a wall a neon of the game's still covers what is flat on it (m): RAMEN hangs over half a metre out. */
const REACH = 1;
/** The least share of a board, along the wall and up it, a neon covers for the board to go. */
const COVERED = { along: 0.5, up: 0.5 } as const;

/** Does a neon the game hangs before this wall (`plates`) cover most of `u0..u1` (m along it) by `y0..y1` (world)? */
export const platesOver = (f: FacadeFrame, w: Wall, u0: number, u1: number, y0: number, y1: number): boolean => {
  const [dx, dz] = [(w.b.x - w.a.x) / w.length, (w.b.z - w.a.z) / w.length];
  const u = (p: { readonly x: number; readonly z: number }): number => (p.x - w.a.x) * dx + (p.z - w.a.z) * dz;
  const out = (p: { readonly x: number; readonly z: number }): number => (p.x - w.a.x) * w.nx + (p.z - w.a.z) * w.nz;
  return (f.b.plates ?? []).some((p) => {
    if (Math.min(out(p.a), out(p.b)) > REACH || Math.max(out(p.a), out(p.b)) < -0.06) return false;
    const along = Math.min(u1, Math.max(u(p.a), u(p.b))) - Math.max(u0, Math.min(u(p.a), u(p.b)));
    return along > COVERED.along * (u1 - u0) && Math.min(y1, p.top) - Math.max(y0, p.bottom) > COVERED.up * (y1 - y0);
  });
};
