import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { ARM_POINTS, type ArmPoint, type BodyClip, type BodyMode, type HipsFrom, type Quat, bodyClipsModule, toBodyClip, withoutTurn } from "./body-math.ts";
import { LEG_JOINTS, type LegClip, type LegJoint, atOnePace, legClipsModule, mirrored, toLegClip } from "./clip-math.ts";
import { type TurnSteps, crouchLegsModule, toTurnSteps } from "./turn-math.ts";
import { type FingerRows, type HandPoints, bendsOf, fingerClipsModule, fingerRow, keptFingers, mirroredFingers } from "./finger-math.ts";

/*
 * `node tools/animations/src/import.ts <dir>`: reads the clips of `manifest.json` from `<dir>` (the
 * packs unzipped under their names) and writes the engine's leg, body and finger tables. Mixamo's frame is
 * right handed with the character facing +Z and its left at +X; the rig's left is -X, so x turns
 * over, and a rotation's y and z with it.
 */

const POINTS: Readonly<Record<LegJoint | ArmPoint | "hips" | "neck", string>> = {
  hips: "Hips",
  neck: "Neck",
  hipL: "LeftUpLeg",
  kneeL: "LeftLeg",
  ankleL: "LeftFoot",
  toeL: "LeftToeBase",
  hipR: "RightUpLeg",
  kneeR: "RightLeg",
  ankleR: "RightFoot",
  toeR: "RightToeBase",
  shoulderL: "LeftArm",
  elbowL: "LeftForeArm",
  wristL: "LeftHand",
  fingerL: "LeftHandMiddle1",
  shoulderR: "RightArm",
  elbowR: "RightForeArm",
  wristR: "RightHand",
  fingerR: "RightHandMiddle1",
};
const TURNS = { head: "Head" } as const;
/** The right hand's knuckles, read only for a clip with `"grip": true` (a weapon in that hand). */
const GRIP = { indexR: "RightHandIndex1", pinkyR: "RightHandPinky1" } as const;
/** Mixamo's fingers, thumb to little finger (`flexion`), each with its joints 1 to 4. */
const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Pinky"] as const;
/**
 * Packs whose figure holds a gun (G-2017): its fingers close round it, the index along the trigger.
 * The game plays these clips with empty hands (a gun's grip is the engine's own): without fingers,
 * the hands are at ease in them.
 */
const GUN_PACK = /^(rifle|pistol|Pistol_Handgun Locomotion Pack|Basic Shooter Pack)\//;

interface Sampled {
  readonly cycle: number;
  readonly frames: number;
  readonly paths: ReadonlyMap<string, readonly number[]>;
  readonly turns: Readonly<Record<keyof typeof TURNS, readonly number[]>>;
  readonly hipsEnd: readonly [number, number, number];
  /** Each point in the bind pose. */
  readonly bind: ReadonlyMap<string, readonly number[]>;
  /** Per frame, how far both hands' fingers are bent (`bendsOf`). */
  readonly fingers: readonly (readonly number[])[];
}

/** Seconds of a clip to take, from and to (the whole clip without). */
type Window = readonly [number, number];

