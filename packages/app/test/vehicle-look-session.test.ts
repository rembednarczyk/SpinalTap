import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { type AudioPort, EMPTY_INPUT, type EntityId, type InputFrame, type Transform, VEHICLE_SIZE, type ViewDescriptor } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { BREAK_IN_PROMPT, type Entity, PARKED_CARS, TAKE_CAR_PROMPT, ground } from "@seki/sim";
import { mergeCityProps, parseCityKit, parseCityProps, pickVehicleVariant } from "@seki/engine";
import { GameSession } from "../src/game-session";
import { CITY_BUILD_MS, FakeRender, teleport } from "./story-helpers";

/**
 * A car keeps its look through her taking it (4.12, "option 3": each look its own close-up with its seat,
 * door and wheels), headless: the renderer is handed the vehicle's body and seed (`model`, `tint`) as the
 * street's car, as her car once she has taken it, and as the car she left; the look the renderer picks from
 * them is the look's every time (the Porsche 930's on a sedan or a hatchback, the Datsun 240K GT's on its own body),
 * and its close-up file has its own skin, wheels and door. A look of the vehicles' props file was the only one
 * before (`veh-koziol-hi`): no seed picked the Porsche.
 */

const audio: AudioPort = { play() {}, stopAll() {} };
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
/** A step of the game and its frame: the views go to the renderer with the frame. */
const step = (session: GameSession, input: InputFrame = EMPTY_INPUT) => {
  session.step(input);
  session.render(1);
};
const fileOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(fileOf("city-kit.glb"));
const LOOKS = [
  { key: "veh-porsche", name: "Porsche", models: ["sedan", "hatchback"] },
  { key: "veh-datsun", name: "Datsun", models: ["datsun"] },
] as const;
const props = LOOKS.reduce(
  (p, l) => mergeCityProps(p, parseCityProps(fileOf(`vehicles/${l.key}.glb`))),
  mergeCityProps(parseCityProps(fileOf("city-props.glb")), mergeCityProps(parseCityProps(fileOf("vehicle-props.glb")), parseCityProps(fileOf("vehicles/veh-koziol-hi.glb")))),
);
const has = (k: string) => kit.models.has(k) || props.models.has(k);
type VehicleView = Extract<ViewDescriptor, { kind: "vehicle" }>;
const lookOf = (v: VehicleView) => pickVehicleVariant(v.model, v.tint, has)?.key ?? null;
/**
 * The close-up the renderer gives a view (`vehiclePair`: its look's `closeUp` file), with what it poses:
 * the wheels it turns and the door it opens. The renderer's own choice, past the look, not just the seed.
 */
const closeUps = new Map<string, ReturnType<typeof parseCityProps>>();
const closeUpOf = (v: VehicleView) => {
  const name = props.models.get(lookOf(v) ?? "")?.closeUp;
  if (name === undefined) return { name, wheels: 0, door: false };
  if (!closeUps.has(name)) closeUps.set(name, parseCityProps(fileOf(`vehicles/${name}.glb`)));
  const hi = closeUps.get(name)!.models.get(name);
  return { name, wheels: hi?.wheels?.length ?? 0, door: hi?.door !== undefined };
};

/** The views each id was spawned with, in turn. */
class LookRender extends FakeRender {
  readonly views = new Map<EntityId, VehicleView[]>();
  override spawn(id: EntityId, view: unknown, t: Transform) {
    super.spawn(id, view, t);
    const v = view as ViewDescriptor;
    if (v.kind === "vehicle") this.views.set(id, [...(this.views.get(id) ?? []), v]);
  }
}

const start = (traffic: "off" | "high") => {
  const render = new LookRender();
  const session = new GameSession({ render, audio, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => 3, now: () => new Date(2026, 11, 4), traffic });
  session.newGame();
  return { session, render };
};

