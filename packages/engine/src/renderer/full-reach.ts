import type { CharacterRig } from "./character-rig";
import { dropShown } from "./clips/full-pose";

/*
 * Who shows every bone of its clips (G-2252, ADR-0145): the followed figure always, the grown ones about it as far as the
 * difference is seen, the nearest first, for each costs as much again as its clips did. It comes and goes over a while, so
 * nothing jumps, and never in the middle of a roll, a fall or a blow, which are laid another way with it.
 */

/** Those who may, and how far each has it: 1 wholly, 0 not at all, and down to `OFF` while its feet let go of the last of it. */
const levels = new WeakMap<CharacterRig, number>();
/** Past `REACH` (m, as the hip's view sees it) it is not seen; nearer than `BACK` it comes back. */
export const REACH = 18;
const BACK = 16.5;
/** At most so many beside the followed one move by it at once. */
export const MOST = 6;
/** It comes and goes so fast (of the way a second). */
const EASE = 2.5;
const OFF = -1;
/** One slower than this only stands (m/s) and takes no one's place. */
const MOVES = 0.2;

/** A grown figure's model is put on: it may show every bone. `heroine`: hers, which the clips were fitted to. */
export const mayFull = (rig: CharacterRig, heroine: boolean): void => {
  rig.full = true;
  if (!heroine) rig.fullClears = true;
  levels.set(rig, 1);
};
/** The model is off again. */
export const noFull = (rig: CharacterRig): void => {
  levels.delete(rig);
  delete rig.full;
  delete rig.fullShare;
  delete rig.fullClears;
};

/** One of the frame's figures: how far off it is (m, as the hip's view sees it) and how fast it goes. */
export interface Near {
  readonly rig: CharacterRig;
  readonly off: number;
  readonly speed: number;
}

/** In the middle of what is laid another way with every bone. */
const held = (rig: CharacterRig): boolean => rig.roll !== null || rig.swing !== null || rig.knockedAt !== undefined || rig.stagger > 0 || (rig.knockout > 0 && rig.knockout < 1);
const has = (rig: CharacterRig): boolean => (levels.get(rig) ?? 0) > 0;

/** The frame's figures but the followed one: each goes on towards having every bone or not. */
export const reachFull = (all: readonly Near[], dt: number): void => {
  const near = all.filter(({ rig, off }) => levels.has(rig) && off < (has(rig) ? REACH : BACK));
  const moving = near.filter(({ rig, speed }) => speed > MOVES || held(rig));
  // One that has it goes before another as near, or two abreast would take it from each other.
  if (moving.length > MOST) moving.sort((a, b) => a.off - b.off - (has(a.rig) ? 1 : 0) + (has(b.rig) ? 1 : 0));
  const gets = new Set([...moving.slice(0, MOST), ...near.filter((n) => !moving.includes(n))].map((n) => n.rig));
  for (const { rig } of all) {
    const was = levels.get(rig);
    if (was === undefined || held(rig)) continue;
    const now = gets.has(rig) ? Math.min(1, Math.max(0, was) + EASE * dt) : Math.max(OFF, was - EASE * dt);
    levels.set(rig, now);
    rig.fullShare = Math.max(0, now);
    if (now > OFF) {
      if (was <= OFF) rig.full = true;
    } else if (rig.full) {
      rig.full = false;
      dropShown(rig);
    }
  }
};
