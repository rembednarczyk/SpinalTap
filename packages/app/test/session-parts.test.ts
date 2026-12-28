import { beforeAll, describe, expect, it } from "vitest";
import type { Simulation } from "@seki/sim";
import type { Controllers } from "../src/controllers/compose";
import type { GameSession } from "../src/game-session";
import { type Keeps, type LeavesGame, type PartsOf, SESSION_PARTS, type SessionParts, type SessionVerdict, type TakesGame } from "../src/session-parts";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * The table of what each controller does when one game takes another's place (H1, stage K2). The compiler holds its
 * entries to the controllers' methods (the types below, checked by the typecheck gate); the calls are checked here:
 * who is called, in what order, and which game it finds running.
 */

type Part = Partial<LeavesGame & TakesGame>;
type Call = { readonly id: string; readonly phase: "leave" | "reset"; readonly running: Simulation; readonly next: Simulation | undefined };

/** Every `leave` and `reset` the session has, told as it is called with the game running then; a private `leave` (the kiosk's, `MetroController`) among them. */
const calls = (session: GameSession): Call[] => {
  const heard: Call[] = [];
  for (const [id, controller] of Object.entries(session["c"])) {
    const part = controller as Part;
    for (const phase of ["leave", "reset"] as const) {
      const real = part[phase] as ((next?: Simulation) => void) | undefined;
      if (!real) continue;
      part[phase] = (next?: Simulation) => {
        heard.push({ id, phase, running: session.sim, next });
        real.call(part, next);
      };
    }
  }
  return heard;
};

const LEAVING = ["wake", "panels"];
const TAKING = ["wave1", "wave2", "gps", "hud", "hack", "metro", "autosave", "difficulty"];

beforeAll(buildCity, CITY_BUILD_MS);

describe("SESSION_PARTS: every controller's answer to a change of games (H1)", () => {
  it("has an entry for every controller of a session, the parts first, in the order they are called", () => {
    const { session } = setup();
    expect(Object.keys(SESSION_PARTS).sort()).toEqual(Object.keys(session["c"]).sort());
    expect(Object.keys(SESSION_PARTS).slice(0, LEAVING.length + TAKING.length)).toEqual([...LEAVING, ...TAKING]);
  });

  for (const start of ["a new game", "a load"] as const) {
    it(`${start}: every leave finds the old game running, every reset the new one`, () => {
      const { session } = setup();
      session.newGame();
      steps(session, 1);
      const snapshot = session.saves.snapshot();
      const old = session.sim;
      const heard = calls(session);
      if (start === "a new game") session.newGame();
      else session.restore(snapshot);
      const next = session.sim;
      expect(next).not.toBe(old);
      const told = (phase: Call["phase"]) => heard.filter((c) => c.phase === phase);
      expect(heard.map((c) => c.id)).toEqual([...LEAVING, ...TAKING]);
      expect(told("leave").map((c) => c.id)).toEqual(LEAVING);
      expect(told("leave").every((c) => c.running === old)).toBe(true);
      expect(told("reset").every((c) => c.running === next && c.next === next)).toBe(true);
    });
  }

  it("the way to the title: the parts leave the game, and none starts over", () => {
    const { session } = setup();
    session.newGame();
    const heard = calls(session);
    session.quitToTitle();
    expect(heard.map((c) => `${c.id} ${c.phase}`)).toEqual(["wake leave", "panels leave"]);
  });

  it("a pending autosave and the touch scanner of the old game do not reach the next one", () => {
    const { session } = setup();
    const c = session["c"];
    session.newGame();
    c.autosave.request("quest");
    c.hack.setScan(true);
    session.newGame();
    expect(c.autosave.waiting).toBeNull();
    expect(c.hack.withTouchScan({ scan: false } as never)).toEqual({ scan: false });
  });
});

/*
 * What does not compile. Each `@ts-expect-error` is an error of the typecheck gate once the line below it compiles.
 */
const keeps = { keeps: "nothing", why: "a test" } as const satisfies Keeps;
interface NewPanel {
  readonly isOpen: boolean;
  closeSilently(): void;
}
const without: Omit<typeof SESSION_PARTS, "wake"> = SESSION_PARTS;
export const REJECTED = [
  // @ts-expect-error A controller without an entry.
  without satisfies SessionParts,
  // @ts-expect-error A part of the wrong phase: the waking leaves the old game, it takes nothing of the new one.
  { ...SESSION_PARTS, wake: "reset" } satisfies SessionParts,
  // @ts-expect-error A controller with a `reset` cannot say it keeps something instead.
  { ...SESSION_PARTS, gps: keeps } satisfies SessionParts,
  // @ts-expect-error Nor a panel.
  { ...SESSION_PARTS, shop: keeps } satisfies SessionParts,
  // @ts-expect-error The kiosk's private `leave` is not the session's.
  { ...SESSION_PARTS, metro: "leave and reset" } satisfies SessionParts,
  // @ts-expect-error A controller with neither method nor panel has to say what it keeps, and why.
  { ...SESSION_PARTS, carry: "reset" } satisfies SessionParts,
  // @ts-expect-error A reason is not optional.
  { ...SESSION_PARTS, carry: { keeps: "nothing" } } satisfies SessionParts,
  // @ts-expect-error An entry of a controller that is gone.
  { ...SESSION_PARTS, gone: keeps } satisfies SessionParts,
  // @ts-expect-error One with both methods answers with both.
  "reset" satisfies SessionVerdict<LeavesGame & TakesGame>,
  // @ts-expect-error A new panel the registry (`PANEL_TRAITS`) does not know: no load would close it (G-2009).
  { ...SESSION_PARTS, map: "panel" } satisfies PartsOf<Controllers & { map: NewPanel }>,
  // @ts-expect-error Nor one that starts over with the game too, as the kiosk does.
  { ...SESSION_PARTS, map: "reset" } satisfies PartsOf<Controllers & { map: NewPanel & TakesGame }>,
];
/** The same new controller without a panel compiles: what fails above is the registry's missing entry alone. */
export const ACCEPTED_NEW = { ...SESSION_PARTS, map: "reset" } satisfies PartsOf<Controllers & { map: TakesGame }>;
/** The same table with every answer right compiles. */
export const ACCEPTED: Record<keyof Controllers, unknown> = { ...SESSION_PARTS, carry: keeps } satisfies SessionParts;
