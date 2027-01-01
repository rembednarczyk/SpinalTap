import type { Debris, ImpactCard, Part, Plate } from "./cards";
import { PI, clamp, exp, ln, pow } from "./math";
import { MOUNT_DECAY, bandGain, bandsOf, contactTime, massOf, modesOf, shapeAt } from "./modes";
import { BandPass, type Random, around, finish, pushAt, randomOf, ring, settled } from "./signal";
import { ASPHALT, type ImpactVoice, CRASH_VOICE } from "./presets";

/** A push on a part: when (s), how hard (N·s), how long (s) and where (shares of its sides). */
interface Push {
  readonly t: number;
  readonly impulse: number;
  readonly tau: number;
  readonly x: number;
  readonly y: number;
}

/** What the crash itself is, from the mass, the energy and the force of crushing. */
export const crashOf = (card: ImpactCard, energy: number): { speed: number; depth: number; duration: number } => {
  const speed = Math.sqrt((2 * energy) / card.mass);
  return { speed, depth: energy / card.crush, duration: (card.mass * speed) / card.crush };
};

/** Gravity (m/s²), how much of its speed a bounced piece keeps, and how often it bounces. */
const G = 9.81;
const BOUNCE = 0.45;
const BOUNCES = 3;
/** Shares of the first touch's push that a part gets through the body. */
const THROUGH = 0.12;
/** Share of the parts folding at once; loose parts' knocks for each fold, how fast they die down (s) and how hard they start. */
const FOLDING = 0.5;
const LOOSE = 1.2;
const SETTLE = 0.25;
const LOOSE_SPEED = 0.35;
/** Parts of its own length a fold moves by as it snaps, and the share of its push its faces meet with once it has shut. */
const SNAP = 1 / 8;
const SHUT = 0.35;
/** Tones a small piece gets, and the width of a band of the rest. */
const PIECE_VOICES = 4;
const BAND_Q = 1.4;

const place = (random: Random): { x: number; y: number } => ({ x: 0.1 + 0.8 * random(), y: 0.1 + 0.8 * random() });

/** The pushes on one part: the first touch through the body, then its folds while the car is crushed, slowing down, then the knocks of what came loose. */
const pushesOf = (card: ImpactCard, part: Part, energy: number, random: Random): Push[] => {
  const { speed, depth, duration } = crashOf(card, energy);
  const { nose } = card;
  const pushes: Push[] = [
    { t: 0.002 * random(), impulse: 2 * nose.mass * speed * THROUGH * around(random, 0.4), tau: contactTime(nose.mass, nose.radius, nose.material, part.material, speed), ...place(random) },
  ];
  const { mass } = massOf(part);
  const length = part.shape === "plate" ? Math.max(part.a, part.b) : part.length;
  const folded = (mass * Math.min(card.fold, length)) / length;
  const clack = (v: number): number => contactTime(folded, card.fold / 4, part.material, part.material, v);
  const folds = (depth / card.fold) * FOLDING;
  for (let n = Math.floor(folds + random()); n > 0; n--) {
    const when = random();
    const v = speed * (1 - when) + 0.5;
    const push = { t: duration * when, impulse: 2 * folded * v * around(random, 0.6), ...place(random) };
    pushes.push({ ...push, tau: (SNAP * card.fold) / v });
    // Metal meets metal only where the car is crushed by a whole fold and more.
    if (depth * (2 * when - when * when) > card.fold) pushes.push({ ...push, impulse: SHUT * push.impulse, tau: clack(v) });
  }
  for (let n = Math.floor(folds * LOOSE + random()); n > 0; n--) {
    const late = -ln(1 - 0.98 * random());
    const v = speed * LOOSE_SPEED * exp(-late) + 0.1;
    pushes.push({ t: duration + SETTLE * late, impulse: 2 * folded * v * around(random, 0.6), tau: clack(v), ...place(random) });
  }
  return pushes.sort((a, b) => a.t - b.t);
};

