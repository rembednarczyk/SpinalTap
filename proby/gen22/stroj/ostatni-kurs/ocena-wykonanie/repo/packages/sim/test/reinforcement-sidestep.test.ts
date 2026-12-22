import { describe, expect, it } from "vitest";
import type { HeatLevel, HeatState, SaveSnapshot } from "@seki/core";
import { Simulation, w3, stateHash } from "../src";
import { alleySim, teleportPlayer } from "./helpers";

/**
 * The side a reinforcement first leans to when it gets stuck (ADR-0025, G-208): by which of the
 * heat's it is (`security.n`), not by its id, which a loaded game gives otherwise. With the
 * player on the platform of W-3's control tower (ADR-0082; the docks' warehouse before) the Tessen's reinforcements have no repath and
 * lean to the side, so the rule shows in the game without any save.
 */

const ROOF = w3(2490, 10, 437);
const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;

/** The snapshot as v40 wrote it, before G-883: the entities and reinforcements without their velocity, melee and stance. */
const beforeV41 = (s: SaveSnapshot): SaveSnapshot => {
  const strip = (e: SaveSnapshot["entities"][number]) => {
    const { velocity: _v, melee: _m, stance: _s, tactic: _t, ...rest } = e;
    return rest;
  };
  const r = s.reinforcements;
  const reinforcements = r ? { reinforcements: { ...r, people: r.people.map((p) => ({ ...p, state: strip(p.state) })) } } : {};
  // The difficulty's pressure came with v47 (ADR-0089 stage 5), the gangs' standings with v48 (ADR-0091 stage 2).
  const { npcPressure: _p, ...difficulty } = s.domain.difficulty;
  const { gangStandings: _g, streetCrimes: _c, ...domain } = s.domain;
  return { ...s, entities: s.entities.map(strip), ...reinforcements, domain: { ...domain, difficulty } } as unknown as SaveSnapshot;
};

/** The snapshot as v30 wrote it, before the style and bad luck (ADR-0059, stage 6): the progression without them. */
const beforeV31 = (s: SaveSnapshot): SaveSnapshot => {
  const { style: _s, unlucky: _u, ...progression } = s.domain.progression;
  return { ...s, domain: { ...s.domain, progression } } as unknown as SaveSnapshot;
};

/** The snapshot as v28 wrote it, before item levels (ADR-0059, stage 4): the pieces without them. */
const beforeV29 = (v31: SaveSnapshot): SaveSnapshot => {
  const s = beforeV31(v31);
  const strip = <T extends object>(p: T): T => {
    const { level: _l, traits: _t, ...rest } = p as T & { level?: number; traits?: unknown };
    return rest as T;
  };
  const containers = s.domain.loot.containers.map((c) => ({ ...c, lines: c.lines.map(strip) }));
  return { ...s, domain: { ...s.domain, inventory: { ...s.domain.inventory, items: s.domain.inventory.items.map(strip) }, loot: { ...s.domain.loot, containers } } };
};

const onTheRoof = (seed: number, level: HeatLevel): Simulation => {
  const start = alleySim({ seed });
  teleportPlayer(start, ROOF);
  const fresh = start.snapshot(null, "t", "");
  const heat: HeatState = { level, faction: "tessen", searching: true, lastKnown: ROOF, searchLeft: 30, cooldown: 0 };
  const sim = Simulation.fromSnapshot(roundTrip({ ...fresh, domain: { ...fresh.domain, heat } }));
  // The reinforcements' ids follow the city's entities, so a building more in the map (G-098)
  // flips their parity. Ids spent here give the first one (number 1) an even id: by its id it
  // would lean the other way, whatever the map.
  if (sim.streamer.takeId() % 2 === 0) sim.streamer.takeId();
  return sim;
};

