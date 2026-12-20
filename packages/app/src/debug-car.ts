import { EMPTY_INPUT, VEHICLE_SIZE } from "@seki/core";
import { BREAK_IN_PROMPT } from "@seki/sim";
import type { GameSession } from "./game-session";

/**
 * Debug hooks of the car she drives (ADR-0134 stage 4, the e2e of her car's lamps): she is put at the wheel by the
 * game's own way in, the break-in at a parked car's door, not by a car made up for the test.
 */

/** A parked car of the loaded world (a prop of its chunk, `parkedCar`): where it stands and its heading. */
interface Parked {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

/** Where she stands to break into a parked car: beside its driver's door, its left (the world left-handed, y up). */
const doorOf = (car: Parked): { x: number; z: number } => {
  const out = VEHICLE_SIZE.sedan.width / 2 + 0.7;
  return { x: car.x - Math.cos(car.yaw) * out, z: car.z + Math.sin(car.yaw) * out };
};

/**
 * The loaded world's parked sedan whose door no other parked car stands in front of, nearest to her
 * (`sim/test/helpers` `sedanBeside`). The world's, not the map's list: that one reads every tile of the city.
 */
const nearestSedan = (session: GameSession, at: { x: number; z: number }): Parked | null => {
  const parked = [...session.sim.world.with("parkedCar")].map((e) => ({ ...e.position, yaw: e.parkedCar.yaw, model: e.parkedCar.model }));
  const far = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z);
  const free = (c: Parked) => parked.every((o) => o === c || far(o, doorOf(c)) > 3.5);
  return parked.filter((c) => c.model === "sedan").sort((a, b) => far(a, at) - far(b, at)).find(free) ?? null;
};

/**
 * Seats her at the wheel of the parked sedan nearest to her: beside its door, the break-in's prompt, its key, the
 * break-in and the clip of getting in stepped to their end. True once she drives it; false without such a car near.
 */
export const seatInNearestCar = (session: GameSession): boolean => {
  const sim = session.sim;
  const p = sim.player();
  const car = p ? nearestSedan(session, p.position) : null;
  if (!p || !car) return false;
  const door = doorOf(car);
  p.position = { x: door.x, y: car.y + 0.05, z: door.z };
  p.prevPosition = p.position;
  p.yaw = p.prevYaw = Math.atan2(car.x - door.x, car.z - door.z);
  // The prompt comes in a step or two; the break-in takes its seconds at the door and the clip under 3 s more.
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) session.step(EMPTY_INPUT);
  if (sim.session.focusPrompt !== BREAK_IN_PROMPT) return false;
  session.step({ ...EMPTY_INPUT, interact: true });
  for (let i = 0; i < 900 && sim.session.carAct; i++) session.step(EMPTY_INPUT);
  session.render(0);
  return sim.session.driving !== null && sim.session.carAct === null;
};
