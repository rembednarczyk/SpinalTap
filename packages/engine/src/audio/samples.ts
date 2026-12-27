import type { AudioCue } from "@seki/core";
import { FileGone, FileRetries, fetchFile } from "../file-retry";

/**
 * Recorded variants of one sound. A variant is picked at random (never the same one twice in a
 * row when there is a choice) and played at a slightly random pitch, so repeated steps and
 * shots do not sound machine-gunned.
 */
export interface SampleSet {
  /** Absolute or page-relative URLs; the app resolves them, the engine never builds paths. */
  readonly urls: readonly string[];
  /** Linear gain of the recording (default 1). */
  readonly gain?: number;
  /** Random pitch spread: playback rate is 1 ± pitch (default 0.04). */
  readonly pitch?: number;
  /** Alley reverb send 0..1; defaults to the synth recipe's send. */
  readonly send?: number;
  /** Also play the synth recipe underneath (e.g. the bright tick of a critical hit). */
  readonly layerSynth?: boolean;
}

export interface RainLoop {
  readonly url: string;
  readonly gain?: number;
  /** Level of the synthesized rain kept underneath the recording, 0..1 (default 0.3). */
  readonly synthLevel?: number;
}

/** The recorded engine loop of the car she drives (ADR-0097). */
export interface EngineLoopSpec {
  readonly url: string;
  /** Linear gain at full throttle (default 1). */
  readonly gain?: number;
}

/**
 * The car's recorded loops besides its engine (22.11): the tyres' roll and the wind, their squeal,
 * the body's scrape along a wall and its sparks (`CarLoops`).
 */
export interface CarLoopsSpec {
  readonly roll: EngineLoopSpec;
  readonly wind: EngineLoopSpec;
  readonly skid: EngineLoopSpec;
  readonly scrape: EngineLoopSpec;
  readonly sparks: EngineLoopSpec;
}

/** Sound manifest handed over by the application (ADR-0013, addendum). */
export interface AudioSampleManifest {
  readonly cues?: Partial<Readonly<Record<AudioCue, SampleSet>>>;
  readonly footsteps?: SampleSet;
  readonly rain?: RainLoop;
  /** The engine of the car she drives (ADR-0097): one loop pitched with the revs. */
  readonly engine?: EngineLoopSpec;
  /** The car's other loops (22.11): roll, wind, squeal, scrape, sparks. */
  readonly carLoops?: CarLoopsSpec;
  /** The repulsors' hum of the cars on them (ADR-0116): one loop, pitched with the thrust (`HoverHum`). */
  readonly hoverHum?: EngineLoopSpec;
}

/** Every URL a manifest references, without duplicates. */
export const manifestUrls = (m: AudioSampleManifest): string[] => {
  const out = new Set<string>();
  for (const set of Object.values(m.cues ?? {})) for (const u of set?.urls ?? []) out.add(u);
  for (const u of m.footsteps?.urls ?? []) out.add(u);
  if (m.rain) out.add(m.rain.url);
  if (m.engine) out.add(m.engine.url);
  for (const l of Object.values(m.carLoops ?? {})) out.add(l.url);
  if (m.hoverHum) out.add(m.hoverHum.url);
  return [...out];
};

/** Index of the variant to play; avoids repeating `last` when there is more than one. */
export const pickVariant = (count: number, rnd: () => number, last = -1): number => {
  if (count <= 1) return 0;
  if (last < 0 || last >= count) return Math.min(count - 1, Math.floor(rnd() * count));
  // Draw among the others and skip over the last one.
  const i = Math.min(count - 2, Math.floor(rnd() * (count - 1)));
  return i >= last ? i + 1 : i;
};

/** Playback rate 1 ± spread, clamped to a sane range. */
export const pitchRate = (spread: number, rnd: () => number): number => {
  const s = Math.min(0.5, Math.max(0, spread));
  return 1 + (rnd() * 2 - 1) * s;
};

export type FetchBytes = (url: string) => Promise<ArrayBuffer>;

/** `lost`: the context to decode it with once it is asked for again; null when asking again is no use. */
type Entry = { state: "pending" } | { state: "ready"; buffer: AudioBuffer } | { state: "failed"; lost: BaseAudioContext | null };

