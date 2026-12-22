import { describe, expect, it } from "vitest";
import { type DomainState, HEAT_SEARCH_SECONDS, NO_HEAT, type SaveSnapshot, TESSEN_HUNT, gameDayOf, tessenHuntFlag, tessenSquadFlag } from "@seki/core";
import { CLINIC_WAKE_SPOT, SIM_HZ, Simulation, W3_ROOF, ground, stateHash, tessenHuntCars, w3 } from "../src";
import { GIVE_UP } from "../src/systems/ai/ganger-perception";
import { inPlayerView } from "../src/systems/crime-system";
import type { Entity } from "../src/world/components";
import type { PoliceUnit } from "../src/world/police-unit";
import { run, teleportPlayer } from "./helpers";

/*
 * ADR-0116 stage 6b2 (the user's decision of 13.12): Tessen's hunt after W-3 (ADR-0082 §3.7) comes by car. Its squad came
 * in on foot at a street entry 45-140 m off her (G-922), men of Tessen's out of nowhere; now a patrol car of Tessen's for
 * each two of it drives to the nearest lane's point a walk leads to her from, and its crew walks her trail (G-922: it
 * keeps it while it gets on), 45 m off her at least. Where no lane of cars is near, it comes in on the delivery vans'
 * street (the Old Town, the deptak: the user's request of 16.12). The seed of
 * each case only draws the world; the place is what differs.
 */

type Holder = { holder: { domain: DomainState } };
const setDomain = (sim: Simulation, change: (d: DomainState) => DomainState): void => {
  const holder = (sim as unknown as Holder).holder;
  holder.domain = change(holder.domain);
};
const squad = (sim: Simulation) => [...sim.world].filter((e) => e.security && e.enemy?.type === "tessen_guard" && (e.health?.current ?? 0) > 0);
const cars = (sim: Simulation): PoliceUnit[] => sim.session.police.units.filter((u) => tessenHuntCars(sim.domain.flags).includes(u.id));
const bodyOf = (sim: Simulation, u: PoliceUnit): Entity | undefined => sim.world.with("car", "police").entities.find((e) => e.id === u.id);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** On the hunt's first day, with Tessen at -60, standing at `at`, a squad of `size` due at once (its 20-40 s on the way are G-911's). */
const hunted = (seed: number, at: { x: number; z: number }, size: number): Simulation => {
  // No crowd nor traffic (the patrols drive at any density, G-1147): a step of the car's and the crew's alone.
  const sim = Simulation.create({ seed, crowd: "off", traffic: "off" });
  const day = gameDayOf(sim.domain.clock);
  const flags = [tessenHuntFlag(day + TESSEN_HUNT.days), tessenSquadFlag(size, 0)];
  setDomain(sim, (d) => ({ ...d, flags: [...d.flags, ...flags], reputation: { ...d.reputation, tessen: -60 } }));
  teleportPlayer(sim, ground(at.x, at.z), 0);
  return sim;
};

/** Once a second, up to `limit` s, until the crew is out: the most of Tessen's men in the world before, and the crew then. */
const crewOut = (sim: Simulation, limit: number): { before: number; crew: Entity[]; seconds: number } => {
  let before = 0;
  for (let s = 1; s <= limit; s++) {
    run(sim, SIM_HZ);
    const out = squad(sim);
    if (cars(sim).some((u) => u.crew.length > 0)) return { before, crew: out, seconds: s };
    before = Math.max(before, out.length);
  }
  return { before, crew: [], seconds: -1 };
};

/** Seconds from now until one of the crew has her in sight; null when none does in `limit` s. */
const seen = (sim: Simulation, limit: number): number | null => {
  for (let s = 1; s <= limit; s++) {
    run(sim, SIM_HZ);
    if (squad(sim).some((g) => g.ai?.sees)) return s;
  }
  return null;
};