const sample = (file: string, fps: number, turned = false, window?: Window, grip = false): Sampled => {
  const buf = readFileSync(file);
  const group = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), "");
  const clip = group.animations[0];
  if (!clip) throw new Error(`no animation in ${file}`);
  const nodes = new Map<string, THREE.Object3D>();
  const points: Readonly<Record<string, string>> = grip ? { ...POINTS, ...GRIP } : POINTS;
  const hands = Object.fromEntries((["Left", "Right"] as const).flatMap((side) => FINGERS.flatMap((f) => [1, 2, 3, 4].map((i) => [`${side}Hand${f}${i}`, `${side}Hand${f}${i}`]))));
  const names = { ...points, ...TURNS, ...hands };
  group.traverse((o) => {
    for (const [k, n] of Object.entries(names)) if (o.name === `mixamorig${n}`) nodes.set(k, o);
  });
  const node = (k: string): THREE.Object3D => {
    const n = nodes.get(k);
    if (!n) throw new Error(`no ${k} in ${file}`);
    return n;
  };
  // Loaded, the skeleton stands in the bind pose; its rotations are what a turn is counted from.
  group.updateMatrixWorld(true);
  const q = new THREE.Quaternion();
  const bind = Object.fromEntries(Object.keys(TURNS).map((k) => [k, node(k).getWorldQuaternion(new THREE.Quaternion()).invert()])) as Record<keyof typeof TURNS, THREE.Quaternion>;
  // Bends are the same whichever way the figure faces: read as they stand in the file.
  const at = (k: string): [number, number, number] => node(k).getWorldPosition(new THREE.Vector3()).toArray();
  const hand = (side: "Left" | "Right"): HandPoints => ({ wrist: at(side === "Left" ? "wristL" : "wristR"), fingers: FINGERS.map((f) => [1, 2, 3, 4].map((i) => at(`${side}Hand${f}${i}`))) });
  const straight = { Left: hand("Left"), Right: hand("Right") };
  const bent = (): number[] => [...bendsOf(hand("Left"), straight.Left, 1), ...bendsOf(hand("Right"), straight.Right, -1)];
  const fingers: number[][] = [];
  const mixer = new THREE.AnimationMixer(group);
  mixer.clipAction(clip).play();
  const [from, to] = window ?? [0, clip.duration];
  const cycle = Math.min(to, clip.duration) - from;
  const frames = Math.max(1, Math.round(cycle * fps));
  const paths = new Map<string, number[]>(Object.keys(points).map((k) => [k, []]));
  const turns = { head: [] as number[] };
  const v = new THREE.Vector3();
  const pose = (t: number) => {
    mixer.setTime(t);
    group.updateMatrixWorld(true);
  };
  // Turned round, x and z both change sign: with the mirror, only z.
  const where = (k: string): [number, number, number] => {
    node(k).getWorldPosition(v);
    return turned ? [v.x, v.y, -v.z] : [-v.x, v.y, v.z];
  };
  // The bind pose faces +Z in every file: it is not turned.
  const bindAt = new Map<string, readonly number[]>(Object.keys(POINTS).map((k) => {
    node(k).getWorldPosition(v);
    return [k, [-v.x, v.y, v.z]];
  }));
  const turn = (k: keyof typeof TURNS): Quat => {
    node(k).getWorldQuaternion(q).multiply(bind[k]);
    // Turned round: half a turn about +Y before (y, w) = (w, -y) and the rest likewise.
    if (turned) q.premultiply(new THREE.Quaternion(0, 1, 0, 0));
    return [q.x, -q.y, -q.z, q.w];
  };
  for (let f = 0; f < frames; f++) {
    pose(from + (f * cycle) / frames);
    for (const k of Object.keys(points)) paths.get(k)!.push(...where(k));
    for (const k of Object.keys(TURNS) as (keyof typeof TURNS)[]) turns[k].push(...turn(k));
    fingers.push(bent());
  }
  pose(from + cycle - 1e-4);
  return { cycle, frames, paths, turns, hipsEnd: where("hips"), bind: bindAt, fingers };
};

const pick = <K extends string>(s: Sampled, keys: readonly K[]): Record<K, readonly number[]> => Object.fromEntries(keys.map((k) => [k, s.paths.get(k)!])) as Record<K, readonly number[]>;

