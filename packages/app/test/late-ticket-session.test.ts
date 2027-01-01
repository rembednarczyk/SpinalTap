import { type AudioCue, type MetroStationId, metroFare } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { METRO_STATIONS, metroStationSite } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GameSession } from "../src/game-session";
import type { SessionTiles, TilesAt } from "../src/session-deps";
import { CITY_BUILD_MS, FakeRender, buildCity, steps, teleport } from "./story-helpers";

/*
 * G-1993: a ticket bought to a stop whose tiles are not in waits for them. The ride belongs to the game it was bought
 * in: once she loads, starts anew or goes to the title, neither the tiles nor their failure do anything.
 */

const FROM = "shinsekai";
const TO = "kanal";
const flush = () => new Promise((r) => setTimeout(r, 0));

/** A game at the kiosk of `FROM`, a ticket to `TO` bought, the tiles round that stop on their way. */
const withTicket = () => {
  const stop = metroStationSite(TO).node;
  const far = (at: TilesAt) => at.x === stop.x && at.z === stop.z;
  const asked: { readonly resolve: () => void; readonly reject: (e: Error) => void }[] = [];
  const held = { now: 0 };
  const tiles: SessionTiles = {
    ready: (at) => !far(at),
    holds: () => true,
    pump() {},
    bring: () => new Promise<void>((resolve, reject) => asked.push({ resolve, reject })),
    stuck: () => [],
    holdAt: () => {
      held.now++;
      return () => void held.now--;
    },
  };
  const cues: AudioCue[] = [];
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio: { play: (cue) => void cues.push(cue), stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27), tiles });
  session.newGame();
  steps(session, 1);
  const save = session.saves.snapshot();
  const buy = (to: MetroStationId = TO, from: MetroStationId = FROM): void => {
    session.debug.openMetro(from);
    session.intents.selectMetroStop(to);
    session.intents.buyMetroTicket();
  };
  buy();
  expect(asked).toHaveLength(1);
  cues.length = 0;
  /** The commands the running game gets from now on. */
  const orders = () => {
    const got: string[] = [];
    const { sim } = session;
    const enqueue = sim.enqueue.bind(sim);
    sim.enqueue = (c) => {
      got.push(c.type);
      enqueue(c);
    };
    return got;
  };
  /** What the kiosk's messages say. */
  const said = () => ui.getState().toasts.filter((t) => t.title === "The kiosk refuses").map((t) => t.text);
  return { session, cues, said, held, save, buy, orders, asked: () => asked.length, arrive: async (i = 0) => (asked[i]!.resolve(), flush()), lose: async (i = 0) => (asked[i]!.reject(new Error("map tile 1_1")), flush()) };
};
let g: ReturnType<typeof withTicket>;

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => void (g = withTicket()));

const CHANGES: [string, () => void][] = [
  ["a load", () => g.session.restore(g.save, false)],
  ["a new game", () => g.session.newGame()],
  ["the way to the title", () => g.session.quitToTitle()],
];

describe("a metro ticket whose tiles come late (G-1993)", () => {
  it("in the same game takes her on the ride, and says so when they do not come", async () => {
    const orders = g.orders();
    await g.arrive();
    expect(orders).toEqual(["travel-metro"]);
    // The order is answered (she is at no kiosk here): till then another ticket would order nothing (G-2045).
    steps(g.session, 1);
    g.buy();
    g.cues.length = 0;
    await g.lose(1);
    expect(orders).toEqual(["travel-metro"]);
    expect(g.cues).toEqual(["denied"]);
    expect(g.said().at(-1)).toBe("The map at that station did not load. Try again.");
    expect(g.held.now).toBe(0);
    // Bought again once they come, the ticket rides.
    g.buy();
    await g.arrive(2);
    expect(orders).toEqual(["travel-metro", "travel-metro"]);
  });

  it("an empty slot asked for meanwhile takes no ticket away: the game goes on", async () => {
    const orders = g.orders();
    expect(await g.session.saves.loadAsync("slot-3")).toBe(false);
    await g.arrive();
    expect(orders).toEqual(["travel-metro"]);
  });

  it.each(CHANGES)("after %s rides nobody", async (_, change) => {
    change();
    const orders = g.orders();
    await g.arrive();
    expect(orders).toEqual([]);
  });

  it.each(CHANGES)("after %s stays silent when they do not come", async (_, change) => {
    change();
    g.cues.length = 0;
    await g.lose();
    expect(g.cues).toEqual([]);
    expect(g.said()).toEqual([]);
  });

  it("lost after a load, it leaves the tiles held for the loaded game's own ticket", async () => {
    g.session.restore(g.save, false);
    expect(g.held.now).toBe(0);
    g.buy();
    expect(g.held.now).toBe(2);
    await g.lose(0);
    expect(g.held.now).toBe(2);
    const orders = g.orders();
    await g.arrive(1);
    expect(orders).toEqual(["travel-metro"]);
  });

  it("loaded at a kiosk, the game pays no fare for it and goes nowhere", async () => {
    const { ticket, ticketYaw } = METRO_STATIONS.find((m) => m.id === FROM)!.entrances[0]!;
    teleport(g.session, ticket.x, ticket.z, ticketYaw, 0, ticket.y);
    const save = g.session.saves.snapshot();
    const { eddies } = g.session.sim.domain.wallet;
    expect(eddies).toBeGreaterThanOrEqual(metroFare(FROM, TO, false));
    g.session.restore(save, false);
    await g.arrive();
    steps(g.session, 2);
    expect(g.session.sim.domain.metro.ride).toBeNull();
    expect(g.session.sim.domain.wallet.eddies).toBe(eddies);
  });
});

