import type { EngineCard } from "./cards";
import { PI, clamp, exp, pow, sinTurn } from "./math";
import { ENGINE_VOICE, type EngineVoice } from "./presets";
import { BandPass, type Curve, Delay, OnePole, around, at, finish, randomOf, settled } from "./signal";

/** What an engine does over time: revs (rpm) and the torque at its crank (N·m, negative when it holds the car back). */
export interface EngineRun {
  readonly rpm: Curve;
  readonly torque: Curve;
  readonly seconds: number;
}

/** Speed of sound in hot exhaust gas (some 480 °C), m/s. */
const GAS = 540;
/** When the exhaust valves open and close, and the intake's, in turns of the cycle after firing. */
const EXHAUST = [130 / 720, 370 / 720] as const;
const INTAKE = [350 / 720, 580 / 720] as const;
/** Mean pressure over the piston (Pa) that leaves one bar over the pipe's when the valve opens. */
const PER_BAR = 350_000;
/** The valve's lift lets the gas out within this, s. */
const LIFT = 0.00012;
/** Of a pipe's wave, what its open end sends back (upside down). */
const BACK = 0.62;
/** Spread of one cylinder from another, and of one of its cycles from the next. */
const CYLINDER = 0.07;
const CYCLE = 0.05;
/** Samples between two readings of what changes slowly. */
const SLOW = 32;

/** A pipe shut at one end and open at the other: rings at odd quarters, c/4L, 3c/4L... */
class Pipe {
  private readonly there: Delay;
  private readonly back: Delay;
  private readonly walls: OnePole;

  constructor(length: number, sampleRate: number) {
    this.there = new Delay(length / GAS, sampleRate);
    this.back = new Delay(length / GAS, sampleRate);
    this.walls = new OnePole(4200, sampleRate);
  }

  /** The gas going in, the wave that reaches the open end going out. */
  next(x: number): number {
    const end = this.there.read();
    this.there.push(x + this.back.read());
    this.back.push(-BACK * this.walls.low(end));
    return end * (1 + BACK);
  }
}

/** The silencer: the wave split over chambers of its lengths and joined again, its packing taking the top. */
class Silencer {
  private readonly chambers: readonly Delay[];
  private readonly packing: OnePole;

  constructor(card: EngineCard, sampleRate: number) {
    this.chambers = card.silencer.chambers.map((l) => new Delay(l / GAS, sampleRate));
    this.packing = new OnePole(card.silencer.packing, sampleRate);
  }

  next(x: number): number {
    let sum = 0;
    for (const c of this.chambers) {
      sum += c.read();
      c.push(x);
    }
    return this.packing.low(sum / this.chambers.length);
  }
}

interface Cylinder {
  readonly bank: number;
  readonly strength: number;
  readonly runner: Delay;
  phase: number;
  /** This cycle's own strength, and the two fading states of its burst of gas. */
  cycle: number;
  slow: number;
  quick: number;
}

const cylindersOf = (card: EngineCard, random: () => number, sampleRate: number): Cylinder[] =>
  card.firing.map(({ angle, bank }, i) => ({
    bank,
    strength: around(random, CYLINDER),
    runner: new Delay(card.runners[i]! / GAS, sampleRate),
    phase: 1 - angle / 720,
    cycle: 1,
    slow: 0,
    quick: 0,
  }));

/** Where the phase lies between two turns, 0..1, or -1 outside. */
const within = (phase: number, [from, to]: readonly [number, number]): number => (phase < from || phase > to ? -1 : (phase - from) / (to - from));

/** Mean pressure over a cylinder (Pa) at a torque: what the crank gives and what its own friction takes. */
export const meanPressure = (card: EngineCard, torque: number, rpm: number): number =>
  Math.max(0, (4 * PI * (torque + card.friction[0] + (card.friction[1] * rpm) / 1000)) / card.displacement);

/** Firings a second: N·n/120. */
export const firingRate = (card: EngineCard, rpm: number): number => (card.firing.length * rpm) / 120;

/**
 * A four-stroke engine from its build: each cylinder on its own phase lets its gas out when its valve opens (a burst
 * as strong as it burned, then what its piston pushes), down its own pipe to its bank's, and the banks' out on their
 * own or through a common one and a silencer. The jet's and the intake's noise follow the flow, so the load.
 */
