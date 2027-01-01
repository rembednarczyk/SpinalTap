import type { AbstractMesh } from "../../babylon";
import { WET_PROBE_STRENGTH } from "../../npr/toon-environment";
import type { BabylonRenderer } from "../babylon-renderer";
import { SLOW_IN_FLIGHT } from "../gpu-pacer";
import type { Stage } from "../stage";
import { furnitureInView } from "./furniture-in-view";

/**
 * The parts of the city's picture the cost trial takes out one at a time (ADR-0079 E3b, `?koszt=`), and what `?koszt=karta`
 * does to the graphics card in their place: a geometry buffer that stands still, only the furniture in view, two frames in
 * flight in place of three, a wait for each frame. In the order they go out together: the ink hands the scene's multisampling to the pass behind it before the effects leave the chain.
 */
export const CITY_PARTS = ["shadow", "ink", "outline", "post", "wet", "mist", "furniture", "far", "resolution", "still", "tiles", "two", "read"] as const;
export type CityPart = (typeof CITY_PARTS)[number];

export interface CityCostDeps {
  readonly stage: Pick<Stage, "scene" | "engine" | "glow" | "pacer">;
  readonly renderer: Pick<BabylonRenderer, "materials" | "shadow" | "lineArt" | "rig">;
}

/** Street furniture: the props' blocks, near and far, with their halos. */
const FURNITURE = /^props(-|$)/;
/** The blocks past the near band (`MAP_LOD`, 170 m on High) and the towers on the horizon. */
const FAR = /^map-(far|skyline)(-|$)/;

/** Takes parts of the city's picture out of the frame and puts them back as they were; a developer's, the player's game has none of it. */
export class CityCost {
  /** How each part that is out now comes back, in the order they went. */
  private readonly undo: (() => void)[] = [];

  constructor(private readonly deps: CityCostDeps) {
    deps.stage.pacer.weighsThird = false;
  }

  /** The parts `off` out of the frame, every other one in it. */
  only(off: readonly CityPart[]): void {
    for (const back of this.undo.splice(0).reverse()) back();
    for (const part of CITY_PARTS) if (off.includes(part)) this.undo.push(this.takeOut(part));
  }

  private takeOut(part: CityPart): () => void {
    switch (part) {
      case "shadow": return this.shadow();
      case "ink": return this.ink();
      case "outline": return this.outline();
      case "post": return this.post();
      case "wet": return this.wet();
      case "mist": return this.mist();
      case "furniture": return this.hidden(FURNITURE);
      case "far": return this.hidden(FAR);
      case "resolution": return this.pixels();
      case "still": return this.still();
      case "tiles": return furnitureInView(this.deps.stage.scene.meshes, this.deps.stage.scene.frustumPlanes);
      case "two": return this.inFlight(SLOW_IN_FLIGHT);
      case "read": return this.read();
    }
  }

  /** Neither of the two maps is drawn, and the materials look nothing up in them (`strength` 0). */
  private shadow(): () => void {
    const { stage, renderer } = this.deps;
    const { materials, shadow } = renderer;
    const maps = [shadow.texture, shadow.movingTexture];
    const targets = stage.scene.customRenderTargets;
    const at = targets.indexOf(maps[0]!);
    for (const map of maps) targets.splice(targets.indexOf(map), 1);
    const was = materials.setShadow(null);
    if (was) materials.setShadow({ ...was, strength: 0 });
    return () => {
      targets.splice(at, 0, ...maps);
      // The matrix goes on following the player meanwhile.
      const now = materials.setShadow(null);
      if (now && was) materials.setShadow({ ...now, strength: was.strength });
    };
  }

  /** The geometry buffer stands still, and the line art with the contact shade that read it leave the camera. */
  private ink(): () => void {
    const { lineArt, rig } = this.deps.renderer;
    if (!lineArt) return () => {};
    const { camera } = rig;
    const buffer = lineArt.geometryBuffer.getGBuffer();
    const every = buffer.refreshRate;
    // Never again, not `REFRESHRATE_RENDER_ONCE`: that one draws the buffer every frame for as long as any mesh in view is
    // not ready for it, and in the city one never is.
    buffer.refreshRate = Infinity;
    const shade = lineArt.contactShade;
    lineArt.setContactShade(false);
    const pass = lineArt.postProcess;
    const slot = camera._postProcesses.indexOf(pass);
    camera.detachPostProcess(pass);
    // The scene renders into the first pass left: it takes the multisampling over.
    const first = camera._postProcesses.find((p) => p !== null);
    const samples = first?.samples ?? 1;
    if (first) first.samples = pass.samples;
    return () => {
      if (first) first.samples = samples;
      camera.attachPostProcess(pass, slot);
      lineArt.setContactShade(shade);
      buffer.refreshRate = every;
    };
  }

