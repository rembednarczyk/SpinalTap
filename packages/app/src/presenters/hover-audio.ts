import { type AudioListenerPose, type Vec3, hoverSpec } from "@seki/core";
import type { CarState, Simulation } from "@seki/sim";

/** A car on repulsors as heard (`HoverHumSource` of the engine's `HoverHum`). */
export interface HoverHeard {
  readonly position: Vec3;
  readonly thrust: number;
  readonly load: number;
}

/** How far round the listener a hover is heard at all (m): past the hum's reach (45 m), a margin. */
const EARSHOT = 50;
/** A patrol's pace heard as full thrust (m/s): a main road's 13.5 m/s cruise hums at under half. */
const PATROL_PACE = 30;

/**
 * The cars on repulsors round the listener at `at`, read once a frame from the simulation (ADR-0116 stage 2): where
 * each is, its thrust (the stick's, ahead or back: the repulsor's push along the body) and its pods' load (their mean
 * compression over the cushion's span from the hover to the hard stop; a pod out of reach none). Its hum's
 * voice is the engine's (`HoverHum`): Tessen's parked car and hers (stage 3), its patrols on their beats (stage 4).
 */
export const hoversHeard = (sim: Pick<Simulation, "world">, at: Vec3): HoverHeard[] => {
  const out: HoverHeard[] = [];
  for (const e of sim.world.with("car").entities) {
    const car = e.car as CarState;
    const spec = hoverSpec(car.model);
    if (!car.hover || !spec) continue;
    if (Math.hypot(car.pos.x - at.x, car.pos.z - at.z) > EARSHOT) continue;
    // Pressed from the hover it holds: with nobody at the stick its idle hover, 0.37 m lower (stage 3:
    // measured from the hover, a parked car's pods read 0.77 pressed and it hummed all but loudest).
    const { hover, idle, floor } = spec.repulsors;
    const held = car.hover.manned ? hover : idle;
    const span = Math.max(1e-3, held - floor);
    const pressed = car.hover.repulsors.map((r) => (r === null ? 0 : Math.min(1, Math.max(0, r - (hover - held)) / span)));
    const load = pressed.length > 0 ? pressed.reduce((a, b) => a + b, 0) / pressed.length : 0;
    const thrust = Math.max(Math.abs(car.controls.throttle), car.controls.brake);
    out.push({ position: { x: car.pos.x, y: car.pos.y, z: car.pos.z }, thrust: Math.min(1, thrust), load });
  }
  // Tessen's patrols on their beats (stage 4): the traffic drives them on their lanes, with no repulsors to press, so
  // their pods carry no load and their thrust is their pace over `PATROL_PACE`.
  for (const e of sim.world.with("vehicle").entities) {
    if (!e.vehicle?.patrol || Math.hypot(e.position.x - at.x, e.position.z - at.z) > EARSHOT) continue;
    out.push({ position: { ...e.position }, thrust: Math.min(1, e.vehicle.v / PATROL_PACE), load: 0 });
  }
  return out;
};

/** The hum's voice, as the engine's `HoverHum` has it (`SynthAudio.hover`); no cars silence it. */
export interface HoverHumPort {
  set(pose: AudioListenerPose, heard: readonly HoverHeard[]): void;
}

const NOWHERE: AudioListenerPose = { position: { x: 0, y: 0, z: 0 }, yaw: 0, speed: 0 };

/**
 * The hum of the cars on repulsors round `her`, one rendered frame. With the clock standing (`running` false: the
 * pause, a menu, the wait, the title, death) or with nobody to hear it is silent, and back as the game goes on (G-1985).
 */
export const hearHovers = (hum: HoverHumPort, sim: Pick<Simulation, "world">, her: AudioListenerPose | null, running: boolean): void =>
  her && running ? hum.set({ position: her.position, yaw: her.yaw, speed: her.speed }, hoversHeard(sim, her.position)) : hum.set(NOWHERE, []);
