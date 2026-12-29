// @ts-expect-error The engine's test helpers are typed for the browser; this file writes the disk.
import { writeFileSync as writeFile } from "node:fs";
import type { EntityId, Transform } from "../../../../packages/core/src/index.ts";
import { it } from "vitest";
import { type AbstractMesh, Matrix, Quaternion, type TransformNode, Vector3 } from "../../../../packages/engine/src/babylon.ts";
import { BONE, FULL_BONES, type FullBone, fullTurns } from "../../../../packages/engine/src/renderer/clips/full-clip.ts";
import { ArmClearance } from "../../../../packages/engine/test/arm-clearance.ts";
import { STAND, fingerStage } from "../../../../packages/engine/test/finger-measure.ts";
import { readModelFile } from "../../../../packages/engine/test/game-models.ts";
import { setWeaponDrawn } from "../../../../packages/engine/src/renderer/character-animation.ts";
import { FISTS, TAKES, UNARMED, type Take } from "./takes.ts";

/*
 * How far each bone of a figure is turned off its clip's (G-2252), picture by picture in the game's renderer without a picture:
 *
 *   PORO_OUT=<file.json> [PORO_KTO=fixer] [PORO_PLIK=kaito.vrm] pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts
 *
 * Both turns are told from the bind pose, in the figure's frame. The bind poses are not quite one: Mixamo's limbs and VRoid's point a few
 * degrees apart in theirs. That constant is taken off: a limb is compared as if the model's were bound along the clip figure's, by the
 * shortest turn between the two, and the feet, the hands and the back as bound, for both stand flat, palms down and upright.
 */
type Id = EntityId;
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const VRM: Record<FullBone, string> = {
  pelvis: "C_Hips", spine: "C_Spine", chest: "C_Chest", upperChest: "C_UpperChest", neck: "C_Neck", head: "C_Head",
  clavicleL: "L_Shoulder", upperL: "L_UpperArm", foreL: "L_LowerArm", handL: "L_Hand", clavicleR: "R_Shoulder", upperR: "R_UpperArm", foreR: "R_LowerArm", handR: "R_Hand",
  thighL: "L_UpperLeg", shinL: "L_LowerLeg", footL: "L_Foot", toesL: "L_ToeBase", thighR: "R_UpperLeg", shinR: "R_LowerLeg", footR: "R_Foot", toesR: "R_ToeBase",
};
const NEXT: Partial<Record<FullBone, FullBone>> = { upperL: "foreL", foreL: "handL", upperR: "foreR", foreR: "handR", thighL: "shinL", shinL: "footL", thighR: "shinR", shinR: "footR" };
const DOWN = new Vector3(0, -1, 0);
const swing = (a: Vector3, b: Vector3): Quaternion => Quaternion.FromUnitVectorsToRef(a, b, new Quaternion());
const D = 180 / Math.PI;
/** A boot of the clip's under this stands on the ground (cm); the model's leg (m). */
const [BALL, LEG] = [1, 0.82];
/** One out cold near the followed figure is on her shoulder (m). */
const APART = 10;
const apart = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a, b)))) * D;
const pct = (a: readonly number[], k: number): number => { const s = [...a].sort((x, y) => x - y); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(k * s.length))]! * 10) / 10 : 0; };
/** The bones' own turns in the file, by name. */
const fileTurns = (url: string): Map<string, Quaternion> => {
  const b = readModelFile(url);
  const long = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
  const { nodes } = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + long))) as { nodes: { name?: string; rotation?: [number, number, number, number] }[] };
  return new Map(nodes.flatMap((n) => (n.name ? [[n.name, new Quaternion(...(n.rotation ?? [0, 0, 0, 1]))] as const] : [])));
};
/** A node's turn against `frame`, the scale out of it. */
const linear = (n: TransformNode, frame: Matrix): Matrix => {
  const m = n.computeWorldMatrix(true).multiply(Matrix.Invert(frame));
  const rows = [0, 4, 8].map((i) => new Vector3(m.m[i]!, m.m[i + 1]!, m.m[i + 2]!).normalize());
  return Matrix.FromValues(rows[0]!.x, rows[0]!.y, rows[0]!.z, 0, rows[1]!.x, rows[1]!.y, rows[1]!.z, 0, rows[2]!.x, rows[2]!.y, rows[2]!.z, 0, 0, 0, 0, 1);
};

