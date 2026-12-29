import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { type Quat, type TorsoPoints, inv, mul, torsoAxes } from "./body-math.ts";
import { FULL_BONES, FULL_NODES, type FullBone, type FullClip, type HandAt, type Vec, footPoints, fullClipsModule, holdOf, inTorso, lowestOf, packFrames, restOf, steadyHold } from "./full-math.ts";

/*
 * `node tools/animations/src/full.ts <dir>`: the table of every bone's turns (`full-math.ts`) of the clips of `FULL`, the
 * frames those of the same clips of `manifest.json`. `import.ts` is left as it is: most of its packs are not at hand here.
 */

/** Seki's movements of the trial, and the man's walk and run, which are other clips. */
const FULL = ["walkUpper", "runUpper", "walkMUpper", "runMUpper", "punch", "punchCross", "dodgeRoll", "gettingUp", "standUp"] as const;

const dir = process.argv[2];
if (!dir) throw new Error("usage: node tools/animations/src/full.ts <dir with the unzipped packs>");
interface Source { readonly file: string; readonly fps?: number; readonly window?: readonly [number, number]; readonly turn?: boolean; readonly inPlace?: boolean }
const manifest = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url), "utf8")) as { body: Record<string, Source> };

const clipOf = (src: Source): FullClip => {
  if (src.turn || src.inPlace) throw new Error(`${src.file}: a clip turned round is not read here`);
  const buf = readFileSync(join(dir, src.file));
  const group = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), "");
  const node = (name: string): THREE.Object3D => {
    const n = group.getObjectByName(`mixamorig${name}`);
    if (!n) throw new Error(`no ${name} in ${src.file}`);
    return n;
  };
  // Mixamo's left is +X, the rig's -X: x turns over, and a rotation's y and z with it.
  const at = (name: string): Vec => {
    const v = node(name).getWorldPosition(new THREE.Vector3());
    return [-v.x, v.y, v.z];
  };
  group.updateMatrixWorld(true);
  const bound = Object.fromEntries(FULL_BONES.map((b) => [b, node(FULL_NODES[b]).getWorldQuaternion(new THREE.Quaternion()).invert()])) as Record<FullBone, THREE.Quaternion>;
  const bindAt = Object.fromEntries(FULL_BONES.map((b) => [b, at(FULL_NODES[b])])) as Record<FullBone, Vec>;
  const rest = Object.fromEntries(FULL_BONES.map((b) => [b, restOf(b, bindAt)])) as Record<FullBone, Quat>;
  const torso = (): TorsoPoints => ({ hips: at("Hips"), neck: at("Neck"), shoulderL: at("LeftArm"), shoulderR: at("RightArm") });
  const upright = inv(torsoAxes(torso(), 0));
  const feet = (["Left", "Right"] as const).map((s) => footPoints(at(`${s}Foot`), at(`${s}ToeBase`), at(`${s}Toe_End`)));
  const dist = (a: Vec, b: Vec): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const leg = dist(bindAt.thighL, bindAt.shinL) + dist(bindAt.shinL, bindAt.footL);
  const mixer = new THREE.AnimationMixer(group);
  const clip = group.animations[0]!;
  mixer.clipAction(clip).play();
  const [from, to] = src.window ?? [0, clip.duration];
  const cycle = Math.min(to, clip.duration) - from;
  const frames = Math.max(1, Math.round(cycle * (src.fps ?? 30)));
  const turns: Quat[][] = [];
  const low: number[] = [];
  const hands: (Omit<HandAt, "speed">)[][] = [[], []];
  for (let f = 0; f < frames; f++) {
    mixer.setTime(from + (f * cycle) / frames);
    group.updateMatrixWorld(true);
    const world = Object.fromEntries(FULL_BONES.map((b) => {
      const q = node(FULL_NODES[b]).getWorldQuaternion(new THREE.Quaternion()).multiply(bound[b]);
      return [b, [q.x, -q.y, -q.z, q.w] as Quat];
    })) as Record<FullBone, Quat>;
    turns.push(inTorso(world, rest, mul(torsoAxes(torso(), 0), upright)));
    low.push(...feet.map((p, i) => lowestOf(p, at(i ? "RightFoot" : "LeftFoot"), world[i ? "footR" : "footL"], world[i ? "toesR" : "toesL"]) / leg));
    (["Left", "Right"] as const).forEach((s, i) => hands[i]!.push({ elbow: at(`${s}ForeArm`), wrist: at(`${s}Hand`), knuckle: at(`${s}HandMiddle1`) }));
  }
  const m = (v: Vec): Vec => [v[0] / 100, v[1] / 100, v[2] / 100];
  const [left, right] = hands.map((h) => steadyHold(Array.from({ length: frames }, (_, f) => {
    const [a, b] = [h[Math.max(0, f - 1)]!, h[Math.min(frames - 1, f + 1)]!];
    const speed = (dist(m(a.wrist), m(b.wrist)) * (frames / cycle)) / Math.max(1, Math.min(frames - 1, f + 1) - Math.max(0, f - 1));
    return 100 * holdOf({ elbow: m(h[f]!.elbow), wrist: m(h[f]!.wrist), knuckle: m(h[f]!.knuckle), speed });
  }))) as [number[], number[]];
  const holds = left.flatMap((v, f) => [Math.round(v), Math.round(right[f]!)]);
  return { frames, turns: packFrames(turns), low: low.map((v) => Math.round(v * 1000)), ...(holds.some((v) => v > 50) ? { holds } : {}) };
};

const clips = Object.fromEntries(FULL.map((name) => [name, clipOf(manifest.body[name]!)]));
const module = fullClipsModule(clips, Object.fromEntries(FULL.map((name) => [name, manifest.body[name]!.file])));
writeFileSync(new URL("../../../packages/engine/src/renderer/clips/full-clips.generated.ts", import.meta.url), module);
console.log(Object.entries(clips).map(([k, c]) => `${k}: ${c.frames} frames, ${c.turns.length} B, feet ${Math.min(...c.low)}..${Math.max(...c.low)}`).join("\n"));
console.log(`${module.length} B, ${Math.round(module.length / Object.values(clips).reduce((n, c) => n + c.frames, 0))} B a frame`);
