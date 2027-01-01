/** `pnpm dzwieki proba` (ADR-0146, stage 1): the trial's sounds made, measured and written as files to listen to. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { engineToday } from "./dzis";
import { type Drive, SECONDS, drive } from "./jazda";
import { brightness, burst, db, heard, octaves, peak } from "./miary";
import { read, recording, writeMp3 } from "./nagrania";
import { type Pair, blind, joined, level, piece, together } from "./pary";
import { browserHashes, hashOf } from "./przegladarka";
import { residue } from "./reszta";
import { ENERGIES, RATE, type Revs, SOUNDS, make } from "./zestaw";

/** The recording the game plays for a crash of so many kJ today (`hitCue`), its first take. */
export const TODAY: Readonly<Record<(typeof ENERGIES)[number], string>> = { 5: "car-tap-000", 20: "car-bump-000", 60: "car-crash-000", 200: "car-crash-heavy-000" };
/** Level of a recording's residue under the tones it goes with, dB of the loudest 50 ms. */
const RESIDUE_UNDER = 3;
/** Parts of the drive that make a pair: idle and first gear, two changes of gear, held back by the engine. */
const PARTS = [["jałowy i gaz", 1.5, 6], ["zmiany biegów", 4, 9], ["hamowanie silnikiem", 8.5, 13.5]] as const;
const PAIR_SEED = 20270101;

export interface Options {
  readonly out: string;
  readonly browser: boolean;
}

/** A sound from 4 ms before it first comes within 20 dB of its peak, those 4 ms faded in: cut on the spot it would click. */
export const fromOnset = (x: Float32Array): Float32Array => {
  const from = peak(x) / 10;
  const lead = Math.round(0.004 * RATE);
  return x.slice(Math.max(0, x.findIndex((v) => Math.abs(v) >= from) - lead)).map((v, i) => (i < lead ? (v * i) / lead : v));
};

/** The generator's tones with what a recording keeps without its own. */
export const withResidue = (tones: Float32Array, taken: Float32Array): Float32Array => {
  const left = residue(fromOnset(taken));
  const gain = 10 ** ((burst(tones, RATE) - RESIDUE_UNDER - burst(left, RATE)) / 20);
  const out = new Float32Array(Math.max(tones.length, left.length));
  return out.map((_, i) => (tones[i] ?? 0) + gain * (left[i] ?? 0));
};

const revsOf = (d: Drive): Revs => ({ rate: d.rate, seconds: SECONDS, rpm: d.smooth, torque: d.torque });

/** The generator's sounds and what each costs, ms for a second of sound in Node. */
const made = (revs: Revs): { sounds: Map<string, Float32Array>; cost: Record<string, number> } => {
  // Warm first: the engine's compiler, not the model, would pay in the first one.
  make("zderzenie-5kJ-budowa", revs);
  const cost: Record<string, number> = {};
  const sounds = new Map(
    SOUNDS.map((name) => {
      const from = performance.now();
      const x = make(name, revs);
      cost[name] = (performance.now() - from) / (x.length / RATE);
      return [name, x] as const;
    }),
  );
  return { sounds, cost };
};

/** One line of the table of files. */
const measured = (x: Float32Array): { s: number; szczyt: number; lufs: number; jasnosc: number; oktawy: string } => ({
  s: Number((x.length / RATE).toFixed(2)),
  szczyt: Number(db(peak(x)).toFixed(1)),
  lufs: Number(heard(x, RATE).toFixed(1)),
  jasnosc: Math.round(brightness(x, RATE)),
  oktawy: octaves(x, RATE).join(" "),
});

/** Every version by name: today's, the generator's, and both together. */
const versions = (d: Drive): { all: Map<string, Float32Array>; cost: Record<string, number>; hashes: Record<string, string> } => {
  const { sounds, cost } = made(revsOf(d));
  const hashes = Object.fromEntries([...sounds].map(([n, x]) => [n, hashOf(x)]));
  const all = new Map<string, Float32Array>();
  for (const e of ENERGIES) {
    const taken = recording(TODAY[e], RATE);
    all.set(`zderzenie-${e}kJ-dzis`, taken);
    all.set(`zderzenie-${e}kJ-budowa`, sounds.get(`zderzenie-${e}kJ-budowa`)!);
    all.set(`zderzenie-${e}kJ-reszta`, withResidue(sounds.get(`zderzenie-${e}kJ-tony`)!, taken));
  }
  const loop = recording("engine-loop-000", RATE);
  all.set("silnik-dzis", engineToday(loop, d, "dzis", RATE));
  all.set("silnik-pelny-zakres", engineToday(loop, d, "pelny-zakres", RATE));
  for (const [n, x] of sounds) if (!n.startsWith("zderzenie")) all.set(n, x);
  return { all, cost, hashes };
};

