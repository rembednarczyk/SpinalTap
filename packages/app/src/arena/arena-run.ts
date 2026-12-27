import { type AudioPort, type DomainEvents, type DomainState, EventBus, type InputFrame, type RenderPort, WEAPON_CATALOG, grantWeapon, lerp, lerpAngle, typicalWeather } from "@seki/core";
import { RenderSync, Simulation, standingCar } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { WeatherController } from "../controllers/weather";
import { type OwnCarLampsSink, feedOwnCarLamps } from "../presenters/car-lamps";
import { presentCombat } from "../presenters/combat";
import { type PresenterHooks, presenterContext } from "../presenters/context";
import { TimeOfDaySync } from "../presenters/time-of-day";
import { presentWorld } from "../presenters/world";
import { drawWorld } from "../world-view";
import { type ArenaView, type arenaEye, situationEye } from "./arena-camera";
import { arenaChunk, arenaFloor, arenaPoint } from "./place";
import { type Situation, inputsOf } from "./situations";

export interface ArenaOptions {
  /** The hour the clock starts at; the light goes with it. */
  readonly hour: number;
  /** In place of the situation's own. */
  readonly seed?: number;
}

const enemyKey = (i: number): string => `arena-${i + 1}`;

/** Magazines of ammo she has besides the one in her gun. */
const SPARE_MAGAZINES = 3;

/** The part of the player's state a situation is further into the story with than a new game. */
const storyOf = ({ story }: Situation, domain: DomainState): Partial<DomainState> => {
  if (!story) return {};
  const { magazine } = WEAPON_CATALOG[story.weapon];
  const { inventory, equipment, ammo, slot } = grantWeapon(domain, story.weapon, magazine, SPARE_MAGAZINES * magazine);
  return { flags: [...domain.flags, ...story.flags], progression: { ...domain.progression, level: story.level }, inventory, ammo, equipment: { ...equipment, active: slot ?? equipment.active } };
};

/** The situation's world at its start: a new game's, moved to the arena, on her feet in third person. */
export const arenaSimulation = (s: Situation, { hour, seed = s.seed }: ArenaOptions, bus = new EventBus<DomainEvents>()): Simulation => {
  const chunks = [
    arenaChunk(
      s.enemies.map(({ type, x, z, yaw }, i) => ({ kind: "ganger", enemy: type, spawn: { key: enemyKey(i), position: { x, y: 0, z }, yaw, tag: null } })),
      s.covers,
    ),
  ];
  const fresh = Simulation.create({ seed, chunks }).snapshot(null, "arena", "");
  // From a snapshot with her already there, so the arena is what the world streams in first, not the clinic.
  const entities = fresh.entities.map((e) => (e.key === "player" ? { ...e, position: arenaPoint(s.start.x, 0, s.start.z), yaw: s.start.yaw } : e));
  const domain = { ...fresh.domain, ...storyOf(s, fresh.domain), clock: { ...fresh.domain.clock, seconds: hour * 3600 }, preferences: { ...fresh.domain.preferences, cameraMode: "TPP" as const } };
  const cars = s.car ? [standingCar(s.car.model, 0, arenaPoint(s.car.x, 0, s.car.z), s.car.yaw)] : [];
  const sim = Simulation.fromSnapshot({ ...fresh, domain, entities, cars }, bus, "off", "off", chunks);
  // Its people come with the arena's chunk, whole; one hurt from the start is so from here.
  s.enemies.forEach(({ health = 1 }, i) => {
    const e = [...sim.world].find((o) => o.key === enemyKey(i));
    if (e?.health) e.health = { ...e.health, current: Math.round(e.health.max * health) };
  });
  return sim;
};

const SILENT: AudioPort = { play: () => {}, stopAll: () => {} };
/** What the arena has none of: conversations, bags, the death screen, and her own sounds and marks on the HUD, which are all the presenters here ask her id for. */
const NO_PANELS: PresenterHooks = { playerId: () => null, onDialogue: () => {}, onLoot: () => {}, onPlayerDied: () => {}, onDialogueInterrupted: () => {} };
const CLEAR = typicalWeather("clear");

/** What a situation is played on: the port, and what the game's loop hands the renderer past it (`BabylonRenderer` as it is). */
export interface ArenaRender extends RenderPort {
  readonly vehicles: { readonly own: OwnCarLampsSink };
}

/**
 * A situation played on `render` (ADR-0144), of the parts the game draws with: the world, the light, the sky and the
 * presenters of the fight and of the world. No Babylon and no browser here, so a test holds its calls to the game's.
 */
export class ArenaRun {
  readonly bus = new EventBus<DomainEvents>();
  readonly sim: Simulation;
  /** Steps done. */
  steps = 0;
  /** How far between the last two steps the world was last drawn. */
  private alpha = 1;
  private readonly inputs: readonly InputFrame[];
  private readonly view: RenderSync;
  private readonly light: TimeOfDaySync;
  private readonly weather: WeatherController;

  constructor(
    private readonly render: ArenaRender,
    private readonly situation: Situation,
    options: ArenaOptions,
  ) {
    this.inputs = inputsOf(situation);
    this.sim = arenaSimulation(situation, options, this.bus);
    this.view = new RenderSync(render);
    this.light = new TimeOfDaySync(render);
    this.weather = new WeatherController({ sim: () => this.sim, render, audio: SILENT, forced: () => CLEAR });
    const ctx = presenterContext(this.bus, render, SILENT, createUiStore(), NO_PANELS);
    presentCombat(ctx);
    presentWorld(ctx);
    // As the game takes another one's place (`SessionFlow.replaceSimulation`): cleared, the camera's mode, the first frame.
    this.view.reset();
    render.setCameraMode(this.sim.domain.preferences.cameraMode);
    this.draw();
  }

  /** All its steps. */
  get length(): number {
    return this.inputs.length;
  }

  /** One step of the player's input, not drawn yet. */
  advance(): void {
    const input = this.inputs[this.steps];
    if (!input) throw new Error(`arena: the situation has ${this.inputs.length} steps`);
    this.sim.step(input);
    // As the game's loop does each step (`main.tsx`): her car's stop lamps; no stalk here.
    feedOwnCarLamps(this.render.vehicles.own, this.sim, 0);
    this.steps++;
  }

  /** One step, drawn where it ends. */
  step(): void {
    this.advance();
    this.draw();
  }

  /** The world at `alpha` between the last two steps, by default where the last one ends. */
  draw(alpha = 1): void {
    this.alpha = alpha;
    drawWorld(this.view, this.sim, alpha);
    this.weather.frame();
    this.light.frame(this.sim.clock);
  }

  /**
   * The camera of `view` for the world as last drawn: it goes with her, or with the car where there is one, for at its
   * door she changes place at once. Where they are in the picture, that is: off the last step's end they shook against it.
   */
  camera(view: ArenaView): ReturnType<typeof arenaEye> {
    const e = this.situation.car ? this.sim.world.with("car").first : this.sim.player();
    if (!e) throw new Error("arena: nobody for the camera to go with");
    const at = { position: lerp(e.prevPosition, e.position, this.alpha), yaw: lerpAngle(e.prevYaw, e.yaw, this.alpha) };
    return situationEye(this.situation.camera, view, at, (x, z) => arenaFloor(this.sim.world, x, z));
  }
}
