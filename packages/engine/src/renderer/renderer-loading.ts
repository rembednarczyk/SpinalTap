import { type PrepareStage, SCENERY_NEAR_RADIUS, type Vec3 } from "@seki/core";
import type { BaseTexture, GeometryBufferRenderer } from "../babylon";
import { type FileRetries, fileRetriesOf } from "../file-retry";
import type { MoonShadow } from "../npr/moon-shadow";
import type { ToonMaterials } from "../npr/toon-material";
import type { CharacterViews } from "./character-views";
import { modelBytesOf } from "./model-bytes";
import { type Ktx2Source, compressedModelBytes } from "./model-ktx2";
import type { CharacterModelManifest } from "./model-library";
import { prepareMapContent } from "./mapcity/content-prep";
import { type DetailPace, frameSlice } from "./mapcity/frame-slice";
import type { P2 } from "./mapcity/polygon";
import { scenePassesReady } from "./pass-warmup";
import { type StartPrep, sceneStartPrep } from "./start-prep";
import type { Stage } from "./stage";
import type { WeaponManifest } from "./weapon-mount";

export interface RendererLoadingDeps {
  readonly stage: Stage;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow;
  readonly characters: CharacterViews;
  /** The city kit and the facade props have loaded or failed. */
  readonly cityKit: () => Promise<unknown>;
  /** Of them, what the city's detail is baked with: the kit and the props files, without the textures. At once without it. */
  readonly props?: () => Promise<unknown>;
  /** Near cells of the map city still waiting for their detailed buildings. */
  readonly cityWaiting: () => number;
  /** The line art's geometry buffer, if the quality draws it: its effects compile behind the loading screen too. */
  readonly gbuffer: GeometryBufferRenderer | null;
}

/** How much of the map city a renderer frame builds, and round where (`MapCity.flush`). */
export interface CityBuild {
  /** Milliseconds for the cells and the drones' lanes; Infinity: every cell due. A finite `reach` builds every cell due within it. */
  readonly slice: number;
  readonly from: P2;
  /** Metres from `from`: the cells beyond wait for the game's frames. */
  readonly reach: number;
}

/**
 * The reach of the start's city behind the loading screen (ADR-0115 B1): the scenery's near ring,
 * the ground's farthest level of detail plus a margin. It holds all a first frame shows: the
 * camera draws to 320 m straight ahead; the corners of its far plane reach across the ground to
 * some 500 m on foot at the widest field of view in the options (100°, 16:9), 537 m sprinting and
 * 593 m in the car at its full widening (`WIDEN` 0.22). The ground, water, signs and detail of a
 * cell go to 650 m at most; beyond it only the cells' far blocks. The margin is 107 m at worst,
 * some 11 m for a ground that juts 96 m out of its cell (the most on the map, #1376's check).
 */
export const START_REACH = SCENERY_NEAR_RADIUS;

/**
 * What the map city builds in a frame (ADR-0115 commit 5 and B1): every cell due in a game stepped
 * by hand and in the reference frame; behind the loading screen (`start`, the player's place) every
 * cell within `START_REACH` of it, the rest left for the game; behind a fixed camera (`backdrop`:
 * the title's, the Lublin preview's) every cell within `START_REACH` of it or within its far plane
 * `far`, if that draws farther (the preview's 1500 m), and none beyond (G-1121: the title's first
 * frame built the whole near ring, 16-19 s under SwiftShader; its camera draws to 320 m); in play a
 * slice of the frame, nearest the `place` the frame centres on first. Streaming as Unreal's World
 * Partition does it: the cells round the streaming source block the start, the rest stream in during play.
 */
export const cityBuild = (whole: boolean, start: P2 | null, place: P2, frameMs: number, backdrop: P2 | null = null, far = 0): CityBuild => {
  if (whole) return { slice: Infinity, from: place, reach: Infinity };
  if (start) return { slice: Infinity, from: start, reach: START_REACH };
  if (backdrop) return { slice: frameSlice(frameMs), from: backdrop, reach: Math.max(START_REACH, far) };
  return { slice: frameSlice(frameMs), from: place, reach: Infinity };
};

/**
 * What a game loads before it starts, behind the `BabylonRenderer` facade (ADR-0057): the model
 * manifests of the characters and the weapons, and the loading screen's work that waits for them.
 */
export class RendererLoading {
  private readonly prep: StartPrep;
  private modelManifest: Promise<unknown> = Promise.resolve();
  /** Starts so far: only the latest one, not cancelled, fetches the rest in the background. */
  private runs = 0;
  /** The game the latest start led to, once it is on screen: whether it still is. */
  private playing: () => boolean = () => false;
  /** Where the latest start puts the player: the city round it builds behind the loading screen. */
  private at: P2 = { x: 0, z: 0 };
  /** The latest start's props have not come yet (nor failed). */
  private propsOut = false;
  /** Whether the garments of the characters the latest start found in the scene are still on their first way. */
  private clothes = () => false;

