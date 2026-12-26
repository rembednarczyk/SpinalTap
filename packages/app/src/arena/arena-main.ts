import { type Vec3, degToRad } from "@seki/core";
import { BabylonRenderer, Stage, captureFrame } from "@seki/engine";
import { SIM_DT, SeededRandom, rayGeometry } from "@seki/sim";
import { DEFAULT_SETTINGS } from "@seki/ui";
import { loadCast } from "../boot-cast";
import { bootParams } from "../boot-params";
import { gameRendererOptions } from "../game-renderer";
import { bindGameplayFx } from "../presenters/gameplay-fx";
import { graphicsEffectsOfSettings } from "../presenters/graphics-effects";
import { applyEffects } from "../settings";
import { connectWorldRays } from "../world-rays";
import { ARENA_FOV_DEG, type ArenaView, arenaEye } from "./arena-camera";
import { type ArenaOptions, ArenaRun } from "./arena-run";
import { countFetches, untilQuiet } from "./quiet";
import { type ArenaFrame, SITUATIONS, type SituationId, SITUATION_IDS, framesOf, isSituation } from "./situations";

/**
 * `?arena=<situation>` (ADR-0144): a situation of the game's mechanics on the arena, step by step and drawn on demand, by
 * the renderer and the parts the game draws with. `&godzina=<n>` sets the hour, `&seed=<n>` another seed; the rest of the
 * address is the game's (`?quality=`, `?look=`, `?models=`). The strips of `pnpm podglad --arena` are made of it.
 */
export interface ArenaApi {
  /** Loaded and compiled; the situation of the address stands at its start. */
  ready: boolean;
  readonly situations: readonly string[];
  /** Width of a situation's picture for its height; what is wider may be cut off its sides. */
  aspect(name: string): number;
  /** A situation from its start, in place of the one before: the pictures it has. */
  open(name: string, options?: Partial<ArenaOptions>): Promise<readonly ArenaFrame[]>;
  /** Plays on to the picture `frame` of the open situation and gives it from `view`, a PNG as a data URL. */
  shoot(frame: number, view: ArenaView): string;
}

declare global {
  interface Window {
    __arena?: ArenaApi;
  }
}

const NOON = 13;
/** Frames drawn for a picture: the first moves the camera's shadow and light, the last is what is read. */
const DRAWS = 2;

const fetches = countFetches(window);
const params = new URLSearchParams(location.search);
const boot = bootParams(location.search);
const settings = DEFAULT_SETTINGS;
const quality = boot.quality ?? settings.quality;
const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const stage = new Stage(canvas, { reference: false, quality });
// No building, no street and no car stands here: the city's files would only hold the start up.
const renderer = new BabylonRenderer(stage, gameRendererOptions({ ...boot, city: false }, document.baseURI));
renderer.rig.horizontalFov = degToRad(ARENA_FOV_DEG);
// The grain is drawn afresh each frame; held, the same moment is the same picture.
renderer.grading.pipeline.grain.animated = false;
applyEffects(renderer, settings);
renderer.setGraphicsOptions({ effects: graphicsEffectsOfSettings({ ...settings, quality }) });
if (boot.models !== null) loadCast({ renderer, preview: { setModels: () => {}, warm: () => {} } }, boot.models, boot.textures ?? settings.characterTextures, document.baseURI);

let run: ArenaRun;
let open: SituationId;
connectWorldRays(renderer, () => run.sim);

const DOWN: Vec3 = { x: 0, y: -1, z: 0 };
/** How far over her the ground is looked for: a flight of steps ahead of her, not a roof. */
const ABOVE = 4;

const look = (view: ArenaView): void => {
  const p = run.sim.player();
  if (!p) return;
  const top = p.position.y + ABOVE;
  const floorAt = (x: number, z: number) => top - (rayGeometry(run.sim.world, { x, y: top, z }, DOWN, top + 1) ?? top);
  const { eye, target } = arenaEye(view, p.position, p.yaw, SITUATIONS[open].camera, floorAt);
  renderer.rig.setReferenceView(eye, target);
};

const start = (id: SituationId, options: Partial<ArenaOptions>): void => {
  const seed = options.seed ?? boot.seed ?? SITUATIONS[id].seed;
  // The engine's own chance (a face's blinks), the same in every run of the page's situation.
  const random = new SeededRandom(seed);
  Math.random = () => random.next();
  open = id;
  run = new ArenaRun(renderer, SITUATIONS[id], { hour: options.hour ?? Number(params.get("godzina") ?? NOON), seed });
  bindGameplayFx(run.bus, renderer.effects, () => run.sim.player()?.id);
  look("bok");
};

const named = (name: string): SituationId => {
  if (!isSituation(name)) throw new Error(`arena: ${name}? (${SITUATION_IDS.join(", ")})`);
  return name;
};

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const api: ArenaApi = {
  ready: false,
  situations: SITUATION_IDS,
  aspect: (name) => SITUATIONS[named(name)].camera.aspect,
  async open(name, options = {}) {
    const id = named(name);
    start(id, options);
    await untilQuiet(
      () => fetches() > 0 || stage.scene.isLoading || renderer.stats.modelsLoading > 0,
      () => (renderer.frame(0), nextFrame()),
    );
    return framesOf(SITUATIONS[id]);
  },
  shoot(frame, view) {
    const to = framesOf(SITUATIONS[open])[frame];
    if (!to || to.step < run.steps) throw new Error(`arena: no picture ${frame} ahead in ${open}`);
    while (run.steps < to.step) {
      run.step();
      look("bok");
      renderer.frame(SIM_DT);
    }
    look(view);
    for (let i = 0; i < DRAWS; i++) {
      renderer.frame(0);
      stage.scene.render();
    }
    return captureFrame(stage);
  },
};

// The address's situation is on the arena while the renderer prepares, so its figures' files and shaders come first.
const first = named(params.get("arena") || SITUATION_IDS[0]!);
start(first, {});
renderer.loading.stepped = true;
stage.engine.runRenderLoop(() => renderer.frame(SIM_DT));
await renderer.prepare(run!.sim.player()!.position, () => {});
stage.engine.stopRenderLoop();
await api.open(first);
api.ready = true;
window.__arena = api;