const pairsOf = (all: ReadonlyMap<string, Float32Array>): Pair[] => {
  const crash = (e: number, made: string): Pair => ({
    what: `zderzenie ${e} kJ`,
    old: [`zderzenie-${e}kJ-dzis`, fromOnset(all.get(`zderzenie-${e}kJ-dzis`)!)],
    made: [`zderzenie-${e}kJ-${made}`, all.get(`zderzenie-${e}kJ-${made}`)!],
  });
  const part = (name: string, [, from, to]: (typeof PARTS)[number]): readonly [string, Float32Array] => [name, piece(all.get(name)!, from, to, RATE)];
  return [
    ...ENERGIES.map((e) => crash(e, "budowa")),
    crash(20, "reszta"),
    crash(200, "reszta"),
    ...PARTS.map((p): Pair => ({ what: `silnik, ${p[0]}`, old: part("silnik-dzis", p), made: part("silnik-budowa", p) })),
    ...PARTS.map((p): Pair => ({ what: `silnik, ${p[0]}`, old: part("silnik-pelny-zakres", p), made: part("silnik-budowa", p) })),
  ];
};

/** The files with several sounds: today's, a silence, the new ones, at one loudness; a ladder keeps its own levels. */
const rows = (all: ReadonlyMap<string, Float32Array>): Map<string, Float32Array> => {
  const of = (...names: string[]): Float32Array[] => names.map((n) => all.get(n)!);
  const even = (...names: string[]): Float32Array => joined(level(of(...names), RATE), RATE);
  const files = new Map<string, Float32Array>();
  for (const e of ENERGIES) files.set(`1-zderzenie-${e}kJ-dzis-budowa-reszta`, even(...["dzis", "budowa", "reszta"].map((v) => `zderzenie-${e}kJ-${v}`)));
  for (const v of ["budowa", "reszta"]) files.set(`2-zderzenie-od-5-do-200kJ-${v}`, joined(together(of(...ENERGIES.map((e) => `zderzenie-${e}kJ-${v}`))), RATE, 0.6));
  files.set("3-silnik-dzis-pelny-zakres-budowa", even("silnik-dzis", "silnik-pelny-zakres", "silnik-budowa"));
  files.set("4-silnik-r4-r6-v8", even("silnik-r4", "silnik-r6", "silnik-v8"));
  files.set("5-wentylator-maly-duzy", even("wentylator-maly", "wentylator-duzy"));
  files.set("6-dron-maly-duzy", even("dron-maly", "dron-duzy"));
  return files;
};

/** Makes, measures and writes all of it; the answer's lines. */
export const proba = async ({ out, browser }: Options): Promise<string[]> => {
  for (const dir of ["pojedyncze", "slepe-pary"]) mkdirSync(join(out, dir), { recursive: true });
  const d = drive();
  const { all, cost, hashes } = versions(d);
  const bad = [...all].filter(([, x]) => x.some((v) => !Number.isFinite(v)) || peak(x) >= 1).map(([n]) => n);
  if (bad.length > 0) throw new Error(`NaN albo szczyt od 0 dBFS: ${bad.join(", ")}`);
  for (const [n, x] of all) writeMp3(join(out, "pojedyncze", `${n}.mp3`), level([x], RATE)[0]!, RATE);
  for (const [n, x] of rows(all)) writeMp3(join(out, `${n}.mp3`), x, RATE);
  const pairs = blind(pairsOf(all), PAIR_SEED, RATE);
  const gaps: number[] = [];
  for (const p of pairs) {
    const path = join(out, "slepe-pary", `${p.file}.mp3`);
    writeMp3(path, joined(p.sounds, RATE), RATE);
    // Measured in the file itself, its padding of some 0.05 s within the silence.
    const back = read(path, RATE);
    const edge = p.sounds[0].length + Math.round(RATE / 2);
    gaps.push(Math.abs(heard(back.slice(0, edge), RATE) - heard(back.slice(edge), RATE)));
  }
  writeFileSync(join(out, "klucz-po-odsluchu.json"), JSON.stringify(Object.fromEntries(pairs.map((p) => [p.file, { co: p.what, A: p.a, B: p.b }])), null, 1));
  const chromium = browser ? await browserHashes(revsOf(d)) : null;
  const differ = chromium ? SOUNDS.filter((n) => chromium.hashes[n] !== hashes[n]) : [];
  const table = Object.fromEntries([...all].map(([n, x]) => [n, measured(x)]));
  writeFileSync(join(out, "pomiary.json"), JSON.stringify({ dzwieki: table, koszt_ms_na_s_node: cost, sha256: hashes, chromium, pary_roznica_LU: Math.max(...gaps) }, null, 1));
  if (differ.length > 0) throw new Error(`inne próbki w Chromium ${chromium!.version}: ${differ.join(", ")}`);
  return [
    `${all.size} dźwięków, ${pairs.length} ślepych par (kontrolna w środku), pliki w ${out}`,
    `pary: różnica głośności do ${Math.max(...gaps).toFixed(2)} LU`,
    chromium ? `próbki: ${SOUNDS.length} z ${SOUNDS.length} skrótów takie same w Node ${process.version} i Chromium ${chromium.version}` : "próbki: Chromium pominięty",
    `koszt w Node (serwer, nie telefon): ${Object.entries(cost).map(([n, ms]) => `${n} ${ms.toFixed(0)}`).join(", ")} ms na sekundę dźwięku`,
    "pomiary: pomiary.json; klucz par: klucz-po-odsluchu.json",
  ];
};