const dir = process.argv[2];
if (!dir) throw new Error("usage: node tools/animations/src/import.ts <dir with the unzipped packs> [--only name,name]");
// `--only`: the named clips alone are read from `<dir>`; the rest stay as the tables have them (the packs
// of earlier imports need not be at hand).
const onlyAt = process.argv.indexOf("--only");
const only = onlyAt > 0 ? new Set((process.argv[onlyAt + 1] ?? "").split(",").filter(Boolean)) : null;
type Source = string | { readonly file: string; readonly mirror?: boolean; readonly turn?: boolean };
type BodySource = { readonly file: string; readonly mode: BodyMode; readonly fps?: number; readonly turn?: boolean; readonly hipsFrom?: HipsFrom; readonly inPlace?: boolean; readonly window?: Window; readonly grip?: boolean; readonly upper?: boolean };
/** A clip of the crouched legs' table: `inPlace` as a body clip's. */
type CrouchSource = { readonly file: string; readonly inPlace?: boolean };
const manifest = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url), "utf8")) as { clips: Record<string, Source>; crouch: Record<string, CrouchSource>; body: Record<string, BodySource> };

const legs: Record<string, LegClip> = {};
const legSources: Record<string, string> = {};
const out = (f: string) => new URL(`../../../packages/engine/src/renderer/clips/${f}`, import.meta.url);
/** The clips and sources a generated table holds now (one `  name: {json},` line each). */
const kept = <T>(file: string): { clips: Record<string, T>; sources: Record<string, string> } => {
  const text = existsSync(out(file)) ? readFileSync(out(file), "utf8") : "";
  const clips: Record<string, T> = {};
  for (const m of text.matchAll(/^ {2}(\w+): (\{.*\}),$/gm)) clips[m[1]!] = JSON.parse(m[2]!) as T;
  const sources: Record<string, string> = {};
  const line = /^\/\/ Sources: (.*)\.$/m.exec(text)?.[1] ?? "";
  for (const part of line.split("; ")) {
    const at = part.indexOf(" <- ");
    if (at > 0) sources[part.slice(0, at)] = part.slice(at + 4);
  }
  return { clips, sources };
};
const fingers: FingerRows = only ? keptFingers(readFileSync(out("finger-clips.generated.ts"), "utf8")) : { legs: {}, body: {} };
/** Puts a clip's fingers in their table, or none where the file has none to give (`GUN_PACK`, `fingerRow`). */
const takeFingers = (table: keyof FingerRows, name: string, file: string, frames: readonly (readonly number[])[]): void => {
  const row = GUN_PACK.test(file) ? null : fingerRow(frames);
  if (row) fingers[table][name] = row;
  else delete fingers[table][name];
};
const legsKept = only ? kept<LegClip>("leg-clips.generated.ts") : null;
const bodyKept = only ? kept<BodyClip>("body-clips.generated.ts") : null;

