import { beforeAll, describe, expect, it } from "vitest";
import { createTrafficSystem } from "../src/systems/traffic-system";
import { tenOClock } from "./police-crew-scene";
import { RUSH, bendPairs, between, comings, crossingPairs, eight, filling, fleeing, herCar, inHerWay, loaded, passersBy, patrol, rampAndRing, shots, siren, slowed, wreckNarrow, wreckTwoLanes } from "./traffic-golden-scenes";
import type { Golden } from "./traffic-trace";

/*
 * The golden traces of the street's traffic (ADR-0050, ADR-0133, H5: the split of `traffic-system.ts` with no change of
 * behaviour). Each scene of `traffic-golden-scenes.ts`, traced step by step (`traffic-trace.ts`): the hashes
 * hold every field of every vehicle, the bodies it pushes, who came and went and the events in their order; the counts beside
 * them say what the scene shows. Recorded on main at 4a814778, before the split; seeds 2 and 3 agreed with it too, seed 1
 * stays (three take a minute of a CI shard). A change of a rule of the traffic, of its timetables or of the lanes the scenes
 * are on moves them: update by hand (`vitest -u`) and say in the commit which one did.
 */

const SCENES: Readonly<Record<string, (seed: number) => Golden>> = {
  "two lanes crossing, a pair on them": crossingPairs,
  "lanes side by side at a bend, a pair on them": bendPairs,
  "the rush where two lanes merge": RUSH.merge,
  "the rush in a sharp bend, bodies side by side": RUSH.bend,
  "the rush where a lane shifts across": RUSH.shift,
  "the rush by the market": RUSH.market,
  "the rush where the trolleybuses come in": RUSH.trolley,
  "the rush in a queue on the avenue": RUSH.avenue,
  "she in its lane, then beside it": inHerWay,
  "she between two cars stood nose to tail": between,
  "she on Alchemia's ramp, then the end of the deptak's ring": rampAndRing,
  "passers-by before its nose": passersBy,
  "a wreck, a lane beside to go round by": wreckTwoLanes,
  "a wreck, no room to go round": wreckNarrow,
  "her car left in its lane": herCar,
  "shots in the rush": shots,
  "a car alone fleeing a shot": fleeing,
  "the street filling where two ways close in": filling,
  "coming and going as she moves, the hour jumps and the density falls": comings,
  "a load, and her jumps of 39, 41 and 330 m": loaded,
  "the world slowed and the catching up": slowed,
  "a siren coming through": siren,
  "a patrol on its beat": patrol,
};

const SEEDS = [1] as const;

// A new game costs a second or two, a load a fraction: made once, before the tests' clocks start.
beforeAll(() => void [eight(), tenOClock()]);

// The system by its own file, not the package's index: that is a hub `test:related` stops at, and a change to a module of the
// traffic would run no scene here.
describe(`the traces of the street's ${createTrafficSystem().name} (ADR-0133, H5)`, () => {
  for (const [name, scene] of Object.entries(SCENES))
    for (const seed of SEEDS)
      it(`${name} (seed ${seed})`, () => {
        expect(scene(seed)).toMatchSnapshot();
      });
});
