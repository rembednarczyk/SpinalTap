import { describe, expect, it } from "vitest";
import { type EngineCard, KOZIOL_ENGINE, KOZIOL_FRONT, LARGE_DRONE, LARGE_FAN, R4, R5, R6, ROTOR_VOICE, SMALL_DRONE, SMALL_FAN, STEEL, V8, bladeRate, crashOf, engine, firingRate, hissOf, impact, meanPressure, rotor } from "../../../packages/engine/src/audio/gen/index";
import { contactTime, modesOf, plateTone } from "../../../packages/engine/src/audio/gen/modes";
import { brightness, db, heard, peak, repetition, spectrum, toneAt } from "../src/miary";

/** Stage 1's acceptance (ADR-0146): a card's build comes out in the sound, measured with nothing known of the card. */
const RATE = 48_000;
const flat = (v: number) => ({ rate: 1, values: [v] });
const median = (xs: number[]): number => xs.sort((a, b) => a - b)[xs.length >> 1]!;
const SEEDS = [1, 2, 3, 4, 5];
const steady = (card: EngineCard, rpm: number, torque = 300): Float32Array => engine(card, { rpm: flat(rpm), torque: flat(torque), seconds: 2.5 }, 1, RATE).slice(RATE / 2);

/** Share of the power of orders 0.5..8 in those that `pick` takes, dB. */
const orders = (x: Float32Array, rpm: number, pick: (order: number) => boolean): number => {
  const s = spectrum(x, RATE);
  let [all, some] = [0, 0];
  for (let order = 0.5; order <= 8; order += 0.5) {
    const p = toneAt(s, (order * rpm) / 60, 1.5);
    all += p;
    if (pick(order)) some += p;
  }
  return 10 * Math.log10(some / all);
};

describe("an engine from its build", () => {
  const revs = [900, 2000, 3000, 4500, 6600];

  it.each([["R4", R4, 4], ["R6", R6, 6]] as const)("%s fires N·n/120 times a second at five speeds, to 1%", (_, card, n) => {
    for (const rpm of revs) {
      expect(firingRate(card, rpm)).toBe((n * rpm) / 120);
      expect(Math.abs(repetition(steady(card, rpm), RATE, 5, 600) / ((n * rpm) / 120) - 1)).toBeLessThan(0.01);
    }
  });

  it.each([["the flat six", KOZIOL_ENGINE, 6], ["the V8", V8, 8], ["the R5 nothing was set by", R5, 5]] as const)("%s repeats each firing, or each few of them alike", (_, card, n) => {
    for (const rpm of revs) {
      const firings = (n * rpm) / 120 / repetition(steady(card, rpm), RATE, 5, 600);
      expect(Math.abs(firings / Math.round(firings) - 1)).toBeLessThan(0.01);
      expect(n % Math.round(firings)).toBe(0);
    }
  });

  it("has the orders of its cylinders: 2, 4, 6 of four, 2.5, 5 of five, 3, 6 of six", () => {
    for (const [card, step] of [[R4, 2], [R5, 2.5], [R6, 3]] as const) {
      expect(orders(steady(card, 3000), 3000, (o) => o % step === 0)).toBeGreaterThan(-0.3);
    }
  });

  it("burbles as a cross-plane V8 in orders 0.5, 1.5 and 2.5 only with a pipe to each bank", () => {
    const joined: EngineCard = { ...V8, firing: V8.firing.map((f) => ({ ...f, bank: 0 })), banks: [V8.banks[0]!] };
    for (const rpm of [2000, 4500]) for (const order of [0.5, 1.5, 2.5]) {
      const of = (card: EngineCard): number => orders(steady(card, rpm), rpm, (o) => o === order);
      expect(of(V8) - of(joined), `order ${order} at ${rpm}`).toBeGreaterThan(10);
    }
    expect(orders(steady(R4, 2000), 2000, (o) => o % 1 !== 0)).toBeLessThan(-15);
  });

  it("is louder pulling than coasting, and never silent or broken", () => {
    for (const card of [KOZIOL_ENGINE, R4, R6, V8]) {
      const [pull, coast] = [steady(card, 5000, 410), steady(card, 5000, -40)];
      expect(heard(pull, RATE) - heard(coast, RATE)).toBeGreaterThan(6);
      for (const x of [pull, coast]) {
        expect(x.every(Number.isFinite)).toBe(true);
        expect(peak(x)).toBeLessThan(1);
        expect(heard(x, RATE)).toBeGreaterThan(-50);
      }
    }
  });

  it("takes the pressure on its pistons from the torque, its friction and its size", () => {
    expect(meanPressure(KOZIOL_ENGINE, 420, 0) / 1e5).toBeCloseTo((4 * Math.PI * 434) / 0.004 / 1e5, 6);
    expect(meanPressure(KOZIOL_ENGINE, 0, 2000)).toBeGreaterThan(meanPressure(KOZIOL_ENGINE, 0, 1000));
    expect(meanPressure(KOZIOL_ENGINE, -500, 1000)).toBe(0);
  });
});