/** decodeAudioData with both the promise form and the old callback-only form (Safari < 14.1). */
const decode = (ctx: BaseAudioContext, bytes: ArrayBuffer): Promise<AudioBuffer> =>
  new Promise<AudioBuffer>((resolve, reject) => {
    const p: Promise<AudioBuffer> | undefined = ctx.decodeAudioData(bytes, resolve, reject);
    if (p && typeof p.then === "function") p.then(resolve, reject);
  });

/**
 * Lazily fetched and decoded recordings, cached by URL. A URL is fetched at most once, even when
 * requested many times; a missing file or a codec the browser cannot decode marks it failed for
 * good, and callers fall back to synthesis. One lost to the connection is fetched again when it is
 * wanted next, once its clock lets it (G-2130); the synthesis plays till then. Never throws.
 */
export class SampleBank {
  private readonly entries = new Map<string, Entry>();
  private readonly inflight = new Set<Promise<void>>();
  private readonly jobs = new Map<string, Promise<void>>();

  constructor(
    private readonly fetchBytes: FetchBytes = fetchFile,
    /** Moved on by the owner of the bank (`SynthAudio.tick`). */
    private readonly retries: FileRetries = new FileRetries(),
  ) {}

  /** Starts loading every URL not yet requested, or lost and due again. */
  load(ctx: BaseAudioContext, urls: readonly string[]): void {
    for (const url of urls) {
      const known = this.entries.get(url);
      if (known && (known.state !== "failed" || !known.lost || this.retries.waits(url))) continue;
      this.entries.set(url, { state: "pending" });
      const job = (async () => {
        let bytes: ArrayBuffer;
        try {
          bytes = await this.fetchBytes(url);
        } catch (err: unknown) {
          const gone = err instanceof FileGone;
          if (!gone) this.retries.failed(url);
          this.entries.set(url, { state: "failed", lost: gone ? null : ctx });
          return;
        }
        this.retries.loaded(url);
        try {
          this.entries.set(url, { state: "ready", buffer: await decode(ctx, bytes) });
        } catch {
          this.entries.set(url, { state: "failed", lost: null });
        }
      })();
      this.jobs.set(url, job);
      this.inflight.add(job);
      void job.finally(() => this.inflight.delete(job));
    }
  }

  /** Loads one URL (once, but for a lost one) and resolves with its buffer, or null when it is missing or undecodable. */
  async request(ctx: BaseAudioContext, url: string): Promise<AudioBuffer | null> {
    this.load(ctx, [url]);
    await this.jobs.get(url);
    return this.get(url);
  }

  /** Decoded buffer, or null while pending, after a failure or when never requested. Wanting a lost one asks for it again. */
  get(url: string): AudioBuffer | null {
    const e = this.entries.get(url);
    if (e?.state === "failed" && e.lost) this.load(e.lost, [url]);
    return e?.state === "ready" ? e.buffer : null;
  }

  status(url: string): Entry["state"] | undefined {
    return this.entries.get(url)?.state;
  }

  /** Resolves when nothing is loading (tests, debug). */
  async settled(): Promise<void> {
    while (this.inflight.size > 0) await Promise.all([...this.inflight]);
  }
}

/**
 * Chooses a ready recording for a sample set: the picked variant, or any other ready one while
 * the rest are still loading. Null means "use the synth".
 */
export class VariantPicker {
  private readonly last = new Map<SampleSet, number>();

  constructor(
    private readonly bank: SampleBank,
    private readonly rnd: () => number,
  ) {}

  pick(set: SampleSet | undefined): { readonly buffer: AudioBuffer; readonly rate: number; readonly index: number } | null {
    if (!set || set.urls.length === 0) return null;
    const ready: number[] = [];
    for (let i = 0; i < set.urls.length; i++) if (this.bank.get(set.urls[i]!)) ready.push(i);
    if (ready.length === 0) return null;
    const lastIndex = this.last.get(set) ?? -1;
    const k = pickVariant(ready.length, this.rnd, ready.indexOf(lastIndex));
    const index = ready[k]!;
    this.last.set(set, index);
    return { buffer: this.bank.get(set.urls[index]!)!, rate: pitchRate(set.pitch ?? 0.04, this.rnd), index };
  }
}
