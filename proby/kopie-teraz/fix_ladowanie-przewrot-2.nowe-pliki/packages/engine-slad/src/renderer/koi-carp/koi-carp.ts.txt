import { BoundingInfo, Color3, Constants, MeshClass, type Mesh, type Scene, ShaderMaterial, StandardMaterial, Vector3 } from "../../babylon";
import { marksScene } from "../../npr/city-look";
import { LightMark } from "../../npr/light-mark";
import type { ToonMaterials } from "../../npr/toon-material";
import { SUPER_MARK } from "../../npr/toon-panes";
import { sinkToMesh } from "../dressing";
import { HALO, tubeTexture } from "../koi-sign";
import { type Flight, FLIGHT, coversAt, flightAt, neonAt, spineAt, startAt, waveAt } from "./carp-flight";
import { HOLO_VERTEX, holoFragment, planHologram } from "./carp-hologram";
import { type CarpPlan, SHOWN, type Part, beat, outline, planCarp } from "./carp-sculpture";
import { LONG, REST } from "./carp-shape";

/** From how far its fins are moved (m), and the least share of the daylight that is day for its paint. */
const NEAR = 170;
const DAY = 0.5;
/** The seconds of the world's clock to one of the player's. */
const PER_SECOND = 60;
/** What the wave's light does to the paint of the scales it goes by: times so much more, and so much coral over it. */
const WAVE_LIGHT = [1.1, 0.55, 0.4] as const;
const WAVE_GLOW = [0.16, 0.045, 0.02] as const;
/** The share of the fish at `x` of the world: it lies along the front. */
const [NOSE_X, TAIL_X] = [REST.point(0)[0], REST.point(LONG)[0]];
const metalAlong = (x: number): number => (NOSE_X - x) / (NOSE_X - TAIL_X);
/** How strong the hologram is by night, its light on the street and the walls, and the daylight from which it fades to nothing at `DAY`. */
export const HOLO_POWER = { night: 1, glow: 1, dusk: 0.25 } as const;

/**
 * Neon Koi's carp over its roof and the hologram that swims out of it now and then (ADR-0143 P4): one mesh of metal, one of
 * tubes and one of light. Moved by the game's clock (`setClock`), so it stands with the game.
 */
