import { describe, expect, it } from "vitest";
import {
  type AudioPort,
  type DomainState,
  EMPTY_INPUT,
  METRO_BENCH_PLACES,
  METRO_PASS_FLAG,
  METRO_SEATED_ACTIVITIES,
  type MetroRideView,
  type MetroSceneRole,
  type MetroStationId,
} from "@seki/core";
import { METRO_SCENES, SPEAKERS, STORY_SOURCES } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { METRO_STATIONS, SIM_HZ } from "@seki/sim";
import { createUiStore, isMessageKey, translate } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { createKnotLines } from "../src/phone";
import { metroCast, metroCrowd, metroExtras } from "../src/presenters/metro-cast";
import { FakeRender, teleport } from "./story-helpers";

/** Who rides in the metro car (ADR-0117 §6): the scene's people and the extras of the hour, without a renderer. */

const SEEDS = Array.from({ length: 64 }, (_, i) => 1000 + i * 7919);
const ROLES: readonly MetroSceneRole[] = [
  { speaker: "DZIECKO", archetype: "child", activity: "sit" },
  { speaker: "PASAZERKA", archetype: "mother", activity: "sit" },
  { archetype: "ganger", activity: "idle" },
];

describe("metro cast", () => {
  it("seats every role of the scene first, each in a place of its kind, no two riders in one place", () => {
    for (const seed of SEEDS) {
      for (const hour of [2, 8, 15]) {
        const cast = metroCast(ROLES, hour, seed);
        expect(cast.slice(0, 3).map((r) => [r.archetype, r.activity])).toEqual(ROLES.map((r) => [r.archetype, r.activity]));
        expect(new Set(cast.map((r) => r.place)).size).toBe(cast.length);
        for (const r of cast) expect(METRO_BENCH_PLACES.includes(r.place), `${r.archetype} ${r.activity} at ${r.place}`).toBe(METRO_SEATED_ACTIVITIES.includes(r.activity));
      }
    }
  });

  it("adds no extra or one at night, two in the morning rush, one or two by day, none of the scene's archetypes", () => {
    const seen = { night: new Set<number>(), morning: new Set<number>(), day: new Set<number>() };
    for (const seed of SEEDS) {
      for (let hour = 0; hour < 24; hour++) {
        const extras = metroCast(ROLES, hour, seed).slice(ROLES.length);
        expect(extras.length).toBe(metroExtras(hour, seed));
        seen[metroCrowd(hour)].add(extras.length);
        for (const r of extras) expect(ROLES.map((x) => x.archetype)).not.toContain(r.archetype);
      }
    }
    expect([...seen.night].sort()).toEqual([0, 1]);
    expect([...seen.morning]).toEqual([2]);
    expect([...seen.day].sort()).toEqual([1, 2]);
    expect(metroCrowd(23)).toBe("night");
    expect(metroCrowd(5)).toBe("night");
    expect(metroCrowd(6)).toBe("morning");
    expect(metroCrowd(10)).toBe("day");
  });

  it("is the same for the same seed and differs between rides", () => {
    expect(metroCast(ROLES, 8, 42)).toEqual(metroCast(ROLES, 8, 42));
    const looks = new Set(SEEDS.map((s) => JSON.stringify(metroCast([], 8, s))));
    expect(looks.size).toBeGreaterThan(SEEDS.length / 2);
  });

  it("names every speaking role of every scene in the catalogs of both languages", () => {
    for (const rule of METRO_SCENES) {
      for (const r of rule.cast ?? []) {
        if (r.speaker === undefined) continue;
        const s = SPEAKERS[r.speaker];
        expect(s && "key" in s, `${rule.knot}: ${r.speaker}`).toBe(true);
        const key = (s as { key: string }).key;
        expect(isMessageKey(key), `${rule.knot}: ${key}`).toBe(true);
        if (!isMessageKey(key)) continue;
        for (const locale of ["en", "pl"] as const) expect(translate(locale, key) ?? "", `${locale} ${key}`).toMatch(/^\p{Lu}/u);
      }
    }
    // The man and the woman on the train are told apart in English too (#1411).
    expect(translate("en", "speaker.pasazer")).not.toBe(translate("en", "speaker.pasazerka"));
  });
});

/** A renderer that keeps the metro rides handed to it. */
class RideRender extends FakeRender {
  rides: (MetroRideView | null)[] = [];
  setMetroRide(ride: MetroRideView | null) {
    this.rides.push(ride);
  }
}

type Holder = { holder: { domain: DomainState } };

describe("the metro car in a session", () => {
  it("hands the renderer a cast with everyone who speaks in the ride's scene", async () => {
    const audio: AudioPort = { play() {}, stopAll() {} };
    const render = new RideRender();
    const ui = createUiStore();
    const session = new GameSession({ render, audio, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCES, seed: () => 77, now: () => new Date(2026, 9, 27) });
    session.newGame();
    const holder = (session.sim as unknown as Holder).holder;
    // Hideo's pass: every ride is free, whatever the wallet.
    holder.domain = { ...holder.domain, flags: [...holder.domain.flags, METRO_PASS_FLAG] };
    // The scenes' lines and speakers in the language the session plays in.
    const locale = ui.getState().settings.locale;
    const lines = createKnotLines(STORY_SOURCES, () => locale);
    const speakerOf = (code: string): string => {
      const s = SPEAKERS[code]!;
      return "name" in s ? s.name : isMessageKey(s.key) ? translate(locale, s.key) : s.key;
    };
    const route: readonly (readonly [MetroStationId, MetroStationId])[] = [["shinsekai", "kanal"], ["kanal", "doki"], ["doki", "targ"], ["targ", "shinsekai"]];
    for (const [from, to] of route) {
      const machine = METRO_STATIONS.find((s) => s.id === from)!.entrances[0]!;
      teleport(session, machine.ticket.x, machine.ticket.z, machine.ticketYaw, 0, machine.ticket.y);
      session.debug.openMetro(from);
      session.intents.selectMetroStop(to);
      session.intents.buyMetroTicket();
      session.step(EMPTY_INPUT);
      const view = render.rides.at(-1);
      expect(view, `${from}>${to}`).toMatchObject({ from, to });
      const cast = view!.cast!;
      expect(cast, `${from}>${to}`).toBeDefined();
      // The captions of the whole ride tell which scene played.
      const said: { speaker: string | null; text: string }[] = [];
      for (let i = 0; i < 12 * SIM_HZ && session.sim.domain.metro.ride; i++) {
        session.step(EMPTY_INPUT);
        const c = ui.getState().metroRide?.caption;
        if (c && said.at(-1)?.text !== c.text) said.push({ speaker: c.speaker ?? null, text: c.text });
      }
      const rule = METRO_SCENES.find((r) => {
        const scene = lines(r.knot, holder.domain) ?? [];
        return scene.length > 0 && scene.every((l) => said.some((s) => s.text === l.text));
      });
      expect(rule, `${from}>${to}: ${said.map((s) => s.text).join(" | ")}`).toBeDefined();
      const roles = rule!.cast ?? [];
      for (const r of roles) expect(cast, `${rule!.knot}: ${r.archetype}`).toContainEqual(expect.objectContaining({ archetype: r.archetype, activity: r.activity }));
      const voices = new Set(["GLOSNIK", "REKLAMA"].map(speakerOf));
      for (const s of said) {
        if (s.speaker === null || voices.has(s.speaker)) continue;
        expect(roles.some((r) => r.speaker !== undefined && speakerOf(r.speaker) === s.speaker), `${rule!.knot}: ${s.speaker}`).toBe(true);
      }
    }
  });
});
