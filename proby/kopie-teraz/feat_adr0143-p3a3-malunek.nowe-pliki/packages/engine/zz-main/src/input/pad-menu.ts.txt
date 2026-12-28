/**
 * The gamepad in menus and conversations (ADR-0107): the standard mapping's buttons and left
 * stick as the keys the UI already answers to, the way console UIs read a pad (the D-pad and the
 * stick move the focus, A confirms, B goes back, the bumpers turn the tabs, Start pauses). A held
 * direction repeats as a held key does: once, again after a delay, then at a steady rate.
 */

export type MenuKey = "up" | "down" | "left" | "right" | "confirm" | "back" | "prevTab" | "nextTab" | "start";

/** One poll of a pad in the standard mapping (W3C Gamepad, "standard" layout). */
export interface MenuPadState {
  readonly buttons: readonly boolean[];
  readonly axes: readonly number[];
}

/** Standard-mapping button indices. */
const A = 0;
const B = 1;
const LB = 4;
const RB = 5;
const START = 9;
const DPAD: Readonly<Record<"up" | "down" | "left" | "right", number>> = { up: 12, down: 13, left: 14, right: 15 };

/** The stick counts as a direction past this, and lets go of it under the lower mark (hysteresis). */
export const STICK_ON = 0.6;
const STICK_OFF = 0.4;
/** Seconds before a held direction repeats, then between repeats (a held key's usual rhythm). */
export const REPEAT_DELAY = 0.4;
export const REPEAT_EVERY = 0.12;

type Direction = "up" | "down" | "left" | "right";

/** The stick's direction, on its dominant axis; `held` keeps the one it had until it falls under the lower mark. */
const stickDirection = (axes: readonly number[], held: Direction | null): Direction | null => {
  const x = axes[0] ?? 0;
  const y = axes[1] ?? 0;
  const mark = held ? STICK_OFF : STICK_ON;
  if (Math.max(Math.abs(x), Math.abs(y)) < mark) return null;
  if (Math.abs(x) >= Math.abs(y)) return x > 0 ? "right" : "left";
  return y > 0 ? "down" : "up";
};

/**
 * Where the left stick points, in degrees (0 to the right, positive downwards, as the gamepad's
 * axes run), or null while it rests under `STICK_ON`: the dialogue wheel takes its slot from it
 * (ADR-0039, ADR-0107 stage 2).
 */
export const stickAim = (axes: readonly number[]): number | null => {
  const x = axes[0] ?? 0;
  const y = axes[1] ?? 0;
  return Math.hypot(x, y) < STICK_ON ? null : (Math.atan2(y, x) * 180) / Math.PI;
};

/** Reads a pad poll by poll and gives the menu keys each one pressed. */
export class PadMenuReader {
  /**
   * The stick gives direction keys as the D-pad does. Off while the dialogue wheel reads its
   * angle instead (ADR-0107 stage 2), so a push does not also step the highlight on.
   */
  stickAsKeys = true;
  /** The stick's angle at the last poll (`stickAim`). */
  aim: number | null = null;
  private prev: readonly boolean[] = [];
  private held: Direction | null = null;
  private heldFor = 0;
  private repeats = 0;

  /** The keys of this poll, `dt` seconds after the last; none and a clean slate without a pad. */
  update(pad: MenuPadState | null, dt: number): MenuKey[] {
    if (!pad) {
      this.prev = [];
      this.held = null;
      this.aim = null;
      return [];
    }
    this.aim = stickAim(pad.axes);
    const before = this.prev;
    this.prev = pad.buttons;
    const down = (i: number) => pad.buttons[i] === true;
    const pressed = (i: number) => down(i) && before[i] !== true;
    const keys: MenuKey[] = [];
    if (pressed(A)) keys.push("confirm");
    if (pressed(B)) keys.push("back");
    if (pressed(LB)) keys.push("prevTab");
    if (pressed(RB)) keys.push("nextTab");
    if (pressed(START)) keys.push("start");
    const dpad = (Object.keys(DPAD) as Direction[]).find((d) => down(DPAD[d])) ?? null;
    const dir = dpad ?? (this.stickAsKeys ? stickDirection(pad.axes, this.held) : null);
    if (dir !== this.held) {
      this.held = dir;
      this.heldFor = 0;
      this.repeats = 0;
      if (dir) keys.push(dir);
    } else if (dir) {
      this.heldFor += dt;
      const due = this.heldFor < REPEAT_DELAY ? 0 : 1 + Math.floor((this.heldFor - REPEAT_DELAY) / REPEAT_EVERY);
      if (due > this.repeats) {
        this.repeats = due;
        keys.push(dir);
      }
    }
    return keys;
  }
}