describe("Tessen's hunt comes by car, its crew walks her trail (ADR-0116 stage 6b2, G-922)", () => {
  // Krakowskie Przedmieście by Bajkowskiego, the kanal by Grodzka: the lane some 75 m off; by the Trybunał 4 m off (the
  // verifier's sonde of 16.12: the crew got out in her face), the car parks 45 m off along it.
  it.each([
    { seed: 1, at: { x: 520, z: -60 } },
    { seed: 3, at: { x: 520, z: 0 } },
    { seed: 3, at: { x: 450, z: -96 } },
  ])("seed $seed at ($at.x, $at.z): a car parks 45-140 m off her, its crew of two gets out by it on her trail; no man of Tessen's on foot before", ({ seed, at }) => {
    const sim = hunted(seed, at, TESSEN_HUNT.squadMin);
    run(sim, SIM_HZ);
    expect(cars(sim)).toHaveLength(1);
    expect(sim.domain.flags.filter((f) => f.startsWith("tessen-hunt-squad:"))).toEqual([]);
    const out = crewOut(sim, 30);
    expect(out.before).toBe(0);
    expect(out.crew).toHaveLength(2);
    const car = bodyOf(sim, cars(sim)[0]!)!;
    expect(flat(car.position, sim.player()!.position)).toBeLessThan(140);
    expect(flat(car.position, sim.player()!.position)).toBeGreaterThan(TESSEN_HUNT.minDistance - 2);
    expect(flat(car.position, CLINIC_WAKE_SPOT)).toBeGreaterThan(TESSEN_HUNT.clinicClear);
    for (const g of out.crew) {
      expect(flat(g.position, car.position)).toBeLessThan(4);
      expect(g.ai?.alerted).toBe(true);
      expect(g.ai?.lastKnown).toEqual(sim.player()!.position);
    }
  });

  it("by Podzamcze its crew walks from the car to her and finds her; the car waits for it meanwhile", () => {
    const sim = hunted(2, { x: 700, z: 300 }, TESSEN_HUNT.squadMin);
    // Its car drives round the block, 215 m (its crew out at some 33 s) since the Czechówka valley (ADR-0114 E5:
    // Podzamcze's roads of one extract with it, G-1326), within the hunt's 20-40 s on the way (G-911).
    expect(crewOut(sim, 40).crew).toHaveLength(2);
    const walk = flat(bodyOf(sim, cars(sim)[0]!)!.position, sim.player()!.position);
    const met = seen(sim, 40);
    expect(met).not.toBeNull();
    // At a walk of 3.1 m/s, with the way round the blocks.
    expect(met!).toBeLessThan(walk / 2 + 5);
    expect(cars(sim)[0]?.stage).toBe("engage");
    // The hunt's squad, not a crew on a call that only watches her: at -60 it goes for her.
    const health = sim.player()!.health!.current;
    for (let s = 0; s < 8 && sim.player()!.health!.current >= health; s++) run(sim, SIM_HZ);
    expect(sim.player()!.health!.current).toBeLessThan(health);
  });

  it("its crew lost her: the car waits 10 s more, the crew gets back in and the car goes, the hunt's no more", () => {
    const sim = hunted(3, { x: 520, z: 0 }, TESSEN_HUNT.squadMin);
    const { crew } = crewOut(sim, 30);
    expect(crew).toHaveLength(2);
    const [u] = cars(sim);
    // She is off to Podzamcze, and they gave up her trail.
    teleportPlayer(sim, ground(700, 300), 0);
    run(sim, 1);
    for (const g of crew) g.ai = { ...g.ai!, alerted: false, lastKnown: null, lost: 0 };
    run(sim, 9 * SIM_HZ);
    expect(u!.stage).toBe("engage");
    let back = 0;
    for (let s = 1; s <= 30 && !back; s++) {
      run(sim, SIM_HZ);
      // On its way back, or gone at once with no lane back by it out of her sight.
      if (u!.stage === "return" || !sim.session.police.units.includes(u!)) back = s;
    }
    expect(back).toBeGreaterThan(0);
    expect(squad(sim)).toEqual([]);
    run(sim, SIM_HZ);
    expect(tessenHuntCars(sim.domain.flags)).toEqual([]);
  });

  it("a squad of three comes in two cars, crews of two and one (stage 6h): three men, never a man of Tessen's but their crews", () => {
    const sim = hunted(3, { x: 450, z: -96 }, TESSEN_HUNT.squadMax);
    run(sim, SIM_HZ);
    expect(cars(sim)).toHaveLength(2);
    let most = 0;
    // The second drives round the block (some 200 m): she is in a fight with the first crew meanwhile, the second's
    // out some 10 s after it. Since the Czechówka valley (ADR-0114 E5) the second is Kapucyńska's beat (Staszica's
    // before), 202 m off: its crew out at some 26 s.
    for (let s = 0; s < 30; s++) {
      run(sim, SIM_HZ);
      const crews = new Set(cars(sim).flatMap((u) => u.crew));
      const men = squad(sim);
      expect(men.every((g) => crews.has(`security:${g.security!.n}@${g.security!.since}`))).toBe(true);
      most = Math.max(most, men.length);
    }
    // ADR-0082's three, as on foot (stage 6h; 6b2's crews of two each were four).
    expect(most).toBe(3);
    expect(cars(sim).map((u) => u.crew.length)).toEqual([2, 1]);
  });

  // The user's request of 16.12: no lane of cars is within the 96 m a walk to her is planned in there (Bajkowskiego's 131 m
  // off the Rynek, 97 m off the deptak), but the delivery vans drive in. So does the car, as near as it gets.
  it.each([
    { seed: 3, at: { x: 575, z: -38 } },
    { seed: 7, at: { x: 240, z: -66 } },
  ])("by the Rynek and on the deptak ($at.x, $at.z) a car comes as near as it gets, 45 m off, its crew gets out and finds her", ({ seed, at }) => {
    const sim = hunted(seed, at, TESSEN_HUNT.squadMin);
    run(sim, SIM_HZ);
    const [u] = cars(sim);
    expect(u).toBeDefined();
    const [x, z] = u!.path.points[u!.path.points.length - 1]!;
    expect(flat({ x, z }, sim.player()!.position)).toBeGreaterThanOrEqual(TESSEN_HUNT.minDistance);
    expect(flat({ x, z }, sim.player()!.position)).toBeLessThan(TESSEN_HUNT.minDistance + 15);
    const out = crewOut(sim, 25);
    expect(out.before).toBe(0);
    expect(out.crew).toHaveLength(2);
    expect(seen(sim, 15)).not.toBeNull();
  });

  // The verifier's sonde of 16.12: it came in 15 m behind her and passed her 3 m off. It comes from the side of its
  // goal away from her, 45 m off her all along its way.
  it.each([
    { seed: 1, at: { x: 240, z: -66 } },
    { seed: 3, at: { x: 240, z: -66 } },
    { seed: 7, at: { x: 240, z: -66 } },
    { seed: 3, at: { x: 560, z: -20 } },
    { seed: 3, at: { x: 575, z: -38 } },
  ])("seed $seed at ($at.x, $at.z): the car's way in keeps 45 m off her all along", ({ seed, at }) => {
    const sim = hunted(seed, at, TESSEN_HUNT.squadMin);
    run(sim, SIM_HZ);
    const [u] = cars(sim);
    expect(u).toBeDefined();
    const me = sim.player()!.position;
    const pts = u!.path.points;
    expect(flat({ x: pts[0]![0], z: pts[0]![1] }, me)).toBeGreaterThanOrEqual(TESSEN_HUNT.minDistance);
    let least = Infinity;
    for (let k = 0; k + 1 < pts.length; k++)
      for (let i = 0; i <= 10; i++) {
        const [[ax, az], [bx, bz]] = [pts[k]!, pts[k + 1]!];
        least = Math.min(least, flat({ x: ax + ((bx - ax) * i) / 10, z: az + ((bz - az) * i) / 10 }, me));
      }
    expect(least).toBeGreaterThanOrEqual(TESSEN_HUNT.minDistance);
  });

  it.each([0, 1, 2, 3])("by the Rynek, she facing %i quarter(s) round, the car comes onto the delivery street out of her sight", (q) => {
    const sim = hunted(3, { x: 575, z: -38 }, TESSEN_HUNT.squadMin);
    teleportPlayer(sim, ground(575, -38), (q * Math.PI) / 2);
    run(sim, SIM_HZ);
    const [u] = cars(sim);
    expect(u).toBeDefined();
    const [x, z] = u!.path.points[0]!;
    const me = sim.player()!;
    expect(inPlayerView({ world: sim.world } as never, me, { x, y: me.position.y, z })).toBe(false);
  });

  it("on W-3's roof, off the floor of every street, no car comes for her: its crew would find no way up", () => {
    const sim = hunted(3, { x: 520, z: 0 }, TESSEN_HUNT.squadMin);
    teleportPlayer(sim, w3(2522, W3_ROOF, 436), 0);
    run(sim, 3 * SIM_HZ);
    expect(cars(sim)).toEqual([]);
    expect(sim.domain.flags.some((f) => f.startsWith("tessen-hunt-squad:"))).toBe(true);
  });

  it("one stopped in its tracks loses her as any chase does; the other keeps the trail", () => {
    const sim = hunted(3, { x: 520, z: 0 }, TESSEN_HUNT.squadMin);
    const [stopped, other] = crewOut(sim, 30).crew.sort((a, b) => a.security!.n - b.security!.n);
    // Crippled (ADR-0029): it turns and shoots, but does not walk.
    stopped!.hackFx = { pinged: 0, blind: 0, crippled: 60 };
    run(sim, (GIVE_UP + 2) * SIM_HZ);
    expect(stopped!.ai?.alerted).toBe(false);
    expect(other!.ai?.alerted).toBe(true);
  });

  it("while Tessen's heat is up its crew is the heat's: it keeps no trail of the hunt's", () => {
    const sim = hunted(3, { x: 520, z: 0 }, TESSEN_HUNT.squadMin);
    const { crew } = crewOut(sim, 30);
    expect(crew).toHaveLength(2);
    // Off out of their sight: they walk on to where she was (45 m off, some 15 s), and never see her meanwhile.
    teleportPlayer(sim, ground(700, 300), 0);
    setDomain(sim, (d) => ({ ...d, heat: { ...NO_HEAT, level: 1, faction: "tessen", searchLeft: HEAT_SEARCH_SECONDS[1] } }));
    run(sim, 12 * SIM_HZ);
    for (const g of crew) expect(g.ai?.lost ?? 0).toBeGreaterThan(10);
  });

  it("a save with the car on its way, and one with its crew on her trail, load to the same state", () => {
    const sim = hunted(2, { x: 700, z: 300 }, TESSEN_HUNT.squadMin);
    const load = (s: Simulation) => Simulation.fromSnapshot(JSON.parse(JSON.stringify(s.snapshot(null, "t", ""))) as SaveSnapshot, undefined, "off", "off");
    run(sim, 3 * SIM_HZ);
    expect(cars(sim)[0]?.stage).toBe("respond");
    const driving = load(sim);
    crewOut(sim, 30);
    run(sim, 2 * SIM_HZ);
    const walking = load(sim);
    const at = sim.tick;
    run(driving, at - driving.tick);
    expect(cars(driving).map((u) => u.crew)).toEqual(cars(sim).map((u) => u.crew));
    for (const s of [sim, driving, walking]) run(s, 5 * SIM_HZ);
    const hash = stateHash(sim.snapshot(null, "t", ""));
    expect(stateHash(walking.snapshot(null, "t", ""))).toBe(hash);
    expect(stateHash(driving.snapshot(null, "t", ""))).toBe(hash);
  });
});
