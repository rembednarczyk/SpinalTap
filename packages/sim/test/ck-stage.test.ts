import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { ACTIVITY_SPOTS, PASSERSBY, PASSERSBY_IN_RANGE, SCREEN, SIM_HZ, STAGE_CHUNK, STAGE_SPOTS, Simulation, WORLD_STREET_PROPS, inBuilding, passerbyStop, stageShow, stageStop } from "../src";
import { LUBLIN_CHUNKS } from "../src/content/lublin";
import type { Entity } from "../src";
import { input, run, teleportPlayer } from "./helpers";
import { TIP_EDDIES, TIP_REPUTATION } from "../src/world/stage-tips";

/**
 * The stage before Centrum Kultury (ADR-0111 stage 2): a programme by the time of day, a pure function
 * of the seed and the clock, played by the square's background passers-by: the artists of the act on
 * and its audience facing them.
 */

const DAY = 86400;
const clockAt = (day: number, hour: number, minute = 0) => ({ seconds: (day - 1) * DAY + hm(hour, minute) * 60 });

const skipTo = (sim: Simulation, minute: number) => {
  const now = Math.floor((sim.clock.seconds % DAY) / 60);
  const minutes = (minute - now + 1440) % 1440;
  if (minutes > 0) sim.enqueue({ type: "wait", minutes });
  sim.step();
};

const square = (sim: Simulation): Entity[] => [...sim.world].filter((e) => e.passerby && e.chunk === STAGE_CHUNK).sort((a, b) => a.passerby!.index - b.passerby!.index);