describe("a second ticket bought before the first one's ride (G-2045)", () => {
  /** She stands at the kiosk with the first ticket bought; what the game says and takes from now on. */
  const atKiosk = () => {
    const { ticket, ticketYaw } = METRO_STATIONS.find((m) => m.id === FROM)!.entrances[0]!;
    teleport(g.session, ticket.x, ticket.z, ticketYaw, 0, ticket.y);
    const { bus, sim } = g.session;
    const told = { refused: [] as string[], rides: [] as string[], paid: 0 };
    bus.on("MetroRefused", (e) => void told.refused.push(e.reason));
    bus.on("MetroDeparted", (e) => void told.rides.push(e.to));
    bus.on("EddiesChanged", (e) => void (told.paid -= e.delta));
    expect(sim.domain.wallet.eddies).toBeGreaterThanOrEqual(2 * metroFare(FROM, TO, false));
    return told;
  };
  const once = { refused: [], rides: [TO], paid: metroFare(FROM, TO, false) };
  /** The ride to its end, the tiles of both its stops held till then. */
  const rideOut = (): void => {
    expect(g.held.now).toBe(2);
    while (g.session.sim.domain.metro.ride) {
      expect(g.held.now).toBe(2);
      steps(g.session, 1);
    }
    expect(g.held.now).toBe(0);
  };

  it("takes the first one's place: one fare, one ride, no refusal, the tiles held to its end", async () => {
    const told = atKiosk();
    g.buy();
    g.cues.length = 0;
    await g.arrive(0);
    await g.arrive(1);
    steps(g.session, 2);
    expect(told).toEqual(once);
    expect(g.cues).not.toContain("denied");
    rideOut();
    expect(told).toEqual(once);
  });

  it("rides on its own tiles, whichever come first, and the first one's failure takes nothing from it", async () => {
    const told = atKiosk();
    g.buy();
    g.cues.length = 0;
    await g.lose(0);
    expect(g.held.now).toBe(2);
    expect(g.cues).toEqual([]);
    await g.arrive(1);
    steps(g.session, 2);
    expect(told).toEqual(once);
    rideOut();
  });

  it("to another stop is the one that counts", async () => {
    const told = atKiosk();
    g.buy("targ");
    await g.arrive(0);
    steps(g.session, 2);
    expect(told).toEqual({ refused: [], rides: ["targ"], paid: metroFare(FROM, "targ", false) });
  });

  it("bought in the step the first one's tiles are in orders nothing more", async () => {
    const told = atKiosk();
    await g.arrive(0);
    g.buy();
    expect(g.session["c"].metro.isOpen).toBe(false);
    expect(g.asked()).toBe(1);
    steps(g.session, 2);
    expect(told).toEqual(once);
    rideOut();
  });

  it.each(CHANGES.slice(0, 2))("sent to the game that %s replaced, leaves the kiosk open to the new game's ticket", async (_, change) => {
    await g.arrive(0);
    change();
    const orders = g.orders();
    g.buy();
    expect(g.asked()).toBe(2);
    await g.arrive(1);
    expect(orders).toEqual(["travel-metro"]);
  });

  it("after a refusal, or a ride, is a ticket like any other", async () => {
    const told = atKiosk();
    const at = { ...g.session.sim.player()!.position };
    teleport(g.session, at.x + 60, at.z, 0);
    await g.arrive(0);
    steps(g.session, 1);
    expect(told).toEqual({ refused: ["not-at-kiosk"], rides: [], paid: 0 });
    expect(g.held.now).toBe(0);
    teleport(g.session, at.x, at.z, 0, 0, at.y);
    g.buy();
    await g.arrive(1);
    steps(g.session, 2);
    expect(told.rides).toEqual([TO]);
    rideOut();
    const orders = g.orders();
    g.buy(FROM, TO);
    expect(orders).toContain("travel-metro");
  });
});
