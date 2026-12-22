import { describe, expect, it } from "vitest";
import { type MetroRideFacts, type MetroSceneRule, METRO_STATION_IDS, metroDirection, metroRideSeconds, metroRoute, pickMetroScene, readSeconds, sceneMatches, sceneSpecificity } from "../src";

const facts = (over: Partial<MetroRideFacts> = {}): MetroRideFacts => ({
  from: "kanal",
  to: "doki",
  stops: ["targ", "doki"],
  direction: "east",
  seconds: 9,
  hour: 13,
  phase: "day",
  weather: "clear",
  act: 1,
  flags: [],
  reputation: { fixers: "neutral", hebi: "neutral", civilians: "neutral", clinic: "neutral", kagami: "neutral", tessen: "neutral" },
  heat: 0,
  contract: null,
  contractsDone: 0,
  pass: false,
  ...over,
});

const rule = (knot: string, when: MetroSceneRule["when"] = {}, minRide: MetroSceneRule["minRide"] = 7): MetroSceneRule => ({ knot, minRide, when });

describe("metro route (ADR-0117)", () => {
  it("lists the stops after the start up to the destination in the order of the ride, both ways", () => {
    expect(metroRoute("shinsekai", "doki")).toEqual(["kanal", "targ", "doki"]);
    expect(metroRoute("doki", "kanal")).toEqual(["targ", "kanal"]);
    expect(metroRoute("targ", "doki")).toEqual(["doki"]);
    expect(metroDirection("targ", "doki")).toBe("east");
    expect(metroDirection("targ", "shinsekai")).toBe("west");
    for (const a of METRO_STATION_IDS) for (const b of METRO_STATION_IDS) if (a !== b) expect(metroRoute(a, b)).toHaveLength((metroRideSeconds(a, b) - 5) / 2);
  });
});

describe("scene rules", () => {
  it("matches every criterion and counts each flag and faction on its own", () => {
    const when = { to: ["doki"], flags: ["killed:hebi_courier", "act1_ending"], rep: { tessen: ["trusted"], hebi: ["hostile"] } } as const;
    expect(sceneSpecificity(when)).toBe(5);
    expect(sceneMatches(when, facts())).toBe(false);
    const f = facts({ flags: ["killed:hebi_courier", "act1_ending"], reputation: { ...facts().reputation, tessen: "trusted", hebi: "hostile" } });
    expect(sceneMatches(when, f)).toBe(true);
    expect(sceneMatches({ without: ["act1_ending"] }, f)).toBe(false);
    expect(sceneMatches({ via: ["kanal"] }, facts())).toBe(true);
    expect(sceneMatches({ via: ["shinsekai"] }, facts())).toBe(false);
    expect(sceneMatches({ contract: true }, facts())).toBe(false);
    expect(sceneMatches({ contract: ["delivery"] }, facts({ contract: "delivery" }))).toBe(true);
    expect(sceneMatches({ heat: { min: 1 } }, facts({ heat: 2 }))).toBe(true);
    expect(sceneMatches({ heat: { max: 0 } }, facts({ heat: 2 }))).toBe(false);
  });

  it("reads an hour range through midnight", () => {
    const late = { hours: [23, 4] } as const;
    expect(sceneMatches(late, facts({ hour: 23 }))).toBe(true);
    expect(sceneMatches(late, facts({ hour: 3 }))).toBe(true);
    expect(sceneMatches(late, facts({ hour: 4 }))).toBe(false);
    expect(sceneMatches(late, facts({ hour: 13 }))).toBe(false);
    expect(sceneMatches({ hours: [6, 10] }, facts({ hour: 9 }))).toBe(true);
  });
});

describe("pickMetroScene", () => {
  const rules = [rule("any_a"), rule("any_b"), rule("docks", { to: ["doki"] }), rule("docks_night", { to: ["doki"], phase: ["night"] }), rule("long", {}, 11)];

  it("takes the most specific match that fits the ride", () => {
    expect(pickMetroScene(rules, facts(), 1)?.knot).toBe("docks");
    expect(pickMetroScene(rules, facts({ phase: "night" }), 1)?.knot).toBe("docks_night");
    // Eleven seconds of lines do not fit a nine-second ride.
    expect(pickMetroScene([rule("long", {}, 11)], facts(), 1)).toBeNull();
  });

  it("breaks a tie by the seed, the same seed always the same way", () => {
    const f = facts({ to: "targ", stops: ["targ"], seconds: 7 });
    const picks = new Set<string>();
    for (let seed = 0; seed < 32; seed++) {
      const knot = pickMetroScene(rules, f, seed)?.knot;
      expect(pickMetroScene(rules, f, seed)?.knot).toBe(knot);
      picks.add(knot ?? "");
    }
    expect([...picks].sort()).toEqual(["any_a", "any_b"]);
  });

  it("keeps the recent scenes out, and when every match is recent takes the one used longest ago", () => {
    expect(pickMetroScene(rules, facts(), 1, ["docks"])?.knot).toMatch(/^any_/);
    const f = facts({ to: "targ", stops: ["targ"], seconds: 7 });
    expect(pickMetroScene(rules, f, 1, ["any_b", "any_a"])?.knot).toBe("any_b");
    expect(pickMetroScene(rules, f, 1, ["any_a", "any_b"])?.knot).toBe("any_a");
  });

  it("gives a line its reading time, a second at least", () => {
    expect(readSeconds("Hi.")).toBe(1);
    expect(readSeconds("x".repeat(60))).toBe(3);
  });
});