for (const [name, src] of Object.entries(manifest.clips)) {
  if (only && !only.has(name)) {
    if (legsKept!.clips[name]) [legs[name], legSources[name]] = [legsKept!.clips[name]!, legsKept!.sources[name] ?? ""];
    continue;
  }
  const file = typeof src === "string" ? src : src.file;
  const turn = typeof src !== "string" && (src.turn ?? false);
  const s = sample(join(dir, file), 30, turn);
  const raw = { cycle: s.cycle, frames: s.frames, hips: s.paths.get("hips")!, joints: pick(s, LEG_JOINTS), hipsEnd: s.hipsEnd };
  const mirror = typeof src !== "string" && (src.mirror ?? false);
  legs[name] = toLegClip(mirror ? mirrored(raw) : raw);
  takeFingers("legs", name, file, mirror ? mirroredFingers(s.fingers) : s.fingers);
  legSources[name] = mirror ? `${file} (mirrored)` : turn ? `${file} (turned)` : file;
}
// The crouched legs have a table of their own (ADR-0145 stage 5a): their pack holds a rifle, so neither the torso nor the fingers are taken.
const CROUCH_TABLE = "crouch-legs.generated.ts";
const crouched: { readonly walks: Record<string, LegClip>; readonly turns: Record<string, TurnSteps> } = { walks: {}, turns: {} };
const crouchSources: Record<string, string> = {};
const crouchKept = only ? kept<LegClip | TurnSteps>(CROUCH_TABLE) : null;
for (const [name, src] of Object.entries(manifest.crouch)) {
  const had = crouchKept?.clips[name];
  if (only && !only.has(name) && !had) continue;
  const table = (src.inPlace ? crouched.turns : crouched.walks) as Record<string, LegClip | TurnSteps>;
  crouchSources[name] = src.file;
  if (only && !only.has(name)) {
    table[name] = had!;
    continue;
  }
  const s = sample(join(dir, src.file), 30);
  const raw = { cycle: s.cycle, frames: s.frames, hips: s.paths.get("hips")!, joints: pick(s, LEG_JOINTS), hipsEnd: s.hipsEnd };
  table[name] = src.inPlace ? toTurnSteps(raw) : toLegClip(atOnePace(raw));
}
const body: Record<string, BodyClip> = {};
const bodySources: Record<string, string> = {};
for (const [name, src] of Object.entries(manifest.body)) {
  if (only && !only.has(name)) {
    if (bodyKept!.clips[name]) [body[name], bodySources[name]] = [bodyKept!.clips[name]!, bodyKept!.sources[name] ?? ""];
    continue;
  }
  const s = sample(join(dir, src.file), src.fps ?? 30, src.turn ?? false, src.window, src.grip ?? false);
  const bind = { hips: s.bind.get("hips")!, neck: s.bind.get("neck")!, shoulderL: s.bind.get("shoulderL")!, shoulderR: s.bind.get("shoulderR")! };
  const raw = { cycle: s.cycle, frames: s.frames, hips: s.paths.get("hips")!, neck: s.paths.get("neck")!, bind, head: s.turns.head, arms: pick(s, ARM_POINTS), legs: pick(s, LEG_JOINTS), ...(src.grip ? { grip: { index: s.paths.get("indexR")!, pinky: s.paths.get("pinkyR")! } } : {}) };
  if (src.inPlace) {
    const { raw: still, turn } = withoutTurn(raw);
    body[name] = { ...toBodyClip(still, src.mode, src.hipsFrom), turn: Math.round(turn * 1000) / 1000 };
  } else body[name] = toBodyClip(raw, src.mode, src.hipsFrom);
  // The torso and the arms over a gait: the legs are its leg clip's.
  if (src.upper) body[name] = { ...body[name]!, legs: [] };
  // A clip laid as a movement (a hit, a shot's kick) has no arms, and no hands with them; the torso of a
  // walk or a run (the injured ones') goes with that walk's legs, which have its hands.
  if (src.mode === "pose" && !Object.values(legSources).includes(src.file)) takeFingers("body", name, src.file, s.fingers);
  bodySources[name] = src.file;
}
writeFileSync(out("leg-clips.generated.ts"), legClipsModule(legs, legSources));
writeFileSync(out(CROUCH_TABLE), crouchLegsModule(crouched.walks, crouched.turns, crouchSources));
writeFileSync(out("body-clips.generated.ts"), bodyClipsModule(body, bodySources));
writeFileSync(out("finger-clips.generated.ts"), fingerClipsModule(fingers));
for (const [k, c] of Object.entries(crouched.walks)) if (!only || only.has(k)) console.log(`${k}: ${c.frames} frames, ${c.cycle} s, stride ${c.stride.x},${c.stride.z}`);
for (const [k, c] of Object.entries(crouched.turns)) if (!only || only.has(k)) console.log(`${k}: ${c.frames} frames, ${c.cycle} s, turn ${c.turn}`);
console.log(Object.entries(legs).filter(([k]) => !only || only.has(k)).map(([k, c]) => `${k}: ${c.frames} frames, ${c.cycle} s, stride ${c.stride.x},${c.stride.z}`).join("\n"));
console.log(Object.entries(body).filter(([k]) => !only || only.has(k)).map(([k, c]) => `${k}: ${c.frames} frames, ${c.cycle} s`).join("\n"));
