import type { StageAct } from "@seki/sim";
import { STAGE } from "@seki/sim";
import { Constants, type Mesh, type Scene, ShaderMaterial } from "../../babylon";
import type { ToonMaterials } from "../../npr/toon-material";
import { sinkToMesh } from "../dressing";
import { MeshSink } from "../mesh-sink";
import { CkStageState } from "./ck-stage-lights";
import { FILM_KIND, onLounger, planFilm, planLoungers, planProjector } from "./ck-stage-plan";

const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec2 uv2;
uniform mat4 viewProjection;
varying vec2 vUV;
varying float vKind;
void main(void) {
  vUV = uv;
  vKind = uv2.x;
  gl_Position = viewProjection * vec4(position, 1.0);
}`;

/*
 * The beam fades from the lens to the wall and grows over its first metre; the picture is a film of slow soft shapes
 * in warm and cool light with a dark rim, no flicker (ADR-0028: the picture changes slowly).
 */
const FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
varying float vKind;
uniform float time;
void main(void) {
  if (vKind < ${FILM_KIND.beam + 0.5}) {
    float z = clamp(vUV.x, 0.0, 1.0);
    float a = 0.09 * pow(1.0 - z, 0.8) * smoothstep(0.0, 0.07, z);
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * a, 1.0);
    return;
  }
  vec2 p = vUV;
  float t = time * 0.25;
  float shape = 0.5 + 0.5 * sin(p.x * 5.0 + t) * cos(p.y * 4.0 - t * 1.3);
  vec3 film = mix(vec3(0.35, 0.45, 0.7), vec3(1.0, 0.8, 0.55), shape);
  float rim = smoothstep(0.0, 0.04, p.x) * smoothstep(0.0, 0.04, 1.0 - p.x) * smoothstep(0.0, 0.05, p.y) * smoothstep(0.0, 0.05, 1.0 - p.y);
  gl_FragColor = vec4(film * 0.75 * rim, 1.0);
}`;

/** The square's things are made once the eye is this near the stage (m), so a game elsewhere never reads its ground. */
export const BUILD_REACH = 200;

/**
 * The square before Centrum Kultury in the picture (ADR-0111 stage 3a): its projector and its loungers (two meshes of the
 * dressing's material, both out only while the film is on, G-1830 and G-1846), the film's beam and picture (one additive
 * mesh, on only while the film is on) and the lights of `CkStageState`. The app feeds what is on (`set`) from the simulation's programme each frame.
 */
export class CkStageView {
  private readonly state: CkStageState;
  private projector: Mesh | null = null;
  private loungers: Mesh | null = null;
  /** Whether the loungers were out last frame. */
  private out = false;
  private film: Mesh | null = null;
  private filmMaterial: ShaderMaterial | null = null;
  private time = 0;

  /**
   * The scene and the materials asked for when first needed: the renderer makes this view before them. `onLoungersOut`
   * runs each time the loungers come out (made with the film on, or the film starting): who sat down near them before has
   * its seat looked at again (no stool on a lounger).
   */
  constructor(
    private readonly scene: () => Scene,
    private readonly materials: () => ToonMaterials,
    private readonly onLoungersOut: () => void = () => {},
  ) {
    this.state = new CkStageState({ addLight: (k, l) => materials().addLight(k, l), removeLight: (k) => materials().removeLight(k) });
  }

  /** The acts on now (null at night), from the simulation's `stageShow`. */
  set(acts: readonly StageAct[] | null): void {
    this.state.set(acts);
  }

  setDaylight(day: number): void {
    this.state.setDaylight(day);
  }

  /** Whether one sitting down at (x, z) sits on a lounger of the square (made, the film on): it brings no stool of its own then. */
  seatAt(x: number, z: number): boolean {
    return this.loungers !== null && this.state.look.film && onLounger(x, z);
  }

  /**
   * Each frame: the things made once the eye comes near, the film shown while it is on, the lights near the eye; `city`
   * false (no map city, or in a closed hall, ADR-0082 §3.8) hides them all.
   */
  frame(eye: { readonly x: number; readonly z: number }, dt: number, city: boolean): void {
    if (!this.projector && city && Math.hypot(eye.x - STAGE.x, eye.z - STAGE.z) < BUILD_REACH) this.build();
    if (!this.projector) return;
    const film = city && this.state.look.film;
    this.projector.setEnabled(film);
    this.film?.setEnabled(film);
    this.loungers?.setEnabled(film);
    if (film && !this.out) this.onLoungersOut();
    this.out = film;
    if (film && this.filmMaterial) {
      this.time += dt;
      this.filmMaterial.setFloat("time", this.time);
    }
    this.state.update(eye, city);
  }

  private build(): void {
    const projector = new MeshSink();
    planProjector(projector);
    const scene = this.scene();
    this.projector = sinkToMesh(scene, "ck-stage-projector", projector);
    this.projector.material = this.materials().get("dressing");
    const loungers = new MeshSink();
    planLoungers(loungers);
    this.loungers = sinkToMesh(scene, "ck-stage-loungers", loungers);
    this.loungers.material = this.materials().get("dressing");
    this.loungers.setEnabled(false);
    const film = new MeshSink();
    planFilm(film);
    const mesh = sinkToMesh(scene, "ck-stage-film", film, true);
    const m = new ShaderMaterial("ck-stage-film", scene, { vertexSource: VERTEX, fragmentSource: FRAGMENT }, {
      attributes: ["position", "uv", "uv2"],
      uniforms: ["viewProjection", "time"],
      needAlphaBlending: true,
    });
    m.alphaMode = Constants.ALPHA_ONEONE;
    // No depth written: out of the G-buffer (no ink), as the cars' beams (`VehicleHeadlights`).
    m.disableDepthWrite = true;
    m.backFaceCulling = false;
    m.setFloat("time", 0);
    mesh.material = m;
    mesh.setEnabled(false);
    this.film = mesh;
    this.filmMaterial = m;
  }

  /** What the square shows now and the lights registered (tests, debug). */
  get debug(): { readonly film: boolean; readonly stageLight: boolean; readonly lights: readonly string[]; readonly built: boolean; readonly loungers: boolean } {
    return { ...this.state.look, lights: this.state.lightsOn, built: this.projector !== null, loungers: this.out };
  }
}