/** Steps until she is seated at the wheel or out on her feet again (the clips' spans, a few seconds). */
const settle = (session: GameSession, seated: boolean) => {
  for (let i = 0; i < 900 && ((session.sim.session.driving !== null) !== seated || session.sim.session.carAct); i++) step(session);
  expect(session.sim.session.driving !== null).toBe(seated);
};

/**
 * Out of the car she drives, beside it; the car stays where she left it. She brakes it to a stop first: one
 * backed up for 4 s may still roll faster than she can get out at (the street car of seed 3 since ADR-0115
 * B3c5a drew the traffic anew: 6 m/s).
 */
const getOut = (session: GameSession) => {
  const car = () => [...session.sim.world].find((e: Entity) => e.id === session.sim.session.driving)?.car;
  for (let i = 0; i < 300 && Math.hypot(car()?.vel.x ?? 0, car()?.vel.z ?? 0) > 0.3; i++) step(session, press({ drive: { throttle: 0, brake: 1, steer: 0, handbrake: true } }));
  step(session, press({ interact: true }));
  settle(session, false);
};

// The city's first build and the rush hour's are the file's fixture, not the first look's (as `buildCity`; the first took up to 81% of the limit in CI).
beforeAll(() => {
  const { session } = start("high");
  for (let i = 0; i < 60; i++) step(session);
}, CITY_BUILD_MS);