  constructor(private readonly deps: RendererLoadingDeps) {
    const modelFiles = () =>
      this.modelManifest.then(() => {
        const { modelLoading } = deps.characters;
        this.clothes = modelLoading.clothes();
        return modelLoading.start();
      });
    const passesReady = scenePassesReady(deps.stage.scene, deps.gbuffer, () => deps.characters.modelLoading.meshes());
    this.prep = sceneStartPrep({ stage: deps.stage, modelFiles, cityKit: deps.cityKit, cityWaiting: deps.cityWaiting, clothesComing: () => this.clothes(), passesReady, content: prepareMapContent });
  }

  /** The start of a game behind the loading screen (ADR-0057); the moon shadow goes on `at` first. */
  prepare(at: Vec3, onProgress: (done: number, stage: PrepareStage) => void): Promise<void> {
    const moved = this.deps.shadow.update(at);
    if (moved) this.deps.materials.setShadowMatrix(moved);
    this.at = { x: at.x, z: at.z };
    const run = ++this.runs;
    const props = this.deps.props?.();
    this.propsOut = props !== undefined;
    this.clothes = () => false;
    const settled = () => run === this.runs && (this.propsOut = false);
    void props?.then(settled, settled);
    return this.prep.run(onProgress).then(() => {
      // Once the game is on screen, the files the start left out (ADR-0076 stage 4a). A start that
      // a newer one or the title replaced fetches none, and its fetch under way stops before the
      // next file (the one on its way finishes: the library keeps it for whoever asks next).
      const live = () => run === this.runs;
      if (!live()) return;
      this.playing = live;
      void this.deps.characters.modelLoading.rest(live);
    });
  }

  /**
   * The game is stepped by hand (the app's fixed-step loop paused: tests that `freeze` and `step`,
   * the reference still): the city builds whole, as behind the loading screen. Its slices are for
   * play; under SwiftShader a frame takes a second and its tenth built a cell or two, so a
   * teleport's shot waited 37–43 s on the queue against 20–23 s before (#1355, `glitch-shots`).
   */
  stepped = false;

  /**
   * What the map city builds in this frame (`cityBuild`): every cell due while the game is stepped by
   * hand (or in the reference frame, `reference`); behind the loading screen those round the start;
   * behind the title those round its fixed camera (`backdrop`, to its far plane `far`); in play a slice of the frame (ADR-0115 commit 5 and B1).
   */
  cityBuild(reference: boolean, place: P2, frameMs: number, backdrop: P2 | null = null, far = 0): CityBuild {
    return cityBuild(this.stepped || reference, this.prep.active ? this.at : null, place, frameMs, backdrop, far);
  }

  /** How the map city builds its detail in this frame (`MapCity.pace`). */
  get pace(): DetailPace {
    if (this.stepped) return "whole";
    if (!this.prep.active) return "play";
    return this.propsOut && this.prep.awaitsFiles ? "hold" : "start";
  }

  /** The start under way leads nowhere any more (back to the title). */
  cancel(): void {
    this.runs++;
    this.prep.cancel();
  }

  /** The textures of the model files in memory now, characters' and weapons'. */
  castTextures(): readonly BaseTexture[] {
    return this.deps.characters.modelLoading.textures();
  }

  /** Drives the stages that wait on frames; called at the end of every frame. */
  tick(): void {
    this.prep.tick();
  }

  /**
   * Weapon models (glTF) that replace the placeholder box pistols in hands, holsters, the FPP
   * viewmodel and the hands of imported characters. Characters on screen are re-armed.
   */
  setWeaponModels(manifest: WeaponManifest): void {
    this.deps.characters.setWeaponModels(manifest);
  }

  /** Compressed textures of the character files (the setting or `?tekstury=ktx2`, ADR-0076); called before the first model is asked for. */
  compressTextures(source: Ktx2Source): void {
    const { engine } = this.deps.stage;
    modelBytesOf(engine).source = compressedModelBytes(engine, source);
  }

  /** When to ask again for the files that failed, on the frames' time. */
  get retries(): FileRetries {
    return fileRetriesOf(this.deps.stage.engine);
  }

  /** Imported character models (models/manifest.json); characters on screen are dressed too. In play (a manifest that came late, G-2129) the files the start left out follow. */
  setCharacterModels(manifest: CharacterModelManifest): void {
    this.deps.characters.setCharacterModels(manifest);
    if (this.playing()) void this.deps.characters.modelLoading.rest(this.playing);
  }

  /** The manifest once it arrives (ADR-0057): the loading screen waits for it, then for its files (`ktx2`: with compressed textures). */
  loadCharacterModels(manifest: Promise<CharacterModelManifest>, ktx2: Ktx2Source | null = null): void {
    if (ktx2) this.compressTextures(ktx2);
    this.modelManifest = manifest.then((m) => Object.keys(m).length > 0 && this.setCharacterModels(m), () => {});
  }
}