  /**
   * The geometry buffer stands still, and the line art with the contact shade go on reading it. Against `ink` it tells the
   * city drawn a second time from the passes that read it (ADR-0079 K1). The ink of a still camera stays, but for what moves.
   */
  private still(): () => void {
    const buffer = this.deps.renderer.lineArt?.geometryBuffer.getGBuffer();
    if (!buffer) return () => {};
    const every = buffer.refreshRate;
    buffer.refreshRate = Infinity;
    return () => (buffer.refreshRate = every);
  }

  /** The figures' outlines, a second draw of each. */
  private outline(): () => void {
    const outlines = this.deps.stage.scene.getOutlineRenderer();
    outlines.enabled = false;
    return () => (outlines.enabled = true);
  }

  /** The glow and every full-screen pass behind the line art: the grade, FXAA, bloom, sharpening, grain, the scanner's. */
  private post(): () => void {
    const { stage, renderer } = this.deps;
    const { camera } = renderer.rig;
    const chain = camera._postProcesses;
    const ink = renderer.lineArt ? chain.indexOf(renderer.lineArt.postProcess) : -1;
    const passes = chain.flatMap((pass, slot) => (pass && slot > ink ? [{ pass, slot }] : []));
    const glow = stage.glow.isEnabled;
    for (const { pass } of passes) camera.detachPostProcess(pass);
    stage.glow.isEnabled = false;
    return () => {
      for (const { pass, slot } of passes) camera.attachPostProcess(pass, slot);
      stage.glow.isEnabled = glow;
    };
  }

  /** The wet street stays dark and smooth, but mirrors neither the probe nor the lamps. */
  private wet(): () => void {
    const { materials } = this.deps.renderer;
    materials.setEnvironmentStrength(0);
    materials.wet.setMirroring(false);
    return () => {
      materials.setEnvironmentStrength(WET_PROBE_STRENGTH);
      materials.wet.setMirroring(true);
    };
  }

  /** The mist of the neons' light is neither drawn nor read; their light on the walls and the street stays. */
  private mist(): () => void {
    const { neon } = this.deps.renderer.materials;
    neon.misty = false;
    return () => void (neon.misty = true);
  }

  /** The meshes whose name fits, also those built meanwhile, out of every pass. */
  private hidden(name: RegExp): () => void {
    const { scene } = this.deps.stage;
    const out: AbstractMesh[] = [];
    const hide = (m: AbstractMesh) => {
      if (!name.test(m.name) || !m.isVisible) return;
      m.isVisible = false;
      out.push(m);
    };
    scene.meshes.forEach(hide);
    const built = scene.onNewMeshAddedObservable.add(hide);
    return () => {
      scene.onNewMeshAddedObservable.remove(built);
      for (const m of out) m.isVisible = true;
    };
  }

  /** Half of the pixels. */
  private pixels(): () => void {
    const { engine } = this.deps.stage;
    const level = engine.getHardwareScalingLevel();
    const scale = (to: number) => {
      engine.setHardwareScalingLevel(to);
      engine.resize();
    };
    scale(level * Math.SQRT2);
    return () => scale(level);
  }

  /** The pacer lets the card fall `frames` behind in place of its own number. */
  private inFlight(frames: number): () => void {
    const { pacer } = this.deps.stage;
    const own = pacer.maxInFlight;
    pacer.maxInFlight = frames;
    return () => (pacer.maxInFlight = own);
  }

  /** Every frame waits for the card to finish it. */
  private read(): () => void {
    const { onAfterRenderObservable } = this.deps.stage.scene;
    const reading = onAfterRenderObservable.add(() => this.waitForCard());
    return () => onAfterRenderObservable.remove(reading);
  }

  /** Reads a pixel of the picture back, which the card can give only once it is drawn; the cost trial counts it as asking the card. */
  waitForCard(): void {
    void this.deps.stage.engine.readPixels(0, 0, 1, 1);
  }
}
