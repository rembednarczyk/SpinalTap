/**
 * The car's modules of one checkout (`root`), imported by path, so the same probe reads the current tree and a ref's
 * worktree, each in its own Vitest (`car-probe.ts`). Only the types come from the current tree; a ref whose functions
 * changed their shape fails at run time with the name of what is missing.
 */
import { join } from "node:path";
import type * as Core from "../../../packages/core/src/index.ts";
import type * as Body from "../../../packages/sim/src/world/vehicle/body.ts";
import type * as BodyGround from "../../../packages/sim/src/world/vehicle/body-ground.ts";
import type * as Frame from "../../../packages/sim/src/world/vehicle/frame.ts";
import type * as SavedCars from "../../../packages/sim/src/world/vehicle/saved-cars.ts";
import type * as State from "../../../packages/sim/src/world/vehicle/state.ts";
import type * as Step from "../../../packages/sim/src/world/vehicle/step.ts";
import type { CarGround } from "../../../packages/sim/src/world/vehicle/car-ground.ts";

export type { CarGround };
export type CarState = State.CarState;
export type VehicleModel = Core.VehicleModel;

export interface SimModules {
  readonly core: typeof Core;
  readonly body: typeof Body;
  readonly bodyGround: typeof BodyGround;
  readonly frame: typeof Frame;
  readonly state: typeof State;
  readonly step: typeof Step;
  /** Loaded on first use (`save` alone needs it, and it pulls the world's modules). */
  readonly saved: () => Promise<typeof SavedCars>;
}

const VEHICLE = "packages/sim/src/world/vehicle";

/** The checkout's modules (Vitest resolves their own imports inside the checkout). */
export const loadSim = async (root: string): Promise<SimModules> => {
  const imp = async <T>(path: string): Promise<T> => (await import(join(root, path))) as T;
  return {
    core: await imp<typeof Core>("packages/core/src/index.ts"),
    body: await imp<typeof Body>(`${VEHICLE}/body.ts`),
    bodyGround: await imp<typeof BodyGround>(`${VEHICLE}/body-ground.ts`),
    frame: await imp<typeof Frame>(`${VEHICLE}/frame.ts`),
    state: await imp<typeof State>(`${VEHICLE}/state.ts`),
    step: await imp<typeof Step>(`${VEHICLE}/step.ts`),
    saved: () => imp<typeof SavedCars>(`${VEHICLE}/saved-cars.ts`),
  };
};
