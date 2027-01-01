import type { RotorCard } from "./cards";
import { PI, TAU, clamp, exp, pow, sinTurn } from "./math";
import { AIR } from "./modes";
import { ROTOR_VOICE, type RotorVoice } from "./presets";
import { BandPass, type Curve, Delay, OnePole, type Random, around, at, finish, randomOf } from "./signal";

/** What its rotors do over time: turns a minute. */
export interface RotorRun {
  readonly rpm: Curve;
  readonly seconds: number;
}

/** Points of one turn's pressure. */
const TURN = 2048;
/** Spread of one blade from another: its place, share of the gap, and its strength. */
const BLADE = 0.02;
/** How far a rotor's speed wanders, share, and how fast, Hz. */
const WANDER = 0.006;
const WANDER_RATE = 1.5;
/** Of a duct's wave, what its open end sends back. */
const DUCT_BACK = 0.55;

/** Blades a second: B·n/60. */
export const bladeRate = (card: RotorCard, rpm: number): number => (card.blades * rpm) / 60;

/** Speed of the blades' tips, m/s. */
const tipSpeed = (card: RotorCard, rpm: number): number => (TAU * card.radius * rpm) / 60;

/** One turn of a rotor past the listener: a bump of pressure a blade, as wide as its chord is of the circle, no mean. */
const turnOf = (card: RotorCard, random: Random): Float64Array => {
  const table = new Float64Array(TURN);
  const width = card.chord / (TAU * card.radius) / 2;
  for (let b = 0; b < card.blades; b++) {
    const place = (b + 0.5 + BLADE * (2 * random() - 1)) / card.blades;
    const strength = around(random, 2 * BLADE);
    for (let i = 0; i < TURN; i++) {
      let d = i / TURN - place;
      d -= Math.floor(d + 0.5);
      table[i] = table[i]! + strength * exp((-d * d) / (2 * width * width));
    }
  }
  const mean = table.reduce((s, x) => s + x, 0) / TURN;
  return table.map((x) => x - mean);
};

/** The pitch the air off a blade's edge hisses at: its speed over the layer on it, some 2% of the chord (Brooks, Pope, Marcolini). */
export const hissOf = (card: RotorCard, rpm: number): number => {
  const speed = tipSpeed(card, rpm);
  return (0.02 * pow(speed / AIR, -0.6) * speed) / (0.02 * card.chord);
};

/** Rotors from their build: blades a turn, tips' speed, chord, a duct around them and the motor that turns them. */
export const rotor = (card: RotorCard, run: RotorRun, seed: number, sampleRate: number, voice: RotorVoice = ROTOR_VOICE): Float32Array => {
  const random = randomOf(seed);
  const out = new Float32Array(Math.floor(run.seconds * sampleRate));
  const rpm0 = at(run.rpm, run.seconds / 2);
  const hiss = clamp(hissOf(card, rpm0), 200, sampleRate * 0.3);
  const duct = card.duct === undefined ? null : new Delay((2 * card.duct) / AIR, sampleRate);
  const walls = new OnePole(1500, sampleRate);
  for (let r = 0; r < card.rotors; r++) {
    const table = turnOf(card, random);
    const own = card.rotors === 1 ? 1 : 1 + card.spread * ((2 * r) / (card.rotors - 1) - 1);
    const air = new BandPass(hiss, 0.5, sampleRate);
    const slow = new OnePole(WANDER_RATE, sampleRate);
    let phase = random();
    for (let i = 0; i < out.length; i++) {
      // Low-passed noise: its swing falls with the root of the share of the band kept.
      const wander = slow.low(2 * random() - 1) * Math.sqrt(sampleRate / (TAU * WANDER_RATE));
      const rpm = at(run.rpm, i / sampleRate) * own * (1 + WANDER * wander);
      phase += rpm / 60 / sampleRate;
      phase -= Math.floor(phase);
      const x = phase * TURN;
      const k = Math.floor(x);
      const blade = table[k]! + (table[(k + 1) % TURN]! - table[k]!) * (x - k);
      const mach = tipSpeed(card, rpm) / AIR;
      // Sound pressure by the tips' speed to the 2.5th to 3rd: the power's fifth and sixth.
      const level = card.radius * mach * mach * Math.sqrt(mach);
      const hum = card.polePairs === undefined ? 0 : sinTurn(phase * card.polePairs * 2) + 0.5 * sinTurn(phase * card.polePairs * 6);
      out[i] = out[i]! + level * (voice.blades * blade + voice.air * air.next(2 * random() - 1) * (1 + 0.6 * blade)) + voice.motor * 0.002 * hum * mach;
    }
  }
  if (duct) for (let i = 0; i < out.length; i++) {
    const y = out[i]! + DUCT_BACK * walls.low(duct.read());
    duct.push(y);
    out[i] = y;
  }
  return finish(out, (voice.gain * 4) / (card.rotors * Math.sqrt(PI)), sampleRate);
};
