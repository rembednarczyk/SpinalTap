import type { Simulation } from "@seki/sim";
import type { Controllers } from "./controllers/compose";
import type { PanelControllers } from "./panels";

/** A controller that takes something off the game being left: before the change, the old game still the running one. */
export interface LeavesGame {
  /**
   * The way to the title calls it too, and the next game again: a second call does nothing. It asks for the simulation
   * only when it has something to take off, since the one behind the title may not be made yet.
   */
  leave(): void;
}

/** A controller that starts over with a game: after the renderer's `clear`, the new game already the running one. */
export interface TakesGame {
  reset(next: Simulation): void;
}

/** What a controller neither leaves nor takes keeps over a change of games, and why that is right. */
export interface Keeps {
  /** Nothing of a game; the player's own (settings, what she was taught); or what the next frame reads anew. */
  readonly keeps: "nothing" | "setting" | "frame";
  readonly why: string;
}

/**
 * What a controller does when one game takes another's place, told from its methods. A "panel" closes with its game
 * through the panels' registry (`closesOnLoad`, `panels.ts`) and holds nothing else but what opening it sets.
 */
export type SessionVerdict<T> = T extends LeavesGame
  ? T extends TakesGame
    ? "leave and reset"
    : "leave"
  : T extends TakesGame
    ? "reset"
    : T extends { closeSilently(): void }
      ? "panel"
      : Keeps;

/** No verdict fits a panel the registry does not know (`PANEL_TRAITS`, `panels.ts`): nobody would close it with its game (G-2009). */
export type PartsOf<C> = { readonly [K in keyof C]: C[K] extends { closeSilently(): void } ? (K extends keyof PanelControllers ? SessionVerdict<C[K]> : never) : SessionVerdict<C[K]> };
export type SessionParts = PartsOf<Controllers>;

/**
 * Every controller of the session and what it does when the game changes (H1): a new controller without an answer, or
 * with one its methods do not bear out, does not compile. The order of the keys is the order they are called in.
 */
export const SESSION_PARTS = {
  wake: "leave",
  // Every panel of the registry, the breach among them, which `hack` holds and its `reset` does not close (G-1987).
  panels: "leave",
  wave1: "reset",
  wave2: "reset",
  gps: "reset",
  hud: "reset",
  hack: "reset",
  metro: "reset",
  autosave: "reset",
  difficulty: "reset",
  // `panels` closes them.
  wait: "panel",
  dialogue: "panel",
  character: "panel",
  shop: "panel",
  loot: "panel",
  phone: "panel",
  endScreen: "panel",
  focus: { keeps: "nothing", why: "asks the screen and the running game every time" },
  saves: { keeps: "nothing", why: "the slots' difficulties it remembers are the disk's, not the game's" },
  starts: { keeps: "nothing", why: "has no state of its own" },
  carry: { keeps: "nothing", why: "has no state of its own" },
  progression: { keeps: "nothing", why: "has no state of its own" },
  hints: { keeps: "setting", why: "what the player was taught; a new game starts the walk-through itself (`SessionFlow`), and hints still waiting go on over a load (decision of 22.12)" },
  settings: { keeps: "setting", why: "the settings the page was opened with" },
  graphics: { keeps: "setting", why: "the options last sent to the renderer, whose `clear` leaves them" },
  siteTexts: { keeps: "setting", why: "the language last sent to the renderer, whose `clear` leaves the boards' texts" },
  radio: { keeps: "setting", why: "the station is a setting; the time to its next insert and whose turn it is among a station's inserts are the listener's, whatever the game" },
  takedown: { keeps: "frame", why: "the attack button as the last step had it, to tell a fresh press" },
  weather: { keeps: "frame", why: "reads the running game every frame; `clear` leaves the last sky sent, and a jump of the clock plays no lightning" },
} as const satisfies SessionParts;

/** The controllers that have the method of a phase. */
type IdOf<Part> = { [K in keyof Controllers]: Controllers[K] extends Part ? K : never }[keyof Controllers];

/** The table read by phase, whichever verdicts it has today. */
const verdicts: Readonly<Record<keyof Controllers, "leave" | "reset" | "leave and reset" | "panel" | Keeps>> = SESSION_PARTS;
const IDS = Object.keys(SESSION_PARTS) as (keyof Controllers)[];
const LEAVING = IDS.filter((id): id is IdOf<LeavesGame> => verdicts[id] === "leave" || verdicts[id] === "leave and reset");
const TAKING = IDS.filter((id): id is IdOf<TakesGame> => verdicts[id] === "reset" || verdicts[id] === "leave and reset");

/** Before the change, and on the way to the title: what the old game leaves on its own things comes off them. */
export const leaveGame = (controllers: Controllers): void => {
  for (const id of LEAVING) {
    const part: LeavesGame = controllers[id];
    part.leave();
  }
};

/** After the renderer's `clear`, with `next` the running game: every part starts over in it. */
export const takeGame = (controllers: Controllers, next: Simulation): void => {
  for (const id of TAKING) {
    const part: TakesGame = controllers[id];
    part.reset(next);
  }
};