/** The pieces' falls: each thrown up with the crash and bouncing on the asphalt. */
const fallsOf = (debris: Debris, energy: number, speed: number, duration: number, random: Random): { piece: Plate; pushes: Push[] }[] =>
  Array.from({ length: Math.floor(energy * debris.perJoule + random()) }, () => {
    const [small, large] = debris.side;
    const share = random();
    const a = small + (large - small) * share * share;
    const piece: Plate = { shape: "plate", material: debris.material, a, b: a * (0.5 + 0.5 * random()), thickness: debris.thickness * around(random, 0.2), count: 1 };
    const { mass } = massOf(piece);
    const up = 0.35 * speed * random();
    const height = 0.3 + 0.6 * random();
    let v = Math.sqrt(up * up + 2 * G * height);
    let t = duration * random() + (up + v) / G;
    const pushes: Push[] = [];
    for (let i = 0; i < BOUNCES; i++) {
      pushes.push({ t, impulse: (1 + BOUNCE) * mass * v, tau: contactTime(mass, 0.004, debris.material, ASPHALT, v), ...place(random) });
      v *= BOUNCE * around(random, 0.3);
      t += (2 * v) / G;
    }
    return { piece, pushes };
  });

/** A part's tones, each struck by every push as its length lets through. */
const toll = (out: Float32Array, part: Part, pushes: readonly Push[], voices: number, level: number, sampleRate: number, random: Random): void => {
  for (const mode of modesOf(part, voices, sampleRate * 0.42, random)) {
    const hits = pushes.flatMap((p): [number, number][] => {
      const sample = Math.floor(p.t * sampleRate);
      const push = level * p.impulse * mode.gain * shapeAt(mode, p.x, p.y) * pushAt(mode.f, p.tau);
      return sample < out.length ? [[sample, push]] : [];
    });
    ring(out, hits, mode.f, mode.decay, sampleRate);
  }
};

/** The tones too many to ring one by one: noise in half octaves, each fading as that pitch fades in the sheet. */
const rest = (out: Float32Array, sheets: readonly { part: Plate; pushes: readonly Push[] }[], level: number, sampleRate: number, random: Random): void => {
  for (const f of bandsOf(125, Math.min(12_000, sampleRate * 0.4))) {
    const power = new Float64Array(out.length);
    let loss = 0;
    for (const { part, pushes } of sheets) {
      const gain = level * bandGain(part, f);
      loss += part.material.loss / sheets.length;
      for (const p of pushes) {
        const i = Math.floor(p.t * sampleRate);
        const a = p.impulse * gain * pushAt(f, p.tau);
        if (i < out.length) power[i] = power[i]! + a * a;
      }
    }
    const keep = 1 - (2 * (MOUNT_DECAY + PI * loss * f)) / sampleRate;
    const band = new BandPass(f, BAND_Q, sampleRate);
    // White noise of variance 1/3 through the band, brought back to 1.
    const even = Math.sqrt((3 * sampleRate * BAND_Q) / (PI * f));
    let p = 0;
    for (let i = 0; i < out.length; i++) {
      p = settled(p * keep + power[i]!);
      out[i] = out[i]! + band.next((2 * random() - 1) * Math.sqrt(p)) * even;
    }
  }
};

/** Seconds a crash lasts to its last piece on the ground. */
export const impactSeconds = (energy: number): number => 0.9 + 0.5 * clamp(pow(energy / 200_000, 0.3), 0, 1.5);

/**
 * A body crushed on something firm with `energy` joules: its parts ring by their size, thickness and material,
 * each push as long as the masses and hardness make it, what has no tone of its own as noise, pieces falling after.
 */
export const impact = (card: ImpactCard, params: { readonly energy: number }, seed: number, sampleRate: number, voice: ImpactVoice = CRASH_VOICE): Float32Array => {
  const random = randomOf(seed);
  const { speed, duration } = crashOf(card, params.energy);
  const out = new Float32Array(Math.floor(impactSeconds(params.energy) * sampleRate));
  const sheets: { part: Plate; pushes: Push[] }[] = [];
  for (const part of card.parts) {
    for (let i = 0; i < part.count; i++) {
      const pushes = pushesOf(card, part, params.energy, random);
      toll(out, part, pushes, voice.voices, voice.tones, sampleRate, random);
      if (part.shape === "plate") sheets.push({ part, pushes });
    }
  }
  if (voice.rest > 0) rest(out, sheets, voice.rest, sampleRate, random);
  for (const d of card.debris) for (const { piece, pushes } of fallsOf(d, params.energy, speed, duration, random)) toll(out, piece, pushes, PIECE_VOICES, voice.debris, sampleRate, random);
  return finish(out, voice.gain, sampleRate);
};
