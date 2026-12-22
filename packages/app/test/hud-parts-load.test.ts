import { beforeAll, describe, expect, it } from "vitest";
import type { DomainState, HeatState } from "@seki/core";
import { CONTRACT_HOOKS } from "@seki/sim";
import type { GameSession } from "../src/game-session";
import type { HudPart } from "../src/presenters/hud-part";
import type { UiState } from "@seki/ui";
import { CITY_BUILD_MS, type Ui, buildCity, setup, steps } from "./story-helpers";

/*
 * The guard of G-1515's class (G-1951, G-1955): the parts of the HUD live as long as the session and
 * hear of changes from the bus, and a load or a new game sends none. Every part is given something of
 * an old game on every field it writes; after a load each field shows the saved game as it was on the
 * HUD at the save, or nothing where the save does not hold it. A new part, or a new field of one, does
 * not pass before `OLD_GAME` puts something on it.
 */

type Game = ReturnType<typeof setup>;
type Fields = Partial<Record<keyof UiState, unknown>>;

/** What a save does not hold: momentary marks, and the phone's inbox, empty after every load. */
const NOT_SAVED: Fields = {
  phone: { threads: [], unread: 0 },
  phoneNotice: null,
  debrief: null,
  detection: [],
  witnesses: [],
  damageNumbers: [],
  scanTarget: null,
  upload: null,
  scanNote: null,
  dash: null,
};

const setDomain = (s: GameSession, patch: Partial<DomainState>): void => {
  s.sim["holder"].domain = { ...s.sim.domain, ...patch };
};

/** Somebody of the city's near her: a target, an observer, a witness. */
const someone = (s: GameSession): number => [...s.sim.world].find((e) => e.key === "fixer")!.id;

/** The old game's mark on every field each part writes, by the part's class. */
const OLD_GAME: Record<string, (g: Game) => void> = {
  PhoneHud: ({ session }) => {
    session.bus.emit("PhoneMessage", { from: "oyaji", kind: "text", knot: "oyaji_closed", priority: "contract" });
    session.syncHud();
  },
  ContractCards: ({ session }) => {
    const condition = { badge: "swift", label: "contract.bonus.delivery", bonus: 1 } as const;
    session.bus.emit("ContractBonusChanged", { contractId: "old", condition, kept: false });
    session.bus.emit("ContractDebrief", { contractId: "old", badges: [], rank: "C", reward: 1, bonus: 0, styleBonus: 0, seconds: 1 });
  },
  HeatHud: ({ session }) => {
    const id = someone(session);
    const heat = { level: 3, faction: "tessen", searching: true, lastKnown: { x: -5, y: 0, z: 5 }, searchLeft: 20, cooldown: 0 } as const satisfies HeatState;
    setDomain(session, { heat });
    session.bus.emit("HeatChanged", { ...heat, previous: 0 });
    session.bus.emit("AwarenessChanged", { observerId: id, state: "suspicious", level: 0.5, lastKnown: null });
    session.bus.emit("WitnessCalling", { witnessId: id, crime: "assault", duration: 5 });
    session.syncHud();
  },
  CombatFeedback: ({ session }) => {
    const at = { x: 0, y: 0, z: 0 };
    session.bus.emit("DamageDealt", { sourceId: session.sim.player()!.id, targetId: someone(session), amount: 7, critical: false, zone: "torso", at });
  },
  HackingHud: ({ session }) => {
    const targetId = someone(session);
    session.bus.emit("ScanFocusChanged", { targetId });
    session.bus.emit("RamChanged", { current: 7, max: 30 });
    session.bus.emit("QuickhackTraced", { hackId: "short_circuit", targetId });
    session.bus.emit("QuickhackStarted", { hackId: "short_circuit", targetId, upload: 9, ram: 1 });
    session.syncHud();
  },
  // Its warning is a toast, and it comes again after a load on purpose (ADR-0082 stage 3b).
  TessenHuntHud: () => {},
  // The car itself is the simulation's: what the part shows of the old one, as if she sat in it.
  VehicleHud: ({ ui }) => ui.setState({ vehicle: { kmh: 88, gear: "4", revs: 0.5, abs: true, tc: true, damage: 0.5 } }),
  BodyHud: ({ session }) => {
    session.bus.emit("Dashed", { entityId: session.sim.player()!.id, air: false, at: { x: 0, y: 0, z: 0 } });
    setDomain(session, { buffs: [{ id: "regen", left: 3 }], character: { ...session.sim.domain.character, cyberware: {} } });
    session.syncHud();
  },
  DisguiseHud: ({ session }) => {
    setDomain(session, { disguise: { role: "hebi", blown: true } });
    session.syncHud();
  },
  ContractIntel: ({ session }) => session.bus.emit("ContractHookFound", { contractId: "old", hookId: "old", text: "contract.untitled" }),
};

