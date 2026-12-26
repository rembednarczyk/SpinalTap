import { BabylonRenderer, Stage, captureFrame } from "@seki/engine";
import { SIM_DT, SeededRandom } from "@seki/sim";
import { DEFAULT_SETTINGS } from "@seki/ui";
import { loadCast } from "../boot-cast";
import { bootParams } from "../boot-params";
import { bootLocale } from "../boot-start";
import { gameRendererOptions } from "../game-renderer";
import { bindGameplayFx } from "../presenters/gameplay-fx";
import { graphicsEffectsOfSettings } from "../presenters/graphics-effects";
import { applyEffects, defaultRenderResolution } from "../settings";
import { connectWorldRays } from "../world-rays";
import { type ArenaView, arenaFov, situationEye } from "./arena-camera";
import { arenaAddress, arenaSearch, situationNamed } from "./arena-address";
import { arenaPanel } from "./arena-panel";
import { ArenaPlay } from "./arena-play";
import { type ArenaOptions, ArenaRun } from "./arena-run";
import { arenaFloor } from "./place";
import { countFetches, untilQuiet } from "./quiet";
import { type ArenaFrame, SITUATIONS, type SituationId, framesOf } from "./situations";

/**
 * `?arena=<situation>` (ADR-0144): a situation of the game's mechanics on the arena, played from its panel or drawn on
 * demand, by the renderer and the parts the game draws with. `&godzina=<n>` sets the hour, `&seed=<n>` another seed; the
 * rest of the address is the game's (`?quality=`, `?look=`, `?models=`). The strips of `pnpm podglad --arena` are made of it.
 */
export interface ArenaApi {
  /** Loaded and compiled; the situation of the address stands at its start. */
  ready: boolean;
  /** Width of a situation's picture for its height; a narrower window shows it smaller. */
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

const storage = ((): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();
const fetches = countFetches(window);
const boot = bootParams(location.search);
const address = arenaAddress(location.search);
const touch = boot.touch || window.matchMedia("(pointer: coarse)").matches;
const settings = { ...DEFAULT_SETTINGS, renderResolution: defaultRenderResolution(touch, window.devicePixelRatio) };
const quality = boot.quality ?? settings.quality;
const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const stage = new Stage(canvas, { reference: false, quality });
// Of the city's files only those of the car of `auto`: the rest would hold the start up, nothing else of the city stands here.
const options = gameRendererOptions(boot, document.baseURI);
const renderer = new BabylonRenderer(stage, { ...options, cityProps: [options.cityProps ?? []].flat().filter((url) => /\/(vehicle-props|veh-koziol-hi)\.glb$/.test(url)) });
// The grain is drawn afresh each frame; held, it adds no difference between two pictures of a moment.
renderer.grading.pipeline.grain.animated = false;
applyEffects(renderer, settings);
renderer.setGraphicsOptions({ effects: graphicsEffectsOfSettings({ ...settings, quality }), resolution: settings.renderResolution });
if (boot.models !== null) loadCast({ renderer, preview: { setModels: () => {}, warm: () => {} } }, boot.models, boot.textures ?? settings.characterTextures, document.baseURI);

let run: ArenaRun;
let open: SituationId;
connectWorldRays(renderer, () => run.sim);

const look = (view: ArenaView): void => {
  renderer.rig.horizontalFov = arenaFov(canvas.clientWidth / canvas.clientHeight, SITUATIONS[open].camera.aspect);
  const p = run.sim.player();
  if (!p) return;
  const { eye, target } = situationEye(SITUATIONS[open].camera, view, p, (x, z) => arenaFloor(run.sim.world, x, z));
  renderer.rig.setReferenceView(eye, target);
};

const start = (id: SituationId, hour: number, seed = boot.seed ?? SITUATIONS[id].seed): void => {
  // The engine's own chance, from the situation's seed. The eyes still differ between two openings: a model comes back
  // from the engine's pool with its face's count to the next blink, and the chance it was made with.
  const random = new SeededRandom(seed);
  Math.random = () => random.next();
  open = id;
  run = new ArenaRun(renderer, SITUATIONS[id], { hour, seed });
  bindGameplayFx(run.bus, renderer.effects, () => run.sim.player()?.id);
  look("bok");
};

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** The moment as it stands, twice: the first moves the camera's shadow and light, the second is what is seen. */
const drawn = (): void => {
  for (let i = 0; i < 2; i++) {
    renderer.frame(0);
    stage.scene.render();
  }
};

const play = new ArenaPlay(
  {
    async open(id, hour, seed) {
      start(id, hour, seed);
      await untilQuiet(
        () => fetches() > 0 || stage.scene.isLoading || renderer.stats.modelsLoading + renderer.stats.garmentsLoading > 0,
        () => (renderer.frame(0), nextFrame()),
      );
      return run.length;
    },
    advance: () => run.advance(),
    draw(view, alpha, seconds, steps) {
      if (seconds === 0) {
        look(view);
        return drawn();
      }
      run.draw(alpha);
      look(view);
      renderer.frame(seconds, steps * SIM_DT);
      stage.scene.render();
    },
  },
  address,
);

const api: ArenaApi = {
  ready: false,
  aspect: (name) => SITUATIONS[situationNamed(name)].camera.aspect,
  async open(name, { hour = play.state.hour, seed } = {}) {
    const situation = situationNamed(name);
    await play.open({ situation, hour, ...(seed === undefined ? {} : { seed }) });
    return framesOf(SITUATIONS[situation]);
  },
  shoot(frame, view) {
    play.pause();
    const to = framesOf(SITUATIONS[open])[frame];
    if (!to || to.step < run.steps) throw new Error(`arena: no picture ${frame} ahead in ${open}`);
    while (run.steps < to.step) {
      run.step();
      look("bok");
      renderer.frame(SIM_DT);
    }
    look(view);
    drawn();
    play.stand(run.steps);
    return captureFrame(stage);
  },
};

// The address's situation is on the arena while the renderer prepares, so its figures' files and shaders come first.
start(address.situation, address.hour);
renderer.loading.stepped = true;
stage.engine.runRenderLoop(() => renderer.frame(SIM_DT));
await renderer.prepare(run!.sim.player()!.position, () => {});
stage.engine.stopRenderLoop();
await play.open();

arenaPanel(document, bootLocale(storage), play);
const shown = play.onChange;
play.onChange = (s) => {
  shown(s);
  // The address keeps up, so the link in the browser's bar opens what is on.
  const search = arenaSearch(location.search, s);
  if (search !== location.search) history.replaceState(null, "", search);
};
window.addEventListener("resize", () => play.redraw());
let last = performance.now();
const tick = (now: number): void => {
  requestAnimationFrame(tick);
  play.frame((now - last) / 1000);
  last = now;
};
requestAnimationFrame(tick);
api.ready = true;
window.__arena = api;