describe("the programme of the stage before Centrum Kultury (ADR-0111)", () => {
  it("is a pure function of the seed and the clock, and nothing is on at night", () => {
    for (const hour of [9, 14, 21]) expect(stageShow(7, clockAt(3, hour))).toEqual(stageShow(7, clockAt(3, hour)));
    for (const hour of [0, 3, 7]) expect(stageShow(7, clockAt(3, hour))).toBeNull();
  });

  it("paints the mural in the morning, plays and juggles in the afternoon, shows a film or the holo show in the evening", () => {
    const seen = { afternoon: new Set<string>(), evening: new Set<string>() };
    for (let day = 1; day <= 30; day++) {
      const morning = stageShow(11, clockAt(day, 9))!;
      expect(morning.acts).toContain("mural");
      expect(morning.artists[0]!.activity).toBe("paint");
      const afternoon = stageShow(11, clockAt(day, 15))!;
      expect(afternoon.artists.length).toBeGreaterThan(0);
      expect(afternoon.artists.every((a) => a.activity === "perform_music" || a.activity === "perform_circus")).toBe(true);
      seen.afternoon.add(afternoon.acts.join("+"));
      const evening = stageShow(11, clockAt(day, 21))!;
      // The cinema has its projectionist (stage 2b2), the holo show nobody.
      expect(evening.artists.map((a) => a.spot.id)).toEqual(evening.acts.includes("cinema") ? ["ck-projectionist"] : []);
      seen.evening.add(evening.acts.join("+"));
      // A day keeps its act through its afternoon.
      expect(stageShow(11, clockAt(day, 12, 5))!.acts).toEqual(afternoon.acts);
      expect(stageShow(11, clockAt(day, 18, 55))!.acts).toEqual(afternoon.acts);
    }
    expect([...seen.afternoon].sort()).toEqual(["buskers", "buskers+circus", "circus"]);
    expect([...seen.evening].sort()).toEqual(["cinema", "holo"]);
  });

  it("gives the first passers-by of the square the artists' roles and the rest the audience's, the routine off the square", () => {
    const clock = clockAt(4, 15);
    const show = stageShow(5, clock)!;
    for (let i = 0; i < 3; i++) {
      const role = stageStop(5, STAGE_CHUNK, i, clock)!;
      if (i < show.artists.length) expect(role).toBe(show.artists[i]);
      else expect(role.activity).toBe("watch");
      expect(passerbyStop(5, STAGE_CHUNK, i, 3, clock)!.spot).toBe(role.spot);
    }
    expect(stageStop(5, "krakowskie-2-0", 0, clock)).toBeNull();
    // At night the square's passers-by keep their routine: its benches.
    expect(passerbyStop(5, STAGE_CHUNK, 0, 3, clockAt(4, 3))!.spot.kind).toBe("bench");
  });

  // The topography review of #1250: the cinema's screen and audience stood in the building, four places on the paths.
  it("keeps every place of the programme on the square: out of the building, off its paths; the screen on the north facade", () => {
    const ways = LUBLIN_CHUNKS.find((c) => c.id === STAGE_CHUNK)!.footWays ?? [];
    const toWay = (x: number, z: number) => {
      let best = Infinity;
      for (const w of ways) {
        const l = w.line;
        for (let i = 0; i + 3 < l.length; i += 2) {
          const [ax, az, bx, bz] = [l[i]!, l[i + 1]!, l[i + 2]!, l[i + 3]!];
          const [dx, dz] = [bx - ax, bz - az];
          const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          best = Math.min(best, Math.hypot(x - ax - k * dx, z - az - k * dz) - w.width / 2);
        }
      }
      return best;
    };
    expect(ways.length).toBeGreaterThan(0);
    for (const s of STAGE_SPOTS) {
      // A body's radius round the feet clear of the walls.
      for (const [ox, oz] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]] as const) expect(inBuilding(s.at.x + ox, s.at.z + oz), s.id).toBe(false);
      expect(toWay(s.at.x, s.at.z), s.id).toBeGreaterThan(1);
    }
    expect(inBuilding(SCREEN.x, SCREEN.z - 0.6)).toBe(true);
    expect(inBuilding(SCREEN.x, SCREEN.z + 0.6)).toBe(false);
  });

  // G-1063: a chunk given passers-by from the allocator moves every id after the catalog, and W-3's fights with them.
  it("takes the ids of every chunk's passers-by but the first six's from their own range", () => {
    const FIRST = ["krakowskie-1-0", "krakowskie-2-0", "stare-miasto-0-0", "stare-miasto-0-1", "krakowskie-2-1", "nabrzeze-1-1"];
    for (const chunk of Object.keys(PASSERSBY)) if (!FIRST.includes(chunk)) expect(PASSERSBY_IN_RANGE.has(chunk), chunk).toBe(true);
    for (const chunk of FIRST) expect(PASSERSBY_IN_RANGE.has(chunk), chunk).toBe(false);
  });

  it("sits the square's passers-by on its real benches when no show is on", () => {
    const benches = (WORLD_STREET_PROPS[STAGE_CHUNK] ?? []).filter((i) => i.prop === "bench");
    const spots = ACTIVITY_SPOTS.filter((s) => s.chunk === STAGE_CHUNK);
    expect(spots.length).toBeGreaterThan(3);
    for (const s of spots) {
      expect(s.kind).toBe("bench");
      expect(Math.min(...benches.map((b) => Math.hypot(b.x - s.at.x, b.z - s.at.z))), s.id).toBeLessThan(1);
    }
  });

  it.each([
    ["the morning's mural", hm(9, 30)],
    ["the afternoon's show", hm(15)],
    ["the evening's film", hm(21)],
  ])("plays %s in the game: the artists at work, the audience watching, all where the programme puts them", (_, minute) => {
    const sim = Simulation.create({ seed: 5 });
    skipTo(sim, minute);
    teleportPlayer(sim, { x: -120, y: 0, z: -165 }, Math.PI);
    run(sim, 2);
    const people = square(sim);
    expect(people).toHaveLength(3);
    // Long enough to walk across the square to its place, short of the next act.
    run(sim, 40 * SIM_HZ);
    for (const p of people) {
      const role = stageStop(sim.seed, STAGE_CHUNK, p.passerby!.index, sim.clock);
      if (!role) continue;
      expect(Math.hypot(p.position.x - role.spot.at.x, p.position.z - role.spot.at.z), `${role.spot.id}`).toBeLessThan(0.6);
      expect(p.activity, role.spot.id).toBe(role.activity);
    }
    // The cinema's audience sits in its loungers (stage 3a), the stage's watches standing.
    const audience = stageShow(sim.seed, sim.clock)!.acts.includes("cinema") ? "sit" : "watch";
    expect(people.some((p) => p.activity === audience)).toBe(true);
  });

  // ADR-0111 stage 3a: the cinema's audience sits in the loungers the renderer draws at its places; the stage's stands.
  it("sits the cinema's audience in its loungers and keeps the stage's standing", () => {
    let cinema = 0;
    let holo = 0;
    for (let day = 1; day <= 30; day++) {
      const clock = clockAt(day, 21);
      const show = stageShow(3, clock)!;
      const film = show.acts.includes("cinema");
      if (film) cinema++;
      else holo++;
      const role = stageStop(3, STAGE_CHUNK, show.artists.length, clock)!;
      expect(role.spot.id.startsWith(film ? "ck-cinema-" : "ck-watch-")).toBe(true);
      expect(role.activity).toBe(film ? "sit" : "watch");
    }
    expect(cinema).toBeGreaterThan(0);
    expect(holo).toBeGreaterThan(0);
    // The afternoon's audience watches standing.
    const afternoon = clockAt(4, 15);
    expect(stageStop(5, STAGE_CHUNK, stageShow(5, afternoon)!.artists.length, afternoon)!.activity).toBe("watch");
  });

  // ADR-0111 §4, stage 2b: a few eddies into a busker's case, once an act, for the residents' nod.
  it("lets the player tip a busker at its place once an act, for a little of the residents' good will", () => {
    const sim = Simulation.create({ seed: 5 });
    skipTo(sim, hm(15));
    teleportPlayer(sim, { x: -120, y: 0, z: -165 }, Math.PI);
    run(sim, 2);
    run(sim, 40 * SIM_HZ);
    const show = stageShow(sim.seed, sim.clock)!;
    const busker = square(sim).find((p) => p.passerby!.index === 0)!;
    expect(["perform_music", "perform_circus"]).toContain(show.artists[0]!.activity);
    expect(busker.interactable?.prompt).toBe("prompt.tip");
    // Up to it, facing it: the prompt.
    const at = busker.position;
    teleportPlayer(sim, { x: at.x, y: at.y, z: at.z + 1.2 }, Math.PI);
    run(sim, 2);
    expect(sim.session.focusPrompt).toBe("prompt.tip");
    const eddies = sim.domain.wallet.eddies;
    const rep = sim.domain.reputation.civilians;
    sim.step(input({ interact: true }));
    run(sim, 2);
    expect(sim.domain.wallet.eddies).toBe(eddies - TIP_EDDIES);
    expect(sim.domain.reputation.civilians).toBe(rep + TIP_REPUTATION);
    // Once an act: no prompt and no charge again.
    expect(busker.interactable).toBeUndefined();
    sim.step(input({ interact: true }));
    run(sim, 2);
    expect(sim.domain.wallet.eddies).toBe(eddies - TIP_EDDIES);
    // The next day's act takes a tip again.
    skipTo(sim, hm(9));
    skipTo(sim, hm(15));
    run(sim, 40 * SIM_HZ);
    expect(square(sim).find((p) => p.passerby!.index === 0)!.interactable?.prompt).toBe("prompt.tip");
  });

  it("offers no tip to a player without the eddies for it: no prompt that does nothing", () => {
    const first = Simulation.create({ seed: 5 });
    skipTo(first, hm(15));
    const snap = first.snapshot(null, "t", "");
    const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, wallet: { eddies: TIP_EDDIES - 1 } } });
    teleportPlayer(sim, { x: -120, y: 0, z: -165 }, Math.PI);
    run(sim, 2);
    run(sim, 40 * SIM_HZ);
    expect(stageShow(sim.seed, sim.clock)!.artists.length).toBeGreaterThan(0);
    expect(square(sim).find((p) => p.passerby!.index === 0)!.interactable).toBeUndefined();
  });
});
