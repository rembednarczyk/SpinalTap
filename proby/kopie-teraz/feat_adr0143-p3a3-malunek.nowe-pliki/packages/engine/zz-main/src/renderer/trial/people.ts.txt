import { crowdLook } from "../crowd-look";
import { type PuppetState, freshPuppet, puppetPose, setPuppetActivity, stepPuppet } from "../crowd-pose";
import { AT, type TrialBody, type TrialLevel, type TrialPlace, VERTEX_BYTES } from "./library";
import { type TrialRig, rigOf, writeBones } from "./rig";

/**
 * The people of the crowd trial (T0): each a copy of a body's vertices of its own in the shared buffers, taller or
 * shorter, stouter or slighter and dyed its own colours, so the cost is that of people who are all different. Pure.
 */

/** Seed of the people's looks: the same in every variant, so the first 46 of 128 are nobody else. */
const LOOKS = 7001;
/** Walking pace (m/s), a little different for everyone. */
const PACE = 1.15;
/** The whitest skin the painted one stands for; the others are dyed from it. */
const FAIR = [0.96, 0.87, 0.81] as const;
/** The clothes' and the hair's grey in the atlas (`grey` of `tools/crowd_trial.py`). */
const GREY = 0.72;

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));

export class TrialPerson {
  readonly body: TrialBody;
  readonly rig: TrialRig;
  /** Standing height (m). */
  readonly height: number;
  x: number;
  z: number;
  readonly y: number;
  private yaw: number;
  private readonly scale: number;
  /** Out along the normals (m): a stouter or a slighter body. */
  private readonly girth: number;
  /** The vertex colours by the dye's slot, three bytes each. */
  private readonly dyes: readonly (readonly [number, number, number])[];
  private readonly state: PuppetState = freshPuppet();
  private walked: number;
  private readonly pace: number;

  constructor(
    bodies: readonly TrialBody[],
    private readonly place: TrialPlace,
    readonly index: number,
  ) {
    const look = crowdLook(LOOKS + index * 7919);
    this.body = bodies[look.female ? 0 : 1] as TrialBody;
    const own = (this.body.joints.head?.[1] ?? 1.5) * 1.145;
    this.height = look.height;
    this.scale = look.height / own;
    this.girth = (look.width - 1) * 0.045;
    this.rig = rigOf(this.body, this.scale);
    const { skin, hair, top, bottom, shoes } = look.colors;
    const dye = (hex: string) => rgb(hex).map((v) => byte(v / GREY)) as [number, number, number];
    this.dyes = [[255, 255, 255], rgb(skin).map((v, k) => byte(v / (FAIR[k] as number))) as [number, number, number], dye(hair), dye(top), dye(bottom), dye(shoes)];
    [this.x, this.y, this.z, this.yaw] = [place.x, place.y, place.z, place.yaw];
    this.pace = place.act === "walk" ? PACE * (0.85 + ((index * 37) % 30) / 100) : 0;
    this.walked = (place.d ?? 0) * (((index * 61) % 100) / 100) * 2;
    if (place.act === "sit" || place.act === "talk") setPuppetActivity(this.state, place.act);
    // Not in step, and into the act at once.
    this.step(((index * 53) % 100) / 10);
    for (let i = 0; i < 30; i++) stepPuppet(this.state, 0, place.act === "cower" ? 1 : 0, 0.1, 0);
  }

  /** Time passes: the walk there and back along its way, the cycles of the figure. */
  step(dt: number): void {
    const d = this.place.d ?? 0;
    if (this.pace > 0 && d > 0) {
      this.walked = (this.walked + this.pace * dt) % (2 * d);
      const back = this.walked > d;
      const along = back ? 2 * d - this.walked : this.walked;
      this.x = this.place.x + Math.sin(this.place.yaw) * along;
      this.z = this.place.z + Math.cos(this.place.yaw) * along;
      this.yaw = this.place.yaw + (back ? Math.PI : 0);
    }
    stepPuppet(this.state, this.pace, this.place.act === "cower" ? 1 : 0, dt);
  }

  /** The bones of this moment from matrix `first` on; `lift` raises the feet onto the drawn pavement. */
  pose(out: Float32Array, first: number, near: boolean, lift: number): void {
    writeBones(out, first, this.rig, puppetPose(this.state, this.pace, this.rig.dims, false), this.x, this.y + lift, this.z, this.yaw, near);
  }

  /** This person's copy of `level` into `out` from vertex `offset` on, its bones numbered from `firstBone`. */
  write(out: Uint8Array, offset: number, level: TrialLevel, firstBone: number): void {
    const at = offset * VERTEX_BYTES;
    out.set(level.vertices, at);
    const view = new DataView(out.buffer, out.byteOffset + at, level.vertices.byteLength);
    for (let o = 0; o < level.vertices.byteLength; o += VERTEX_BYTES) {
      const slot = view.getUint8(o + AT.color + 3);
      // The hands and the face keep their shape; the clothes and the body under them grow.
      const girth = slot === 3 || slot === 4 ? this.girth : 0;
      for (let k = 0; k < 12; k += 4) {
        const p = view.getFloat32(o + AT.position + k, true) + girth * view.getFloat32(o + AT.normal + k, true);
        view.setFloat32(o + AT.position + k, p * this.scale, true);
      }
      const dye = this.dyes[slot] ?? [255, 255, 255];
      for (let k = 0; k < 3; k++) view.setUint8(o + AT.color + k, dye[k] as number);
      view.setUint8(o + AT.color + 3, 255);
      for (let k = 0; k < 8; k += 2) view.setUint16(o + AT.bones + k, view.getUint16(o + AT.bones + k, true) + firstBone, true);
    }
  }
}