describe("a crash from a car's build", () => {
  const takes = (card: typeof KOZIOL_FRONT, kJ: number): { loud: number; bright: number } => {
    const xs = SEEDS.map((s) => impact(card, { energy: kJ * 1000 }, s, RATE));
    for (const x of xs) {
      expect(x.every(Number.isFinite)).toBe(true);
      expect(peak(x)).toBeLessThan(1);
    }
    return { loud: median(xs.map((x) => heard(x, RATE))), bright: median(xs.map((x) => brightness(x, RATE))) };
  };
  const thicker = (k: number): typeof KOZIOL_FRONT => ({ ...KOZIOL_FRONT, parts: KOZIOL_FRONT.parts.map((p) => (p.shape === "plate" ? { ...p, thickness: p.thickness * k } : { ...p, wall: p.wall * k })) });

  it("is louder and brighter with energy", () => {
    const [a, b, c, d] = [5, 20, 60, 200].map((e) => takes(KOZIOL_FRONT, e));
    for (const [less, more] of [[a!, b!], [b!, c!], [c!, d!]] as const) {
      expect(more.loud - less.loud).toBeGreaterThan(3);
      expect(more.bright / less.bright).toBeGreaterThan(1.15);
    }
  });

  it("lasts and crushes as its mass and force say", () => {
    const { speed, depth, duration } = crashOf(KOZIOL_FRONT, 135_000);
    expect(speed).toBeCloseTo(Math.sqrt(200), 9);
    expect(depth).toBeCloseTo(135 / 260, 9);
    expect(duration).toBeCloseTo((2 * depth) / speed, 9);
  });

  it("rings a sheet of no card at the pitch its size and thickness give: thicker is higher, larger lower", () => {
    const strongest = (a: number, thickness: number): number => {
      const sheet = { shape: "plate", material: STEEL, a, b: a * 0.8, thickness, count: 1 } as const;
      const x = impact({ ...KOZIOL_FRONT, parts: [sheet], debris: [] }, { energy: 4000 }, 3, RATE, { tones: 1, rest: 0, debris: 0, voices: 60, gain: 0.0001 });
      const { power, step } = spectrum(x, RATE);
      const first = plateTone(sheet, 1, 1);
      const near = Array.from(power.slice(0, Math.floor((1.6 * first) / step)));
      const f = near.indexOf(Math.max(...near)) * step;
      expect(Math.abs(f / first - 1)).toBeLessThan(0.02);
      return f;
    };
    const f = strongest(0.1, 0.0008);
    expect(strongest(0.1, 0.0016) / f).toBeCloseTo(2, 1);
    expect(strongest(0.2, 0.0016) / f).toBeCloseTo(0.5, 1);
  });

  it("is brighter and quieter of a car of thicker sheet than any used to set it", () => {
    const [thin, now, thick] = [0.5, 1, 2].map((k) => takes(thicker(k), 60));
    expect(thin!.loud).toBeGreaterThan(now!.loud + 2);
    expect(now!.loud).toBeGreaterThan(thick!.loud + 2);
    expect(thick!.bright).toBeGreaterThan(1.2 * now!.bright);
    expect(now!.bright).toBeGreaterThan(thin!.bright);
  });

  it("touches for shorter when lighter, faster or harder", () => {
    const now = contactTime(0.2, 0.01, STEEL, STEEL, 5);
    expect(contactTime(0.1, 0.01, STEEL, STEEL, 5)).toBeCloseTo(now * 0.5 ** 0.4, 9);
    expect(contactTime(0.2, 0.01, STEEL, STEEL, 10)).toBeCloseTo(now * 0.5 ** 0.2, 9);
    expect(contactTime(0.2, 0.01, { ...STEEL, young: STEEL.young / 4 }, STEEL, 5)).toBeGreaterThan(1.3 * now);
  });

  it("draws one tone a step of pitch for thousands, as loud as all of them", () => {
    const sheet = KOZIOL_FRONT.parts[0]!;
    const loud = (voices: number): number => modesOf(sheet, voices, 12_000, () => 0.5).reduce((s, m) => s + m.gain ** 2, 0);
    expect(modesOf(sheet, 40, 12_000, () => 0.5).length).toBeLessThanOrEqual(40);
    expect(Math.abs(10 * Math.log10(loud(40) / loud(400)))).toBeLessThan(1);
  });
});

describe("rotors from their build", () => {
  const spin = (card: typeof SMALL_FAN, rpm: number, air = ROTOR_VOICE.air): Float32Array => rotor(card, { rpm: flat(rpm), seconds: 2 }, 1, RATE, { ...ROTOR_VOICE, air });

  it("beats its blades as often as they pass, a large fan lower than a small one", () => {
    for (const [card, rpm] of [[SMALL_FAN, 2600], [SMALL_FAN, 1500], [LARGE_FAN, 760]] as const) {
      const beats = bladeRate(card, rpm) / repetition(spin(card, rpm, 0), RATE, 5, 600);
      expect(Math.abs(beats / Math.round(beats) - 1)).toBeLessThan(0.01);
      expect(card.blades % Math.round(beats)).toBe(0);
    }
    expect(bladeRate(LARGE_FAN, 760)).toBeCloseTo(63.3, 1);
    expect(hissOf(LARGE_FAN, 760)).toBeLessThan(hissOf(SMALL_FAN, 2600) / 2);
    expect(brightness(spin(LARGE_FAN, 760), RATE)).toBeLessThan(brightness(spin(SMALL_FAN, 2600), RATE) / 2);
    expect(brightness(spin(LARGE_DRONE, 4200), RATE)).toBeLessThan(brightness(spin(SMALL_DRONE, 15_000), RATE));
  });

  it("is louder faster, by the tips' speed to some 2.5", () => {
    const gain = db(peak(spin(SMALL_DRONE, 15_000))) - db(peak(spin(SMALL_DRONE, 7500)));
    expect(gain).toBeGreaterThan(12);
    expect(gain).toBeLessThan(18);
  });

  it("gives four rotors four pitches, one rotor one", () => {
    const wide = (card: typeof SMALL_DRONE): number => {
      const s = spectrum(spin(card, 15_000), RATE);
      return toneAt(s, 750 * 1.02, 4) / toneAt(s, 750, 4);
    };
    expect(wide(SMALL_DRONE)).toBeGreaterThan(20 * wide({ ...SMALL_DRONE, rotors: 1 }));
  });
});