export const engine = (card: EngineCard, run: EngineRun, seed: number, sampleRate: number, voice: EngineVoice = ENGINE_VOICE): Float32Array => {
  const random = randomOf(seed);
  const samples = new Float32Array(Math.floor(run.seconds * sampleRate));
  const cylinders = cylindersOf(card, random, sampleRate);
  const volume = card.displacement / cylinders.length;
  const pipes = card.banks.map((b) => new Pipe(b.length, sampleRate));
  const ends = card.banks.map(() => ({ silencer: new Silencer(card, sampleRate), edge: new OnePole(600, sampleRate) }));
  const common = { pipe: new Pipe(card.common.length, sampleRate), silencer: new Silencer(card, sampleRate), edge: new OnePole(600, sampleRate) };
  const jet = new OnePole(900, sampleRate);
  const intakeBand = new BandPass(420, 0.8, sampleRate);
  const block = new BandPass(1900, 1.2, sampleRate);
  // The valve's area empties the cylinder in V/(A·c).
  const empty = volume / (card.valve * GAS);
  const slowKeep = exp(-1 / (empty * sampleRate));
  const quickKeep = exp(-1 / (LIFT * sampleRate)) * slowKeep;
  let lift = 1;
  let ticking = 1;
  const flows = new Float64Array(pipes.length);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate;
    const rpm = at(run.rpm, t);
    const turn = rpm / 120 / sampleRate;
    const excess = meanPressure(card, at(run.torque, t), rpm) / PER_BAR;
    const pushed = (volume * PI * rpm) / 60;
    flows.fill(0);
    let drawn = 0;
    let tick = 0;
    for (const c of cylinders) {
      const before = c.phase;
      c.phase += turn;
      if (c.phase >= 1) {
        c.phase -= 1;
        c.cycle = around(random, CYCLE);
        tick += 1;
      }
      if (before < EXHAUST[0] && c.phase >= EXHAUST[0]) {
        const burst = ((volume / empty) * (0.04 + excess) * c.strength * c.cycle) / (1 - LIFT / empty);
        // The part of this sample the valve has been open.
        const late = (c.phase - EXHAUST[0]) / turn;
        c.slow += burst * (1 - late * (1 - slowKeep));
        c.quick += burst * (1 - late * (1 - quickKeep));
      }
      const stroke = within(c.phase, EXHAUST);
      const gone = c.slow - c.quick + (stroke < 0 ? 0 : pushed * sinTurn(stroke / 2));
      c.slow = settled(c.slow * slowKeep);
      c.quick = settled(c.quick * quickKeep);
      flows[c.bank] = flows[c.bank]! + c.runner.read();
      c.runner.push(gone);
      const suck = within(c.phase, INTAKE);
      if (suck >= 0) drawn += pushed * sinTurn(suck / 2);
    }
    let together = 0;
    let sound = 0;
    let gas = 0;
    const noise = 2 * random() - 1;
    for (let b = 0; b < pipes.length; b++) {
      const end = pipes[b]!.next(flows[b]!);
      together += end * card.common.share;
      const own = ends[b]!.silencer.next(end) * (1 - card.common.share);
      // An open end sounds by how fast its flow changes, up to a fixed 600 Hz (the card's `tail` is not read yet).
      sound += card.banks[b]!.near * ends[b]!.edge.high(own);
      gas += Math.abs(own);
    }
    const end = common.silencer.next(common.pipe.next(together));
    sound += common.edge.high(end);
    gas += Math.abs(end);
    const load = clamp(excess / 3.5, 0, 1.2);
    if (i % SLOW === 0) {
      // An engine on a light load is some 25 dB under a full one; the game needs it heard.
      lift = voice.lift === 0 ? 1 : pow(0.06 + load, -voice.lift);
      ticking = pow(rpm / 3000, 0.8);
    }
    samples[i] = lift * (
      voice.exhaust * sound +
      voice.jet * jet.high(noise) * ((gas * gas) / (1 + 0.7 * gas)) +
      voice.intake * intakeBand.next(drawn * (0.3 + load) * (1 + 1.5 * noise)) +
      voice.block * block.next((tick + 0.05 * noise) * 0.06) * ticking
    );
  }
  return finish(samples, voice.gain, sampleRate);
};
