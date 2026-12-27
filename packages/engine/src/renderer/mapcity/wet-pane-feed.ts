import type { ToonWetGround } from "../../npr/toon-wet-ground";
import { MAX_WET_PANES, type WetPane } from "../../npr/wet-panes";

/** The eye moves this far (m), or turns past this cosine, before the panes are picked again. */
const REPICK = { far: 0.1, turn: 0.9995 } as const;

/** Panes farther than this (m) mirror nothing; the last ones chosen fade over so many metres. */
const REACH = 45;
const FADE = 5;
/** A pane is looked at when it lies within this cosine of the way the eye looks, more by its own width: what it is mirrored in lies before it. */
const SEEN = 0.35;

/** The panes the street before the eye mirrors: the nearest of those it looks at, each weighed down to nothing where the choice ends. */
export const pickPanes = (panes: readonly WetPane[], eye: { readonly x: number; readonly z: number }, way: { readonly x: number; readonly z: number } | null, slots: number): { readonly pane: WetPane; readonly weight: number }[] => {
  const near = panes.flatMap((pane) => {
    const [dx, dz] = [pane.x - eye.x, pane.z - eye.z];
    const d = Math.hypot(dx, dz);
    // Its wall looks away: it is mirrored nowhere the eye sees.
    if (d > REACH || dx * pane.nx + dz * pane.nz >= 0) return [];
    return way && dx * way.x + dz * way.z + pane.half < SEEN * d ? [] : [{ pane, d }];
  });
  near.sort((a, b) => a.d - b.d || a.pane.x - b.pane.x || a.pane.z - b.pane.z);
  const edge = Math.min(near[slots]?.d ?? REACH, REACH);
  return near.slice(0, slots).map(({ pane, d }) => ({ pane, weight: Math.min(1, (edge - d) / FADE) }));
};

/**
 * Feeds a phone's wet street with the lit panes near the eye (`npr/wet-panes.ts`, ADR-0143 P1c).
 */
export class WetPaneFeed {
  private at: { readonly x: number; readonly z: number; readonly fx: number; readonly fz: number; readonly of: number } | null = null;

  constructor(private readonly wet: ToonWetGround) {}

  aim(eye: { readonly x: number; readonly z: number }, forward: { readonly x: number; readonly z: number } | null): void {
    const { at, wet } = this;
    const len = forward ? Math.hypot(forward.x, forward.z) || 1 : 1;
    const [fx, fz] = forward ? [forward.x / len, forward.z / len] : [0, 0];
    if (at && at.of === wet.panesGiven && Math.hypot(eye.x - at.x, eye.z - at.z) < REPICK.far && fx * at.fx + fz * at.fz > REPICK.turn) return;
    this.at = { x: eye.x, z: eye.z, fx, fz, of: wet.panesGiven };
    wet.showPanes(pickPanes(wet.panes(), eye, forward ? { x: fx, z: fz } : null, MAX_WET_PANES));
  }
}
