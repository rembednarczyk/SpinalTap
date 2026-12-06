import { TESSEN_HOVER } from "@seki/core";
import type { CarState, Simulation } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { hoversHeard } from "../src/presenters/hover-audio";

/** A world of the cars given, and of the traffic's vehicles, as the presenter reads it (`world.with(...).entities`). */
const worldOf = (cars: Partial<CarState>[], vehicles: object[] = []): Pick<Simulation, "world"> =>
  ({ world: { with: (c: string) => ({ entities: c === "car" ? cars.map((car, id) => ({ id, car })) : vehicles }) } }) as unknown as Pick<Simulation, "world">;

const hover = (x: number, throttle: number, brake: number, repulsors: (number | null)[], manned = true): Partial<CarState> => ({
  model: "tessen-hover",
  pos: { x, y: 1.05, z: 0 },
  controls: { throttle, brake, steer: 0, handbrake: false } as CarState["controls"],
  hover: { repulsors, airBrake: 0, water: false, hard: 0, manned },
});

describe("the hovers heard round her (ADR-0116 stage 2)", () => {
  it("reads each car on repulsors in earshot: where it is, its thrust and its pods' load", () => {
    const span = TESSEN_HOVER.repulsors.hover - TESSEN_HOVER.repulsors.floor;
    const sedan: Partial<CarState> = { model: "sedan", pos: { x: 2, y: 0, z: 0 }, controls: { throttle: 1, brake: 0, steer: 0, handbrake: false } as CarState["controls"] };
    const heard = hoversHeard(worldOf([hover(3, 0.5, 0, [0, span / 2, span, null]), sedan, hover(80, 1, 0, [0, 0, 0, 0]), hover(-4, -0.8, 0.2, [0, 0, 0, 0])]), { x: 0, y: 0, z: 0 });
    expect(heard).toHaveLength(2);
    expect(heard[0]).toEqual({ position: { x: 3, y: 1.05, z: 0 }, thrust: 0.5, load: 0.375 });
    // Backing: the thrust either way.
    expect(heard[1]!.thrust).toBeCloseTo(0.8, 6);
    expect(heard[1]!.load).toBe(0);
  });

  it("hears a car nobody drives from its idle hover: settled there its pods carry no load, pressed below it they do (stage 3)", () => {
    const { hover: h, idle, floor } = TESSEN_HOVER.repulsors;
    // Its pods' compressions are measured from the hover: settled at the idle hover each reads hover - idle (0.37 m).
    const settled = hoversHeard(worldOf([hover(3, 0, 0, [h - idle, h - idle, h - idle, h - idle], false)]), { x: 0, y: 0, z: 0 });
    expect(settled[0]!.load).toBeCloseTo(0, 6);
    const pressed = hoversHeard(worldOf([hover(3, 0, 0, [h - floor, h - floor, h - idle, h - idle], false)]), { x: 0, y: 0, z: 0 });
    expect(pressed[0]!.load).toBeCloseTo(0.5, 6);
  });

  it("hears Tessen's patrols on their beats as hovers holding their cushion, their pace their thrust; none of the other traffic (stage 4)", () => {
    const patrol = (x: number, v: number) => ({ id: 3_978_000, position: { x, y: -26, z: 0 }, vehicle: { v, patrol: { unit: 0 } } });
    const taxi = { id: 3_000_001, position: { x: 1, y: 0, z: 0 }, vehicle: { v: 10 } };
    const heard = hoversHeard(worldOf([], [patrol(5, 12), taxi, patrol(70, 12), patrol(-8, 45)]), { x: 0, y: 0, z: 0 });
    expect(heard).toEqual([
      { position: { x: 5, y: -26, z: 0 }, thrust: 0.4, load: 0 },
      { position: { x: -8, y: -26, z: 0 }, thrust: 1, load: 0 },
    ]);
  });
});