describe.each(LOOKS)("a $name's look through her taking it (4.12)", (look) => {
  const hiKey = `${look.key}-hi`;
  const worn = { name: hiKey, wheels: 4, door: true };
  const bodies: readonly string[] = look.models;

  it("has its close-up in its own file: its skin, its four wheels and its driver's door", () => {
    const near = props.models.get(look.key)!;
    expect(near.closeUp).toBe(hiKey);
    const file = parseCityProps(fileOf(`vehicles/${near.closeUp}.glb`));
    const hi = file.models.get(hiKey)!;
    expect(hi.skin).toBe(look.key);
    expect(file.skins?.get(look.key)?.glow).not.toBeNull();
    expect(hi.wheels).toHaveLength(4);
    expect(hi.door?.[1]).toBeGreaterThan(50);
  });

  it("keeps a parked car's look when she breaks into it, drives it and leaves it", () => {
    const { session, render } = start("off");
    // A parked car the look falls to, its driver's side clear.
    const out = (c: (typeof PARKED_CARS)[number]) => VEHICLE_SIZE[c.model].width / 2 + 0.7;
    const stand = (c: (typeof PARKED_CARS)[number]) => ({ x: c.x - Math.cos(c.yaw) * out(c), z: c.z + Math.sin(c.yaw) * out(c) });
    const clear = (c: (typeof PARKED_CARS)[number]) => PARKED_CARS.every((o) => o === c || Math.hypot(o.x - stand(c).x, o.z - stand(c).z) > 3.5);
    const near = (c: (typeof PARKED_CARS)[number]) => Math.hypot(c.x - 400, c.z + 97);
    const car = PARKED_CARS.filter((c) => bodies.includes(c.model) && clear(c) && lookOf({ kind: "vehicle", model: c.model, tint: c.tint }) === look.key).sort((a, b) => near(a) - near(b))[0];
    expect(car, `a parked car in the ${look.name}'s look`).toBeDefined();
    const at = stand(car!);
    teleport(session, at.x, at.z, car!.yaw, 0, car!.y + 0.05);
    for (let i = 0; i < 120 && session.sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) step(session);
    expect(session.sim.session.focusPrompt).toBe(BREAK_IN_PROMPT);
    // The street's parked cars go to the renderer as scenery: hers among them, parked.
    const shown = [...render.views.values()].flat().filter((v) => v.parked && v.model === car!.model && v.tint === car!.tint);
    expect(shown.length).toBeGreaterThan(0);
    step(session, press({ interact: true }));
    settle(session, true);
    const mine = session.sim.session.driving! as EntityId;
    for (let i = 0; i < 30; i++) step(session, press({ moveZ: 1 }));
    for (let i = 0; i < 240; i++) step(session, press({ moveZ: -0.3 }));
    getOut(session);
    // Hers at the wheel and left standing: the same body and seed, so the same look, close-up and skin.
    const views = render.views.get(mine)!;
    expect(views.length).toBeGreaterThan(0);
    for (const v of views) {
      expect(lookOf(v)).toBe(look.key);
      expect(closeUpOf(v)).toEqual(worn);
    }
    expect(views.every((v) => v.model === car!.model && v.tint === car!.tint)).toBe(true);
    expect([...session.sim.world].some((e: Entity) => e.id === mine && e.car !== undefined)).toBe(true);
  });

  // Taking a street car, in two tests over one game (in one they took up to 81% of the limit in CI): the second goes on
  // from the car stopped before her, or plays up to it itself when it runs alone.
  const stopCar = () => {
    const { session, render } = start("high");
    // Rush hour on Aleja Tysiąclecia at 8:03 (as the carjacking's own test): a car of the look driving there.
    // At 8:00 the one picked turned off at a junction before her since the stops of Niecała's import (#1859).
    const now = Math.floor((session.sim.clock.seconds % 86400) / 60);
    session.sim.enqueue({ type: "wait", minutes: (8 * 60 + 3 - now + 1440) % 1440 });
    step(session);
    const avenue = ground(820, 352);
    teleport(session, avenue.x, avenue.z);
    type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]>; view: VehicleView };
    let car: Car | undefined;
    // One with no other car near it: she takes the nearest car that stops by her, which must be this one.
    const alone = (e: Entity): boolean => [...session.sim.world.with("vehicle")].every((o) => o === e || Math.hypot(o.position.x - e.position.x, o.position.z - e.position.z) > 15);
    for (let i = 0; i < 600 && !car; i++) {
      step(session);
      car = [...session.sim.world.with("vehicle")]
        .filter((e): e is Car => e.view?.kind === "vehicle" && e.vehicle.v > 4 && lookOf(e.view) === look.key && alone(e))
        .sort((a, b) => a.id - b.id)[0];
    }
    expect(car, `a ${look.name} in the traffic`).toBeDefined();
    const street = { model: car!.view.model, tint: car!.view.tint };
    expect(render.views.get(car!.id)?.at(-1)).toMatchObject(street);
    // She stands 6 m ahead of it in its lane, facing it: it stops for her.
    const ahead = car!.vehicle.half.l + 6;
    teleport(session, car!.position.x + Math.sin(car!.yaw) * ahead, car!.position.z + Math.cos(car!.yaw) * ahead, car!.yaw + Math.PI, 0, car!.position.y);
    for (let i = 0; i < 300 && session.sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) step(session);
    expect(session.sim.session.focusPrompt).toBe(TAKE_CAR_PROMPT);
    return { session, render, car: car!, street };
  };
  let stopped: ReturnType<typeof stopCar> | undefined;

  it("shows a street car in its look, and it stops for her", () => {
    stopped = stopCar();
    expect(stopped.render.views.get(stopped.car.id)?.at(-1)).toMatchObject(stopped.street);
  });

  it("keeps a street car's look when she takes it from the traffic and leaves it", () => {
    const { session, render, car, street } = stopped ?? stopCar();
    step(session, press({ interact: true }));
    settle(session, true);
    const mine = session.sim.session.driving! as EntityId;
    expect(mine).not.toBe(car.id);
    for (let i = 0; i < 240; i++) step(session, press({ moveZ: -0.3 }));
    getOut(session);
    const views = render.views.get(mine)!;
    expect(views.length).toBeGreaterThan(0);
    for (const v of views) {
      expect(v).toMatchObject(street);
      expect(lookOf(v)).toBe(look.key);
      expect(closeUpOf(v)).toEqual(worn);
    }
  });
});