it("porownaj", { timeout: 900_000 }, async () => {
  const [preset, file] = [env.PORO_KTO, env.PORO_PLIK ?? "seki.vrm"];
  const out: Record<string, unknown> = {};
  const asked = (env.PORO_RUCHY || undefined)?.split(",");
  for (const full of env.PORO_TYLKO === "nowe" ? [true] : [false, true]) {
    const stage = fingerStage(() => 1 as Id);
    for (const [i, take] of TAKES.entries()) {
      const id = (i + 1) as Id;
      stage.views.spawn(id, (preset ? { kind: "npc", preset } : { kind: "heroine" }) as never, { ...STAND, position: { x: id * APART, y: 0, z: 0 } });
      stage.views.setAppearance(id, take.fists ? FISTS : UNARMED);
    }
    await stage.ready();
    for (const [i, take] of TAKES.entries()) if (!asked || asked.includes(take.name)) out[`${take.name}|${full ? "nowe" : "dzis"}`] = measure(stage, (i + 1) as Id, take, full, file);
    stage.scene.getEngine().dispose();
  }
  (writeFile as (f: string, t: string) => void)(env.PORO_OUT ?? "porownaj.json", JSON.stringify(out));
});

const measure = (stage: ReturnType<typeof fingerStage>, id: Id, take: Take, full: boolean, file: string) => {
  const rig = stage.views.rigOf(id)!;
  if (full) rig.full = true;
  // Only the figure the camera follows has an empty hand; any other keeps its arms as with a drawn gun.
  if (!take.fists) setWeaponDrawn(rig, false, true);
  const bone = (b: string): TransformNode => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${b}`)!;
  let z = 0;
  let cost = 0;
  const step = (t: number, dt = 1 / 30): void => {
    const doing = take.doing(t);
    z += (doing.speed ?? 0) * dt;
    stage.cam.set(id * APART, 1.6, z - 4);
    stage.views.move(id, { ...STAND, position: { x: id * APART, y: 0, z }, ...doing } as Transform);
    const at = performance.now();
    stage.views.update(dt);
    cost += performance.now() - at;
  };
  step(-take.before);
  // As the file binds it, against the rig's body.
  const own = fileTurns(file);
  const all = rig.root.getDescendants(false).filter((n): n is TransformNode => n.name.startsWith(`e${id}-m-J_`));
  const now = all.map((n) => n.rotationQuaternion?.clone() ?? null);
  for (const n of all) n.rotationQuaternion = own.get(n.name.replace(`e${id}-m-`, ""))!.clone();
  const body = rig.body.computeWorldMatrix(true);
  const bound = new Map(FULL_BONES.map((b) => [b, linear(bone(VRM[b]), body)]));
  const place = (b: FullBone): Vector3 => Vector3.TransformCoordinates(bone(VRM[b]).computeWorldMatrix(true).getTranslation(), Matrix.Invert(body));
  /** From how the clip's figure is bound to how the model is, for the turn asked of the model. */
  const fit = new Map(FULL_BONES.map((b) => {
    const on = NEXT[b];
    if (on) return [b, swing(place(on).subtract(place(b)).normalize(), DOWN)];
    return [b, b.startsWith("hand") ? swing(new Vector3(b === "handL" ? -1 : 1, 0, 0), DOWN) : Quaternion.Identity()];
  }));
  all.forEach((n, i) => (n.rotationQuaternion = now[i]!));
  const meshes = stage.scene.meshes.filter((m): m is AbstractMesh => m.name.startsWith(`e${id}-m-`) && m.getTotalVertices() > 0 && m.isEnabled());
  const arms = ArmClearance.of(meshes, `e${id}-m-`);
  const off = Object.fromEntries(FULL_BONES.map((b) => [b, [] as number[]])) as Record<FullBone, number[]>;
  const rows: unknown[] = [];
  let last: Quaternion[] | null = null;
  let jump = 0;
  // The most the clip itself turns a bone in a frame, and which bone the figure's most is of.
  let lastWant: Quaternion[] | null = null;
  let jumpWant = 0;
  let jumpAt = "";
  const slides: number[] = [];
  let jointsAt: { joints: Vector3[][]; boots: number[] } | null = null;
  const deep = { hand: 0, fore: 0 };
  const steps = Math.round(take.before * 30);
  for (let i = 1; i < steps; i++) step(-take.before + i / 30);
  take.start?.(rig);
  cost = 0;
  const frames = Math.round(take.seconds * 30);
  for (let i = 0; i < frames; i++) {
    const t = i / 30;
    step(t);
    const frame = rig.root.computeWorldMatrix(true);
    const turns = FULL_BONES.map((b) => Quaternion.FromRotationMatrix(Matrix.Invert(bound.get(b)!).multiply(linear(bone(VRM[b]), frame))));
    if (last) turns.forEach((q, k) => { const by = apart(q, last![k]!); if (by > jump) [jump, jumpAt] = [by, `${FULL_BONES[k]} ${t.toFixed(2)}`]; });
    last = turns;
    const s = take.source(t, rig);
    const of = s?.frame.full && fullTurns(s.frame.full);
    // How far a foot the clip has on the ground goes over it (cm a frame): the ball or the ankle, whichever goes less, for it rolls about one of them.
    const joints = (["L", "R"] as const).map((k) => ["Foot", "ToeBase"].map((b) => bone(`${k}_${b}`).computeWorldMatrix(true).getTranslation()));
    const boots = of ? of.low.map((v) => v * LEG * 100) : [Infinity, Infinity];
    boots.forEach((y, k) => { if (jointsAt && Math.max(y, jointsAt.boots[k]!) < BALL) slides.push(Math.min(...joints[k]!.map((b, n) => Math.hypot(b.x - jointsAt!.joints[k]![n]!.x, b.z - jointsAt!.joints[k]![n]!.z) * 100))); });
    jointsAt = { joints, boots };
    const wants = s && of ? of.turns.map((q) => s.frame.chest.multiply(q)) : null;
    if (wants && lastWant) wants.forEach((q, k) => (jumpWant = Math.max(jumpWant, apart(q, lastWant![k]!))));
    lastWant = wants;
    if (s && of) for (const b of FULL_BONES) {
      const want = s.frame.chest.multiply(of.turns[BONE[b]]!).multiply(fit.get(b)!);
      off[b].push(2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(want, turns[BONE[b]]!)))) * D);
    }
    const near = arms.read();
    { const r = near; for (const k of ["hand", "fore"] as const) for (const x of r[k]) deep[k] = Math.max(deep[k], x.depth * 1000); }
    // The palms against the ground, the wrists' bend, and the lowest points of the hands and the boots.
    const low = (names: RegExp, part?: readonly [string, "L" | "R"]): [number, number, number] => lowest(meshes, names, part);
    const dirs = (["handL", "handR"] as const).map((b, k) => [new Vector3(k ? 1 : -1, 0, 0).applyRotationQuaternion(turns[BONE[b]]!), of && s ? DOWN.applyRotationQuaternion(s.frame.chest.multiply(of.turns[BONE[b]]!)) : null] as const);
    const rel = (k: 0 | 1): number => Math.round(apart(turns[BONE.upperChest]!, turns[k ? BONE.clavicleR : BONE.clavicleL]!));
    const y = (b: string): number => Math.round(bone(b).computeWorldMatrix(true).getTranslation().y * 1000) / 10;
    const spot = (b: string): number[] => { const v = bone(b).computeWorldMatrix(true).getTranslation(); return [v.x - id * APART, v.y, v.z].map((n) => Math.round(n * 1000) / 10); };
    rows.push({ at: Object.fromEntries(["C_Hips", "L_UpperLeg", "R_UpperLeg", "L_LowerLeg", "R_LowerLeg", "L_UpperArm", "R_UpperArm", "L_Hand", "R_Hand"].map((b) => [b, spot(b)])), head: y("C_Head"), elbows: (["L", "R"] as const).map((k) => { const v = bone(`${k}_LowerArm`).computeWorldMatrix(true).getTranslation(); return [v.x - id * APART, v.y, v.z].map((n) => Math.round(n * 1000) / 10); }), fingers: dirs.map(([a, b]) => ({ yaw: Math.round(Math.atan2(a.x, a.z) * D), want: b && Math.round(Math.atan2(b.x, b.z) * D), flat: b && Math.round(Math.hypot(b.x, b.z) * 100) / 100 })), clav: [rel(0), rel(1)], gapFore: near.fore.map((r) => [Math.round(r.gap * 1000) / 10, Math.round(r.depth * 1000) / 10, r.into]), gapHand: near.hand.map((r) => [Math.round(r.gap * 1000) / 10, Math.round(r.depth * 1000) / 10]), all: lowestAll(meshes), t, clip: s?.t ?? null, low: of?.low.map((v) => Math.round(v * LEG * 1000) / 10), hips: Math.round(bone("C_Hips").computeWorldMatrix(true).getTranslation().y * 1000) / 10, holds: of?.holds, want: of && s ? (["handL", "handR"] as const).map((b) => tilt(s.frame.chest.multiply(of.turns[BONE[b]]!).multiply(fit.get(b)!))) : null, palm: (["handL", "handR"] as const).map((b) => tilt(turns[BONE[b]]!)), wrist: (["L", "R"] as const).map((k) => bend(bone(`${k}_LowerArm`), bone(`${k}_Hand`), bone(`${k}_Middle1`))), hands: (["L", "R"] as const).map((k) => low(/./, ["hand", k])), feet: (["L", "R"] as const).map((k) => low(/./, ["foot", k])) });
  }
  return { kosci: Object.fromEntries(FULL_BONES.map((b) => [b, [pct(off[b], 0.5), pct(off[b], 0.9), pct(off[b], 1)]])), skok: Math.round(jump * 10) / 10, skokGdzie: jumpAt, skokOryginalu: Math.round(jumpWant * 10) / 10, slizg: [pct(slides, 0.5), pct(slides, 0.9), pct(slides, 1)], us: Math.round((cost / frames) * 1000), deep, rows };
};
/** How far a palm, down in the bind pose, is off the ground's level (degrees). */
const tilt = (q: Quaternion): number => Math.round(Math.acos(Math.min(1, Math.max(-1, new Vector3(0, 1, 0).applyRotationQuaternion(q).y))) * D);
const bend = (a: TransformNode, b: TransformNode, c: TransformNode): number => {
  const [x, y, w] = [a, b, c].map((n) => n.computeWorldMatrix(true).getTranslation()) as [Vector3, Vector3, Vector3];
  return Math.round(Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(y.subtract(x).normalize(), w.subtract(y).normalize())))) * D);
};
const skins = new WeakMap<AbstractMesh, Map<string, number[]>>();
/** Corners held for more than half by the hand or the foot of a side. */
const cornersOf = (m: AbstractMesh, part: string): number[] => {
  let of = skins.get(m);
  if (!of) skins.set(m, (of = new Map()));
  let list = of.get(part);
  if (list) return list;
  const [j, w] = [m.getVerticesData("matricesIndices"), m.getVerticesData("matricesWeights")];
  const [kind, side] = part.split("|") as ["hand" | "foot", string];
  const names = kind === "hand" ? new RegExp(`_${side}_(Hand|Thumb|Index|Middle|Ring|Little)`) : new RegExp(`_${side}_(Foot|ToeBase)`);
  list = [];
  if (j && w && m.skeleton) for (let v = 0; v < m.getTotalVertices(); v++) if ([0, 1, 2, 3].reduce((s, k) => s + (names.test(m.skeleton!.bones[j[v * 4 + k]!]!.name) ? w[v * 4 + k]! : 0), 0) > 0.5) list.push(v);
  of.set(part, list);
  return list;
};
const lowest = (meshes: readonly AbstractMesh[], _: RegExp, part?: readonly [string, "L" | "R"]): [number, number, number] => {
  const best = new Vector3(0, Infinity, 0);
  for (const m of meshes) {
    const list = cornersOf(m, `${part![0]}|${part![1]}`);
    if (list.length === 0) continue;
    m.computeWorldMatrix(true);
    m.skeleton!.prepare(true);
    const at = m.getPositionData(true, true)!;
    for (const v of list) { const p = Vector3.TransformCoordinates(new Vector3(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!), m.getWorldMatrix()); if (p.y < best.y) best.copyFrom(p); }
  }
  return [best.x, best.y, best.z].map((v) => Math.round(v * 1000) / 10) as [number, number, number];
};
/** The lowest point of the whole figure over the ground (cm). */
const lowestAll = (meshes: readonly AbstractMesh[]): number => {
  let low = Infinity;
  for (const m of meshes) {
    m.computeWorldMatrix(true);
    m.skeleton?.prepare(true);
    const at = m.getPositionData(true, true);
    if (!at) continue;
    const w = m.computeWorldMatrix(true).m;
    for (let i = 0; i < at.length; i += 9) low = Math.min(low, at[i]! * w[1]! + at[i + 1]! * w[5]! + at[i + 2]! * w[9]! + w[13]!);
  }
  return Math.round(low * 1000) / 10;
};
