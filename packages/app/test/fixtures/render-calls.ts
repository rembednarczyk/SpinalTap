import type { EntityId, RenderPort, Transform } from "@seki/core";
import type { ArenaRender } from "../../src/arena/arena-run";

/** The port but the loading screen's part: without it a start plays at once. */
type Drawn = Required<Omit<RenderPort, "prepare" | "cancelPrepare">>;
/** Every method of it, so one added to the port does not go unrecorded. */
const METHODS = {
  spawn: true, updateTransform: true, despawn: true, clear: true, setCameraMode: true, attachCamera: true, playEffect: true,
  setAppearance: true, setActivity: true, setWeather: true, setReduceFlashes: true, setMetroRide: true,
} as const satisfies Record<keyof Drawn, true>;

/** Everything handed to the renderer, call by call with its arguments as text, in order (ADR-0144). */
export const renderCalls = (): RenderPort & { take(): string[] } => {
  const calls: string[] = [];
  const record = (name: string) => (...args: unknown[]) => void calls.push(`${name} ${JSON.stringify(args)}`);
  const port = Object.fromEntries(Object.keys(METHODS).map((name) => [name, record(name)])) as unknown as Drawn;
  return { ...port, take: () => calls.splice(0) };
};

/** The same as the arena plays on it: everyone as last drawn, and what her car's lamps were told, call by call. */
export const arenaCalls = () => {
  const port = renderCalls();
  const drawn = new Map<EntityId, Transform>();
  const lamps: Parameters<ArenaRender["vehicles"]["own"]["set"]>[] = [];
  return {
    ...port,
    drawn,
    lamps,
    spawn(id, view, transform) {
      drawn.set(id, transform);
      port.spawn(id, view, transform);
    },
    updateTransform(id, transform) {
      drawn.set(id, transform);
      port.updateTransform(id, transform);
    },
    vehicles: { own: { set: (...told) => void lamps.push(told) } },
  } satisfies ArenaRender & Record<string, unknown>;
};
