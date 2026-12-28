import { beforeAll, describe, expect, it } from "vitest";
import { DIFFICULTY_PRESETS, type ActivityId, type CameraMode, type EffectDescriptor, type EntityId, type MetroRideView, type SaveSnapshot, metroRideSeconds } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { SIM_HZ, type Simulation } from "@seki/sim";
import { type UiState, createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import type { SessionTiles } from "../src/session-deps";
import { CITY_BUILD_MS, FakeRender, buildCity, setup, steps } from "./story-helpers";

/*
 * The order in which one game takes another's place (H1, stage K1), as the renderer, the sound, the HUD's store and
 * the ink hear it: a new game, a load and the way to the title, each out of a game in the middle of things. The order
 * carries meaning: the ink is read while the old game still runs, since a state that will not load has to leave it whole
 * (G-1991); the waking is taken off the old game's player, `clear` turns off the overdrive's look and drops the
 * metro car, and only after it the loaded game gives them back; the first frame comes last.
 */

/** Every call that changes what is on screen, in order. */
class OrderRender extends FakeRender {
  constructor(private readonly tell: (what: string) => void) {
    super();
  }
  override clear() {
    this.tell("clear");
  }
  override spawn(...args: Parameters<FakeRender["spawn"]>) {
    super.spawn(...args);
    this.tell("views");
  }
  override setCameraMode(mode: CameraMode) {
    this.tell(`camera ${mode}`);
  }
  override playEffect(e: EffectDescriptor) {
    if (e.kind === "overdrive") this.tell(`overdrive ${e.active}`);
    // The light is the first thing a frame of the HUD sends (`HudSync.frame`).
    if (e.kind === "time-of-day") this.tell("light");
  }
  setActivity(_id: EntityId, activity: ActivityId | null) {
    if (activity === "wake" || activity === null) this.tell(`activity ${activity}`);
  }
  setMetroRide(ride: MetroRideView | null) {
    this.tell(ride ? `ride to ${ride.to}` : "ride over");
  }
}

/** The HUD's fields that tell who wrote: one or two of each part a change of games goes through. */
const TOLD: readonly (keyof UiState)[] = ["phone", "phoneOpen", "buffs", "mapWaypoint", "metroRide", "difficulty", "toasts", "screen", "loading"];

/** A session that tells its order, once `heard.length = 0` has cleared what went before; each line names the game running at that moment. */
const listening = () => {
  const heard: string[] = [];
  let session: GameSession | null = null;
  let old: Simulation | null = null;
  const tell = (what: string): void => {
    const line = `${session?.sim === old ? "old" : "new"}: ${what}`;
    // Views and the store's frames come in runs; the order is what counts.
    if (heard.at(-1) !== line) heard.push(line);
  };
  const ui = createUiStore();
  const store = new MemorySaveStore();
  const persistence = new SavePersistence(store);
  const list = persistence.list.bind(persistence);
  persistence.list = () => {
    tell("slots");
    return list();
  };
  session = new GameSession({
    render: new OrderRender(tell),
    audio: { play() {}, stopAll() {}, setMetroRide: (riding) => tell(`car sound ${riding}`) },
    persistence,
    ui,
    story: STORY_SOURCE,
    seed: () => 77,
    now: () => new Date(2026, 9, 27),
    wake: true,
  });
  const { narrative } = session;
  const reset = narrative.resetState.bind(narrative);
  const load = narrative.loadState.bind(narrative);
  narrative.resetState = () => {
    tell("ink reset");
    reset();
  };
  narrative.loadState = (json) => {
    tell("ink load");
    load(json);
  };
  ui.subscribe((now, before) => {
    const changed = TOLD.filter((k) => !Object.is(now[k], before[k]));
    if (changed.length > 0) tell(`hud ${changed.join(" ")}`);
  });
  return {
    session,
    ui,
    /** The game as it is becomes the old one, and what it did till now is forgotten. */
    listen: (): string[] => {
      old = session.sim;
      heard.length = 0;
      return heard;
    },
  };
};

/** A new game whose waking is not over: a message in, a point on the map, the phone in her hand, the car on its way. */
const inTheMiddle = () => {
  const g = listening();
  const { session } = g;
  session.newGame();
  steps(session, 1);
  session.bus.emit("PhoneMessage", { from: "oyaji", kind: "text", knot: "oyaji_closed", priority: "contract" });
  session.intents.setWaypoint(-20, 30);
  session.intents.openPhone();
  session.bus.emit("MetroDeparted", { from: "shinsekai", to: "kanal", seconds: 20 });
  session.render(0);
  expect(session["c"].wake.holding).toBe(true);
  expect(g.ui.getState()).toMatchObject({ phoneOpen: true, phone: { unread: 1 }, mapWaypoint: { x: -20 }, metroRide: {} });
  return g;
};

/** A save made in the metro car and in the overdrive, over the shoulder, on another difficulty: what a load gives back after `clear`. */
const saved = (): SaveSnapshot => {
  const { session } = setup();
  session.newGame();
  steps(session, 1);
  const snap = session.saves.snapshot();
  const ride = { from: "shinsekai", to: "kanal", arriveTick: session.sim.tick + metroRideSeconds("shinsekai", "kanal") * SIM_HZ } as const;
  return { ...snap, domain: { ...snap.domain, preferences: { ...snap.domain.preferences, cameraMode: "TPP" }, difficulty: DIFFICULTY_PRESETS.hard, ability: { activeTime: 2, cooldown: 12 }, metro: { ...snap.domain.metro, ride } } };
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("the order in which a game takes another's place (H1)", () => {
  it("a new game", () => {
    const { session, listen } = inTheMiddle();
    const heard = listen();
    session.newGame(DIFFICULTY_PRESETS.hard);
    expect(heard).toEqual([
      "old: ink reset",
      "old: activity null",
      "old: hud phoneOpen",
      "old: clear",
      "new: hud phone",
      "new: hud buffs",
      "new: hud mapWaypoint",
      "new: hud metroRide",
      "new: car sound false",
      "new: hud difficulty",
      "new: camera FPP",
      "new: hud toasts",
      "new: views",
      "new: light",
      "new: hud buffs",
      "new: hud toasts",
      "new: activity wake",
    ]);
  });

  it("a load", () => {
    const snapshot = saved();
    const { session, listen } = inTheMiddle();
    const heard = listen();
    session.restore(snapshot);
    expect(heard).toEqual([
      "old: ink load",
      "old: activity null",
      "old: hud phoneOpen",
      "old: clear",
      "new: hud phone",
      "new: hud buffs",
      "new: hud mapWaypoint",
      "new: overdrive true",
      "new: hud metroRide",
      "new: ride to kanal",
      "new: car sound true",
      "new: hud metroRide",
      "new: hud difficulty",
      "new: camera TPP",
      "new: hud toasts",
      "new: views",
      "new: light",
      "new: hud buffs",
    ]);
  });

  it("the way to the title", () => {
    const { session, listen } = inTheMiddle();
    const heard = listen();
    session.quitToTitle();
    // The effects of the game left go with the renderer's `clear` (G-2043), its messages before the title shows its own (G-1989).
    expect(heard).toEqual(["old: activity null", "old: hud phoneOpen", "old: clear", "old: hud toasts", "old: hud screen", "old: slots"]);
  });
});

/** The map's tiles out at the start, in once a start has brought them. */
const tilesOut = (): SessionTiles => {
  let here = false;
  const bring = async (): Promise<void> => {
    here = true;
  };
  return { ready: () => here, holds: () => here, pump() {}, bring, stuck: () => [], holdAt: () => () => {} };
};

describe("the game behind the title, made at its first use (ADR-0115 B3c6d3)", () => {
  /** A session whose start's tiles are out, with the simulations made so far: each asks for a seed. */
  const atTitle = () => {
    let made = 0;
    const seed = (): number => {
      made++;
      return 77;
    };
    const session = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed, now: () => new Date(2026, 9, 27), wake: true, tiles: tilesOut() });
    return { session, made: () => made };
  };
  /** The tiles come in and the start runs, all before the next timer. */
  const playing = async (session: GameSession): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    expect(session.screen).toBe("playing");
  };

  it("is not made only to be left: a new game makes its own alone, a load and the way to the title none", async () => {
    const begun = atTitle();
    begun.session.newGame();
    await playing(begun.session);
    expect(begun.made()).toBe(1);

    const loaded = atTitle();
    loaded.session.restore(saved());
    await playing(loaded.session);
    expect(loaded.made()).toBe(0);

    const left = atTitle();
    left.session.quitToTitle();
    expect(left.made()).toBe(0);
  });
});