export class KoiCarp {
  private readonly plan: CarpPlan = planCarp();
  private readonly metal: Mesh;
  private readonly tubes: Mesh;
  private readonly holo: Mesh;
  private readonly light: ShaderMaterial;
  private readonly at: { readonly metal: Float32Array; readonly tubes: Float32Array };
  private readonly spine = { at: new Array<number>(), up: new Array<number>(), out: new Array<number>() };
  /** The metal's paint in the light of the hour, before the wave's. */
  private painted = new Float32Array(0);
  private daylight = -1;
  private seconds = 0;
  private drawn = NaN;
  private waving = true;
  /** The wave's light is on the scales: the clock may jump out of it, right into the flight. */
  private lit = false;

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
    lite: boolean,
  ) {
    this.metal = sinkToMesh(scene, "koi-carp-metal", this.plan.metal.sink, true);
    this.metal.material = materials.get("facade");
    this.tubes = sinkToMesh(scene, "koi-carp-tubes", this.plan.tubes.sink);
    const mat = new StandardMaterial("koi-carp-tubes-mat", scene);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    mat.emissiveTexture = tubeTexture(scene, "koi-carp");
    mat.emissiveColor = new Color3(HALO, HALO, HALO);
    if (marksScene(materials.cityLook)) new LightMark(mat);
    this.tubes.material = mat;
    this.at = { metal: Float32Array.from(this.plan.metal.sink.positions), tubes: Float32Array.from(this.plan.tubes.sink.positions) };
    for (const [m, at] of [[this.metal, this.at.metal], [this.tubes, this.at.tubes]] as const) {
      m.setVerticesData("position", at, true);
      m.setVerticesData("color", new Float32Array((at.length / 3) * 4).fill(1), true);
    }
    this.light = this.hologramMaterial(lite);
    this.holo = this.hologram();
    this.setDaylight(0);
  }

  /** The glowing mesh, for the glow layer. */
  get glowing(): Mesh[] {
    return [this.tubes];
  }

  /** Where that glow is judged from (`PropViews.updateGlow`). */
  get seenAt(): Vector3[] {
    return outline(this.plan.tubes).map((p) => new Vector3(...p));
  }

  get casters(): Mesh[] {
    return [this.metal];
  }

  private hologramMaterial(lite: boolean): ShaderMaterial {
    const m = new ShaderMaterial("koi-carp-holo", this.scene, { vertexSource: HOLO_VERTEX, fragmentSource: holoFragment(lite) }, {
      attributes: ["position", "normal", "color", "mid"],
      uniforms: ["viewProjection", "cameraPosition", "spineAt", "spineUp", "spineOut", "stage", "power"],
      needAlphaBlending: true,
    });
    // Its light goes over what is behind it and covers a little of it (`COVERS`).
    m.alphaMode = Constants.ALPHA_PREMULTIPLIED;
    m.disableDepthWrite = true;
    return m;
  }

  private hologram(): Mesh {
    const p = planHologram();
    const mesh = new MeshClass("koi-carp-holo", this.scene);
    mesh.setVerticesData("position", new Float32Array(p.position));
    mesh.setVerticesData("normal", new Float32Array(p.normal));
    mesh.setVerticesData("color", new Float32Array(p.color), false, 4);
    mesh.setVerticesData("mid", new Float32Array(p.mid), false, 4);
    mesh.setIndices(p.index);
    // Its vertices lie along its own spine: only the shader knows where in the street they are.
    mesh.setBoundingInfo(new BoundingInfo(new Vector3(280, 8, -100), new Vector3(330, 23, -72)));
    mesh.doNotSyncBoundingInfo = true;
    mesh.isPickable = false;
    mesh.material = this.light;
    mesh.freezeWorldMatrix();
    mesh.setEnabled(false);
    return mesh;
  }

  /** The day's light, 0..1: by night the floodlights are on the paint, by day the sky's shade is. */
  setDaylight(daylight: number): void {
    if (daylight === this.daylight) return;
    this.daylight = daylight;
    const night = daylight < DAY;
    const { paint } = this.plan.metal;
    const strong = SHOWN.night + (SHOWN.day - SHOWN.night) * daylight;
    const colors = new Float32Array(paint.length * 4);
    paint.forEach(({ c, lit }, i) => {
      for (const k of [0, 1, 2] as const) colors[4 * i + k] = c[k] * lit * strong;
      colors[4 * i + 3] = night ? 0 : SUPER_MARK;
    });
    this.painted = colors;
    this.metal.updateVerticesData("color", colors);
    this.drawn = NaN;
  }

  /** The game's clock (its seconds): the same for everybody at the same hour, and still in a pause. */
  setClock(seconds: number): void {
    this.seconds = seconds / PER_SECOND;
  }

  update(eye: Vector3): void {
    if (this.seconds === this.drawn) return;
    this.drawn = this.seconds;
    const f = flightAt(this.seconds, this.daylight > DAY);
    this.fly(f);
    if (Math.hypot(eye.x - 315, eye.z + 94) > NEAR) return;
    for (const [mesh, part, at] of [[this.metal, this.plan.metal, this.at.metal], [this.tubes, this.plan.tubes, this.at.tubes]] as const) this.move(mesh, part, at);
    if (f || this.waving) this.wave(f);
  }

  private move(mesh: Mesh, part: Part, at: Float32Array): void {
    beat(part, at, this.seconds);
    mesh.updateVerticesData("position", at);
  }

  /** The wave of light in the tubes, and how dim they are while the fish is out. */
  private wave(f: Flight | null): void {
    this.waving = f !== null;
    const { along } = this.plan;
    const colors = new Float32Array(along.length * 4);
    this.plan.tubes.paint.forEach(({ c }, i) => {
      const k = neonAt(f, along[i]!);
      colors.set([c[0] * k, c[1] * k, c[2] * k, 1], 4 * i);
    });
    this.tubes.updateVerticesData("color", colors);
    if (this.daylight > DAY || (f !== null && f.t > 0.5 && !this.lit)) return;
    // The scales the wave goes by are in its light.
    const metal = Float32Array.from(this.painted);
    this.lit = false;
    for (let v = 0; v < metal.length / 4; v++) {
      const k = waveAt(f, metalAlong(this.at.metal[3 * v]!));
      if (k <= 0.01) continue;
      this.lit = true;
      for (const c of [0, 1, 2] as const) metal[4 * v + c] = metal[4 * v + c]! * (1 + WAVE_LIGHT[c] * k) + WAVE_GLOW[c] * k;
    }
    this.metal.updateVerticesData("color", metal);
  }

  private fly(f: Flight | null): void {
    const on = f !== null && f.shown > 0 && f.t < FLIGHT.swim;
    if (this.holo.isEnabled() !== on) this.holo.setEnabled(on);
    if (!on || !f) return this.materials.neon.koi.set(null);
    const nodes = spineAt(f.nose, Math.max(0, f.t));
    const { spine } = this;
    nodes.forEach((n, i) => {
      for (const k of [0, 1, 2] as const) {
        spine.at[3 * i + k] = n.p[k];
        spine.up[3 * i + k] = n.up[k];
        spine.out[3 * i + k] = n.out[k];
      }
    });
    this.light.setArray3("spineAt", spine.at);
    this.light.setArray3("spineUp", spine.up);
    this.light.setArray3("spineOut", spine.out);
    this.light.setVector2("stage", { x: f.shown, y: f.apart });
    const power = HOLO_POWER.night * Math.min(1, Math.max(0, (DAY - this.daylight) / (DAY - HOLO_POWER.dusk)));
    this.light.setVector3("power", new Vector3(power * startAt(f), this.materials.currentRig.fogDensity, coversAt(f)));
    const [a, b] = [nodes[2]!.p, nodes[12]!.p];
    const left = f.shown * Math.min(1, Math.max(0, f.t + 0.4) / 1.6) * (1 - f.apart) ** 0.8;
    this.materials.neon.koi.set({ from: a, to: b, power: HOLO_POWER.glow * power * left });
  }

  dispose(): void {
    this.materials.neon.koi.set(null);
    this.tubes.material?.dispose(false, true);
    this.light.dispose();
    for (const m of [this.metal, this.tubes, this.holo]) m.dispose(false, false);
  }
}

/** The carp while Neon Koi's sign is in the world, and what it has to know when it comes: the hour and the daylight. */
export class KoiCarpPlace {
  private carp: KoiCarp | null = null;
  private seconds = 0;
  private daylight = 0;

  build(make: () => KoiCarp): KoiCarp {
    this.drop();
    this.carp = make();
    this.carp.setDaylight(this.daylight);
    this.carp.setClock(this.seconds);
    return this.carp;
  }

  drop(): void {
    this.carp?.dispose();
    this.carp = null;
  }

  setDaylight(daylight: number): void {
    this.daylight = daylight;
    this.carp?.setDaylight(daylight);
  }

  setClock(seconds: number): void {
    this.seconds = seconds;
    this.carp?.setClock(seconds);
  }

  update(eye: Vector3): void {
    this.carp?.update(eye);
  }
}
