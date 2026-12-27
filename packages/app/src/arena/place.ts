import { type ActorDef, type ChunkDef, type Simulation, type StaticProp, crate, deck, placeActor, placeAt, placeProps, placeRect, rayGeometry, slab, stairs, v } from "@seki/sim";
import type { Vec3 } from "@seki/core";

/**
 * The arena's place (ADR-0144): a flat floor off the map, far enough that no chunk of the city is in the scenery's rings,
 * with a flight of steps up to a landing 3 m high and a ramp down from it. A world of its own for the simulation
 * (`SimulationOptions.chunks`), so the city's tiles are not read.
 */
const AT = { x: -2000, y: 0, z: -2000 };
const HALF = 40;

/** The climb along +x, its middle at `CLIMB_Z`: steps, landing, ramp. */
export const CLIMB_Z = 6;
export const STEPS_FROM = 10;
const LANDING_FROM = 16;
const LANDING_TO = 20;
const RAMP_TO = 29;
export const LANDING_Y = 3;
const SIDES = [CLIMB_Z - 2, CLIMB_Z + 2] as const;

/** The metres on the floor where the situations play: a line across the way each, and one along it every 2 m. */
const RULER = { x0: -10, x1: 34, z0: -2, z1: 14, wide: 0.02, high: 0.008 } as const;

const ruler = (): StaticProp[] => {
  const { x0, x1, z0, z1, wide, high } = RULER;
  const line = (x: number, z: number, w: number, d: number) => slab(x, high / 2, z, v(w, high, d), "asphalt");
  const lines: StaticProp[] = [];
  for (let x = x0; x <= x1; x++) lines.push(line(x, (z0 + z1) / 2, x % 5 === 0 ? 3 * wide : wide, z1 - z0));
  for (let z = z0; z <= z1; z += 2) lines.push(line((x0 + x1) / 2, z, x1 - x0, wide));
  return lines;
};

/** A smooth slope down along +x: the flight of steps without its steps. */
const ramp = (x0: number, x1: number): StaticProp => {
  const flight = stairs(x0, x1, SIDES[0], SIDES[1], 0, LANDING_Y, "x", -1);
  if (flight.view.kind !== "block" || !flight.view.slope) throw new Error("arena: stairs without a slope");
  return { ...flight, view: { ...flight.view, slope: { ...flight.view.slope, steps: 0 } } };
};

/** A point of the arena in the world. */
export const arenaPoint = (x: number, y: number, z: number): Vec3 => placeAt(AT, v(x, y, z));

/** The arena with a situation's people, in its own coordinates. */
export const arenaChunk = (actors: readonly ActorDef[]): ChunkDef => ({
  id: "arena",
  district: "shinsekai-7",
  bounds: placeRect(AT, { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF }),
  props: placeProps(AT, [
    deck(-HALF, HALF, -HALF, HALF, 0),
    ...ruler(),
    stairs(STEPS_FROM, LANDING_FROM, SIDES[0], SIDES[1], 0, LANDING_Y, "x", 1),
    deck(LANDING_FROM, LANDING_TO, SIDES[0], SIDES[1], LANDING_Y, LANDING_Y),
    ramp(LANDING_TO, RAMP_TO),
    crate(-6, 12, 1.2, 1.2, 1.2),
  ]),
  actors: actors.map((a) => placeActor(AT, a)),
});

/** Height of the arena's top surface at a point of the world; nothing stands over the landing. */
export const arenaFloor = (world: Simulation["world"], x: number, z: number): number => {
  const top = AT.y + LANDING_Y + 1;
  return top - (rayGeometry(world, { x, y: top, z }, v(0, -1, 0), top + 1) ?? top);
};