const partsOf = ({ session }: Game): readonly HudPart[] => [...session["c"].wave1["parts"], ...session["c"].wave2["parts"]];

/** The store's values, as plain data. */
const seen = (ui: Ui): Fields => JSON.parse(JSON.stringify(ui.getState())) as Fields;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
/**
 * `HudSync` writes the map itself every frame, a load empties the toasts (`SessionFlow`), and the hit
 * marker is a count with the last hit's zone: the crosshair moves as it grows, not by what it says.
 */
const NOT_OF_PARTS: readonly string[] = ["toasts", "mapMarkers", "mapZoom", "hitMarker", "hitZone"];

/** Puts the old game on the HUD part by part; the fields each part wrote, with what stood there. */
const playOldGame = (g: Game): Map<string, Fields> => {
  const written = new Map<string, Fields>();
  const told = new Set<string>(NOT_OF_PARTS);
  g.session.syncHud();
  for (const part of partsOf(g)) {
    const name = part.constructor.name;
    const before = seen(g.ui);
    expect(OLD_GAME, "a new part of the HUD needs its old game here").toHaveProperty(name);
    OLD_GAME[name]!(g);
    const after = Object.entries(seen(g.ui)).filter(([k, v]) => !told.has(k) && !same(v, before[k as keyof UiState]));
    // A later part's frame moves an earlier one's field on (the phone's banner): it stays the first one's.
    for (const [k] of after) told.add(k);
    written.set(name, Object.fromEntries(after));
  }
  return written;
};

/** A game in the middle of things, told to the HUD as the simulation tells it: a job with its bonus and a lead, RAM spent, a search, a disguise, a buff. */
const played = (): Game => {
  const g = setup();
  const { session } = g;
  session.newGame();
  session.sim.enqueue({ type: "accept-contract", kind: "hack" });
  steps(session, 2);
  setDomain(session, { netrun: { ...session.sim.domain.netrun, ram: 2.2 } });
  steps(session, 2);
  const { contracts } = session.sim.domain;
  const hook = CONTRACT_HOOKS.find((h) => h.kind === "hack")!;
  const heat = { level: 2, faction: "tessen", searching: true, lastKnown: { x: 40, y: 0, z: -12 }, searchLeft: 25, cooldown: 0 } as const satisfies HeatState;
  setDomain(session, { contracts: { ...contracts, hooks: [hook.id] }, heat, disguise: { role: "tessen_guard", blown: false }, buffs: [{ id: "regen", left: 30 }] });
  session.bus.emit("ContractHookFound", { contractId: contracts.active!.id, hookId: hook.id, text: hook.text });
  session.bus.emit("HeatChanged", { ...heat, previous: 0 });
  session.syncHud();
  return g;
};

/** What of the old game's fields the HUD shows wrong now, against `saved`, the HUD of the game that is on. */
const wrong = (g: Game, written: Map<string, Fields>, saved: Fields): string[] => {
  const now = seen(g.ui);
  const out: string[] = [];
  for (const [part, fields] of written) {
    for (const key of Object.keys(fields) as (keyof UiState)[]) {
      const right = key in NOT_SAVED ? NOT_SAVED[key] : saved[key];
      expect(same(fields[key], right), `${part}: the old game's ${key} tells nothing apart`).toBe(false);
      if (!same(now[key], right)) out.push(`${part}: ${key}`);
    }
  }
  return out;
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("every part of the HUD after a load and a new game (G-1515, G-1951, G-1955)", () => {
  it("the old game reaches every field the parts clear", () => {
    const g = setup();
    g.session.newGame();
    const written = playOldGame(g);
    const missed = partsOf(g).flatMap((part) => Object.keys(part.reset()).filter((k) => !(k in written.get(part.constructor.name)!)));
    expect(missed).toEqual([]);
    expect(Object.keys(OLD_GAME).sort()).toEqual([...written.keys()].sort());
  });

  it("a load shows the HUD of the saved game, field by field, and nothing of the old one", () => {
    const saved = played();
    const hud = seen(saved.ui);
    expect(hud).toMatchObject({ ram: { current: 2 }, contractBonus: { kept: true }, heat: { level: 2 }, contractHooks: [{}], disguise: { blown: false }, buffs: [{}] });
    const g = setup();
    g.session.newGame();
    const written = playOldGame(g);
    g.session.restore(saved.session.saves.snapshot(), false);
    expect(wrong(g, written, hud)).toEqual([]);
  });

  it("a new game shows the HUD of a new game", () => {
    const fresh = setup();
    fresh.session.newGame();
    const g = setup();
    g.session.newGame();
    const written = playOldGame(g);
    g.session.newGame();
    expect(wrong(g, written, seen(fresh.ui))).toEqual([]);
  });
});
