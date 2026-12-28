import { type HeatLevel, type HeatState, NO_HEAT } from "@seki/core";
import { describe, expect, it } from "vitest";
import { keptOnHunt } from "../src/world/police-chase";
import { crewSeats } from "../src/world/police-seats";
import type { PoliceDispatch, PoliceUnit } from "../src/world/police-unit";

// G-1619: the contract of `keptOnHunt` alone; only the stage, id and crew of a unit count in it.
const unit = (id: number, stage: PoliceUnit["stage"]): PoliceUnit => ({ id, stage, seats: crewSeats() }) as PoliceUnit;
const heat = (level: HeatLevel): HeatState => ({ ...NO_HEAT, level });
const kept = (d: PoliceDispatch, level: HeatLevel, joined: readonly number[] = []): number[] =>
  d.units.filter((u) => keptOnHunt(d, u, heat(level), joined)).map((u) => u.id);

describe("keptOnHunt: the level's units on the hunt (G-1619)", () => {
  it("a unit going back is not on the hunt, and keeps no place from those out", () => {
    const d = { calls: [], units: [unit(1, "return"), unit(2, "engage"), unit(3, "respond"), unit(4, "engage"), unit(5, "return")] };
    expect(kept(d, 2)).toEqual([2, 3]);
    expect(kept(d, 3)).toEqual([2, 3, 4]);
  });

  it("one that joined on seeing her is on the hunt past the level's number, but not on its way back", () => {
    const d = { calls: [], units: [unit(1, "engage"), unit(2, "respond"), unit(3, "return")] };
    expect(kept(d, 1, [2, 3])).toEqual([1, 2]);
  });
});
