import { type AudioPort, type DomainEvents, type DomainState, EventBus, type InputFrame, type RenderPort, WEAPON_CATALOG, grantWeapon, typicalWeather } from "@seki/core";
import { RenderSync, SIM_HZ, Simulation, standingCar } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { WeatherController } from "../controllers/weather";
import { presentCombat } from "../presenters/combat";
import { type PresenterHooks, presenterContext } from "../presenters/context";
import { TimeOfDaySync } from "../presenters/time-of-day";
import { presentWorld } from "../presenters/world";
import { drawWorld } from "../world-view";
import { arenaChunk, arenaPoint } from "./place";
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
/** What the arena has none of: conversations, bags, the death screen. */
const NO_PANELS: Omit<PresenterHooks, "playerId" | "playSeconds"> = { onDialogue: () => {}, onLoot: () => {}, onPlayerDied: () => {}, onDialogueInterrupted: () => {} };
const CLEAR = typicalWeather("clear");

/**
 * A situation played on `render` (ADR-0144), of the parts the game draws with: the world, the light, the sky and the
 * presenters of the fight and of the world. No Babylon and no browser here, so a test holds its calls to the game's.
 */
export class ArenaRun {
  readonly bus = new EventBus<DomainEvents>();
  readonly sim: Simulation;
  /** Steps done. */
  steps = 0;
  private readonly inputs: readonly InputFrame[];
  private readonly view: RenderSync;
  private readonly light: TimeOfDaySync;
  private readonly weather: WeatherController;

  constructor(render: RenderPort, situation: Situation, options: ArenaOptions) {
    this.inputs = inputsOf(situation);
    this.sim = arenaSimulation(situation, options, this.bus);
    this.view = new RenderSync(render);
    this.light = new TimeOfDaySync(render);
    this.weather = new WeatherController({ sim: () => this.sim, render, audio: SILENT, forced: () => CLEAR });
    const hooks: PresenterHooks = { ...NO_PANELS, playerId: () => this.sim.player()?.id ?? null, playSeconds: () => this.sim.tick / SIM_HZ };
    const ctx = presenterContext(this.bus, render, SILENT, createUiStore(), hooks);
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
    this.steps++;
  }

  /** One step, drawn where it ends. */
  step(): void {
    this.advance();
    this.draw();
  }

  /** The world at `alpha` between the last two steps, by default where the last one ends. */
  draw(alpha = 1): void {
    drawWorld(this.view, this.sim, alpha);
    this.weather.frame();
    this.light.frame(this.sim.clock);
  }
}
