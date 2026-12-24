import type { FrameWork } from "@seki/engine";

export const NO_WORK: FrameWork = { step: 0, shadow: 0, buffer: 0, image: 0, effects: 0, poses: 0, springs: 0, drones: 0, cars: 0, tiles: 0, hud: 0, ask: 0, other: 0 };

/** A frame of the city by part (ms): the steps 2, the drawing 12, the rest 9.9. */
export const CITY_WORK: FrameWork = { step: 2, shadow: 3.5, buffer: 2.1, image: 5, effects: 1.4, poses: 2.1, springs: 2.5, drones: 0.8, cars: 0.9, tiles: 0.9, hud: 0.6, ask: 0.3, other: 1.8 };
