import type { PrepareStage, Vec3 } from "@seki/core";
import type { GeometryBufferRenderer } from "../babylon";
import type { MoonShadow } from "../npr/moon-shadow";
import type { ToonMaterials } from "../npr/toon-material";
import type { CharacterViews } from "./character-views";
import type { CharacterModelManifest } from "./model-library";
import { prepareMapContent } from "./mapcity/content-prep";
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
  /** Near cells of the map city still waiting for their detailed buildings. */
  readonly cityWaiting: () => number;
  /** The line art's geometry buffer, if the quality draws it: its effects compile behind the loading screen too. */
  readonly gbuffer: GeometryBufferRenderer | null;
}

/**
 * What a game loads before it starts, behind the `BabylonRenderer` facade (ADR-0057): the model
 * manifests of the characters and the weapons, and the loading screen's work that waits for them.
 */
export class RendererLoading {
  private readonly prep: StartPrep;
  private modelManifest: Promise<unknown> = Promise.resolve();
  /** Starts so far: only the latest one, not cancelled, fetches the rest in the background. */
  private runs = 0;

  constructor(private readonly deps: RendererLoadingDeps) {
    const modelFiles = () => this.modelManifest.then(() => deps.characters.modelLoading.start());
    const passesReady = scenePassesReady(deps.stage.scene, deps.gbuffer, () => deps.characters.modelLoading.meshes());
    this.prep = sceneStartPrep({ stage: deps.stage, modelFiles, cityKit: deps.cityKit, cityWaiting: deps.cityWaiting, passesReady, content: prepareMapContent });
  }

  /** The start of a game behind the loading screen (ADR-0057); the moon shadow goes on `at` first. */
  prepare(at: Vec3, onProgress: (done: number, stage: PrepareStage) => void): Promise<void> {
    const moved = this.deps.shadow.update(at);
    if (moved) this.deps.materials.setShadowMatrix(moved);
    const run = ++this.runs;
    return this.prep.run(onProgress).then(() => {
      // Once the game is on screen, the files the start left out (ADR-0076 stage 4a). A start that
      // a newer one or the title replaced fetches none, and its fetch under way stops before the
      // next file (the one on its way finishes: the library keeps it for whoever asks next).
      const live = () => run === this.runs;
      if (live()) void this.deps.characters.modelLoading.rest(live);
    });
  }

  /**
   * The game is stepped by hand (the app's fixed-step loop paused: tests that `freeze` and `step`,
   * the reference still): the city builds whole, as behind the loading screen. Its slices are for
   * play; under SwiftShader a frame takes a second and its tenth built a cell or two, so a
   * teleport's shot waited 37–43 s on the queue against 20–23 s before (#1355, `glitch-shots`).
   */
  stepped = false;

  /** The map city builds every cell due in this frame, not a slice of it (ADR-0115 commit 5): behind the loading screen or while the game is stepped by hand. */
  get whole(): boolean {
    return this.prep.active || this.stepped;
  }

  /** The start under way leads nowhere any more (back to the title). */
  cancel(): void {
    this.runs++;
    this.prep.cancel();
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

  /** Imported character models (models/manifest.json); characters on screen are dressed too. */
  setCharacterModels(manifest: CharacterModelManifest): void {
    this.deps.characters.setCharacterModels(manifest);
  }

  /** The manifest once it arrives (ADR-0057): the loading screen waits for it, then for its files. */
  loadCharacterModels(manifest: Promise<CharacterModelManifest>): void {
    this.modelManifest = manifest.then((m) => Object.keys(m).length > 0 && this.setCharacterModels(m), () => {});
  }
}