describe("a reinforcement leans to the side of its number (G-208)", () => {
  // With the hashes of the run as schemas v28 and v27 wrote it: the item levels of v29 (ADR-0059,
  // stage 4) are fields of the starter kit here; G-233 and the market move (v30) change only the version. Re-recorded for
  // ADR-0059, stage 5, a new rule: the Tessen reinforcements are of the docks' level 16, tougher
  // (and saved with their maximum health). Re-recorded for the v31 style and bad luck (ADR-0059,
  // stage 6), fields: as v30 the runs hash to the goldens of before. Re-recorded for the v32
  // version of the cyberdeck's grades: nobody here has a deck, so as v31 they hash as before.
  // Alchemia rebuilt (v33, ADR-0074 stage 1), its T2 with the Arkady (v34, stage 2) and the pavilion
  // on the corner with Ren on its roof (v35, stage 3) change only
  // the version: as v32 the runs hash to the goldens of v32. Re-recorded for G-485, a rule of
  // movement: the push-out ends on the solids, so reinforcements crowding by a wall no longer
  // press each other into it. Re-recorded for P-1 under Alchemia's car park (v36, stage 4): only
  // the version; as v35 the runs hash to G-485's goldens (dbd53908, 11d2bf94). Re-recorded for the
  // v37 version (G-625, a chase's wide way, none in these runs): only the version; as v36 the runs
  // hash to a11206cf and bf8c66f1. Re-recorded for the v38 version (G-643, the next wide way of a
  // chase being made, none in these runs): only the version; as v37 the runs hash to 241eef9e and
  // 5039197a. Re-recorded for G-754, the content: the car wash's yard levelled short of
  // Bajkowskiego, its dumpster and parked car moved onto the level ground (the world, no rule).
  // Re-recorded for ADR-0082 stage 1, the content: the docks rebuilt as Tessen's W-3, the player
  // on its tower's platform instead of the warehouse's roof (the reinforcements come up the tower's
  // stair and lean there), and the v39 version. Re-recorded for ADR-0082 stage 3, the content: the
  // camera of server room N in the hall's chunk is one entity more (without it the runs hash as
  // before, c5bbf8f0 and 9a14605b as v31), and the v40 version. Re-recorded for the camera moved to
  // the room's north-west corner (the user's decision of 16.11): at its first place the runs hash to
  // 86fa6080 and 23918cb7 as v31, so the camera's position is the whole change. Re-recorded for
  // v41 (G-883): the reinforcements' velocity and melee are saved; without them, as v40, the runs
  // hash to the goldens of v40. Re-recorded for v42 (ADR-0082 stage 3b, the loud way, none in
  // these runs): only the version; as v41 the runs hash to 0cbe3ba4 and a6df4b6e.
  // Re-recorded for v43 (G-901, the last threat saved, none in these runs): only the version;
  // as v42 the runs hash to 3bb52ee5 and 107bf337. Re-recorded for v44 (G-913, the step onto a
  // ladder's rungs saved, none in these runs): only the version; as v43, 3a38e0b2 and dbf1b948.
  // Re-recorded for v45 (ADR-0089 stage 3, a gunner's burst and sidestep saved; nobody fights in
  // these runs): only the version; as v44, 9084e513 and c933ac09. Re-recorded for v46 (ADR-0089
  // stage 4, the attack token saved; nobody fights here): only the version; as v45, bd370660 and b5dbc2c2.
  // Re-recorded for v47 (ADR-0089 stage 5): the version and the difficulty's pressure (1 on
  // Normal) in the profile; the older versions' hashes, without it, stay as they were.
  // Re-recorded for G-908, the content: row N roof's two cameras in the hall's chunk are two
  // entities more; without them the runs hash to the goldens of before (ad8de249, 693cdbab).
  // Re-recorded for v48 (ADR-0091 stage 2): the version and the gangs' standings (none here, an
  // empty map); without them, as v47, the runs hash to the goldens of before (the `v47` column).
  // Re-recorded for v49 (ADR-0091 stage 5): the version and the street's board (none started
  // here); without it, as v48, the runs hash to the goldens of before (the `v48` column).
  // Re-recorded for v50 (ADR-0074 stage 5d2, Hebi's stash in Alchemia's shelter; nothing of it
  // here): the version only; as v49 the runs hash to the goldens of before (the `v49` column).
  // Re-recorded for v51 (ADR-0095, act III's ending in the story, none here): without it, as v50,
  // the runs hash to the goldens of before (the `v50` column), and the older columns as they were.
  // Re-recorded for v52 (ADR-0097, the player's cars in the save, none here): the version only; as
  // v51 the runs hash to the goldens of before (the `v51` column). Re-recorded for v53 (ADR-0097 §5, a
  // car's damage, no car here): the version only; as v52 the runs hash to the goldens of before (`v52`).
  // Re-recorded for the content (ADR-0102 point 5, the car wash scene): the M0 courier and his guard, saved keyed actors
  // even this far off, moved onto the yard's level ground; with them at their old posts the runs hash as before (7a557170,
  // ab9a7a86 and the columns of then), so their positions are the whole change.
  // Re-recorded for v54 (ADR-0108 stage 1, the daily plan in force, no plan with variants here): the
  // version only; as v53 the runs hash to the goldens of before (the `v53` column).
  // Re-recorded for v55 (ADR-0116 stage 3, the patrol car among her cars, none of hers here; the patrol car standing
  // on McDonald's car park is no keyed actor and none of her cars, so not in the save): the version only; as v54 the runs hash
  // to the goldens of before (the `v54` column).
  // Re-recorded for v56 (ADR-0119 E1, a corpse's death on its body; nobody dies in these runs): the
  // version only; as v55 the runs hash to the goldens of before (the `v55` column).
  // Re-recorded for v57 (G-1158, an overturned car's lying and turn back; no car of hers here): the
  // version only; as v56 the runs hash to the goldens of before (the `v56` column).
  // Re-recorded for v58 (G-978, ADR-0115: a taken parked car's index flag named by its place; no such flag
  // here): the version only; as v57 the runs hash to the goldens of before (the `v57` column).
  // Re-recorded for v59 (ADR-0116 stage 5b, Tessen's units on calls and their crews; no call here, no
  // `police` in the save): the version only; as v58 the runs hash to the goldens of before (the `v58` column).
  // Re-recorded for v60 (ADR-0116 stage 5b2, a crew at its car's doors; none here): the version only; as v59
  // the runs hash to the goldens of before (the `v59` column).
  // Re-recorded for v63 (ADR-0066 stage 3, the difficulty's `parryWindow`, 1 on Normal; the user's
  // consent of 17.12 to the stage's hashes): the profile's field and the version only; without the field,
  // as v62, the runs hash to the goldens of before (the `v62` column).
  // Re-recorded for v64 (ADR-0126, the player's dodge roll in her stance, none in these runs; the user's
  // consent of 17.12 to the hashes of the ADRs in progress): the version only; as v63 the runs hash to the
  // goldens of before (the `v63` column).
  // Re-recorded for v65 (ADR-0119 E3 part 4, the takeaway bag; no body in these runs; the user's consent of
  // 17.12 to the bag's hash): the version only; as v64 the runs hash to the goldens of before (the `v64` column).
  // Re-recorded for ADR-0116 stage 7b (the scout drones, launched at 3 stars; the user's consent of 17.12 to
  // the stage's hash): seed 5's run changes, every column of it (the drones' state in the domain's flags too); seed 21 (2 stars) as before.
  // Re-recorded for ADR-0119 E4 on top of 7b (Fumiko's freezer, v66; the user's consent of 17.12 to E4's hash): the
  // golden column of both seeds only (seed 21 a1d9ea00, seed 5 403a6a5c); as v65 the runs hash to the columns of before.
  // Re-recorded for v67 (ADR-0125 stage 3c, a woken body's getting up saved; the user's consent of 17.12 to the
  // fist fight's hash): the version only, the golden column of both seeds (seed 21 7858426e, seed 5 9fb8c152; v68 ADR-0089 7a).
  // Re-recorded for v69 (ADR-0125 4b1, a heavy blow, a kick and a dodge saved; none in these runs): the version
  // only, the golden column of both seeds; as v68 the runs hash to the columns of before.
  // Re-recorded for G-1890 (the user's consent of 22.12 to this hash), a field: the seconds an unalerted guard gets nowhere on its way to a lead are saved
  // as a negative `search` (2.7 s of one stuck by the tower here). With it back at 0 every column is as before.
  // Re-recorded for v70 (G-1391, who sits in Tessen's cars on calls; none out in these runs): the version only, the golden
  // column of both seeds; as v69 the runs hash to the goldens of before (seed 21 f3ec1dd3, seed 5 1744cdef).
  for (const [seed, level, golden, v64Hash, v63Hash, v62Hash, v59Hash, v58Hash, v57, v56, v55, v54, v53, v52, v51, v50, v49, v48, v47, v40, v32, v31, v30, v28, v27] of [
    [21, 2, "0d35b251", "1640bae2", "43f00b05", "ecf58ff1", "33683587", "a28441ea", "fac4b699", "2ac2f9e4", "0bafce83", "6cff31a6", "a336cfe5", "0327ab40", "12a97cff", "fa73caef", "3d8f4eb9", "b7319088", "c837ce79", "57e29a20", "35f84b1b", "f9d14f8c", "c9d5daeb", "25d4bc4b", "a8f4324a"],
    [5, 3, "40441bed", "3997ab26", "f53d7a01", "c8c72739", "ed1338ff", "f36e79e2", "878b8f21", "037323bc", "765459eb", "963f6ede", "8866b1bd", "da03e538", "610242f7", "59ee6f65", "e9ddd1c7", "2e6a100c", "8eadbc13", "b649f6cf", "9250ad82", "fa36225b", "c9919a40", "e6c4b688", "c9801d87"],
  ] as const) {
    it(`seed ${seed}, ${level} stars, the player on the platform of W-3's tower`, () => {
      const sim = onTheRoof(seed, level);
      const first = new Map<number, 1 | -1>();
      let leaningOtherwise = 0;
      for (let i = 0; i < 900; i++) {
        sim.step();
        for (const e of sim.world.with("security")) {
          if (e.walk && !first.has(e.id)) first.set(e.id, e.walk.side);
          const leaning = e.walk && !e.walk.plan && sim.tick < e.walk.unstickUntil;
          // One whose id and number differ in parity: by its id it would lean the other way.
          if (leaning && e.security.n % 2 !== e.id % 2) leaningOtherwise++;
        }
      }
      expect(leaningOtherwise).toBeGreaterThan(0);
      for (const e of sim.world.with("security")) {
        expect({ n: e.security.n, side: first.get(e.id) }).toEqual({ n: e.security.n, side: e.security.n % 2 === 0 ? 1 : -1 });
      }
      // The run with the rule (seed 21: by the ids it parts otherwise some 510 steps in).
      const v65 = sim.snapshot(null, "t", "");
      expect(v65.police).toBeUndefined();
      expect(stateHash(v65)).toBe(golden);
      const v64 = { ...v65, version: 64 } as unknown as SaveSnapshot;
      expect(stateHash(v64)).toBe(v64Hash);
      const v63 = { ...v65, version: 63 } as unknown as SaveSnapshot;
      expect(stateHash(v63)).toBe(v63Hash);
      const { parryWindow: _w, ...d62 } = v63.domain.difficulty;
      const v60 = { ...v63, version: 62, domain: { ...v63.domain, difficulty: d62 } } as unknown as SaveSnapshot;
      expect(stateHash(v60)).toBe(v62Hash);
      expect(stateHash({ ...v60, version: 59 } as unknown as SaveSnapshot)).toBe(v59Hash);
      const v58 = v60;
      expect(stateHash({ ...v58, version: 58 } as unknown as SaveSnapshot)).toBe(v58Hash);
      expect(stateHash({ ...v58, version: 57 } as unknown as SaveSnapshot)).toBe(v57);
      expect(stateHash({ ...v58, version: 56 } as unknown as SaveSnapshot)).toBe(v56);
      expect(stateHash({ ...v58, version: 55 } as unknown as SaveSnapshot)).toBe(v55);
      expect(stateHash({ ...v58, version: 54 } as unknown as SaveSnapshot)).toBe(v54);
      expect(stateHash({ ...v58, version: 53 } as unknown as SaveSnapshot)).toBe(v53);
      expect(stateHash({ ...v58, version: 52 } as unknown as SaveSnapshot)).toBe(v52);
      expect(stateHash({ ...v58, version: 51 } as unknown as SaveSnapshot)).toBe(v51);
      const { act3Ending: _a3, ...story50 } = v58.domain.story;
      const now = { ...v58, domain: { ...v58.domain, story: story50 } } as unknown as SaveSnapshot;
      const snap = beforeV41(now);
      expect(stateHash({ ...now, version: 50 } as unknown as SaveSnapshot)).toBe(v50);
      expect(stateHash({ ...now, version: 49 } as unknown as SaveSnapshot)).toBe(v49);
      const { streetCrimes: _c, ...d48 } = now.domain;
      expect(stateHash({ ...now, version: 48, domain: d48 } as unknown as SaveSnapshot)).toBe(v48);
      const { gangStandings: _g, ...d47 } = d48;
      expect(stateHash({ ...now, version: 47, domain: d47 } as unknown as SaveSnapshot)).toBe(v47);
      expect(stateHash({ ...snap, version: 40 } as unknown as SaveSnapshot)).toBe(v40);
      expect(stateHash({ ...snap, version: 31 } as unknown as SaveSnapshot)).toBe(v31);
      expect(stateHash({ ...snap, version: 32 } as unknown as SaveSnapshot)).toBe(v32);
      expect(stateHash({ ...beforeV31(snap), version: 30 } as unknown as SaveSnapshot)).toBe(v30);
      const old = beforeV29(snap);
      expect(stateHash({ ...old, version: 28 } as unknown as SaveSnapshot)).toBe(v28);
      expect([snap.strayBodies, stateHash({ ...old, version: 27 } as unknown as SaveSnapshot)]).toEqual([undefined, v27]);
    });
  }
});
