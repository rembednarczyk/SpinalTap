/** New shader texts put into a game that is already running, and the game put to sleep between pictures. */
import type { Page } from "@playwright/test";

/** What is used of a Babylon `Effect`. `game.ts` hands out the camera, and the engine is reached from it. */
interface Effect {
  name: unknown;
  _rawVertexSourceCode: string;
  _rawFragmentSourceCode: string;
  _isReady: boolean;
  _pipelineContext: unknown;
  onError: ((e: unknown, why: string) => void) | null;
  onCompiled: ((e: unknown) => void) | null;
  _processShaderCodeAsync(): Promise<void>;
}
/** The engine tells effects apart by the tokens where there are any, and by the texts where there are none. */
type Named = { vertexSource?: string; fragmentSource?: string; vertexToken?: string; fragmentToken?: string };
interface Engine {
  _compiledEffects: Record<string, Effect>;
  _currentEffect: unknown;
  _deletePipelineContext(context: unknown): void;
  scenes: { resetCachedMaterial(): void; markAllMaterialsAsDirty(flag: number): void }[];
  createEffect(name: unknown, ...rest: unknown[]): unknown;
}
type Win = { __kamera: { getScene(): { getEngine(): Engine } }; __teksty?: Map<string, string>; __spi?: boolean; __czeka?: FrameRequestCallback[]; __klatka?: typeof requestAnimationFrame };

/** The driver without a graphics card needs 2–3 s for the city's shader; past this it hangs. */
const COMPILE_MS = 120_000;

export interface Swap {
  /** Programs compiled anew. */
  readonly programs: number;
  /** Texts no program on this page is made of. */
  readonly unused: readonly string[];
  readonly errors: readonly string[];
}

/** The compiler's own lines, each once: every variant of a shader repeats them with the line's number moved and the engine's stack after them. */
export const compilerLines = (errors: readonly string[]): string[] => {
  const seen = new Set<string>();
  for (const line of errors.flatMap((e) => e.split("\n")).map((l) => l.trim())) {
    if (!line || /^at .*:\d+:\d+\)?$/.test(line)) continue;
    seen.add(line.replace(/\b\d+:\d+: /, ""));
  }
  return [...seen].slice(0, 12);
};

/**
 * Puts `to` in place of `from` in every program made of it, and in those the game makes later (a
 * material first seen behind a corner still brings the old text). A text that does not compile leaves
 * the page on the texts it had.
 */
export const swapTexts = async (page: Page, pairs: readonly { readonly name: string; readonly from: string; readonly to: string }[]): Promise<Swap> => {
  const r = await page.evaluate(
    async ({ pairs, limit }) => {
      const w = window as unknown as Win;
      const engine = w.__kamera.getScene().getEngine();
      if (!w.__teksty) {
        const later = (w.__teksty = new Map());
        const make = engine.createEffect.bind(engine);
        engine.createEffect = (name, ...rest) => {
          const n = name as Named | null;
          if (!n || typeof n !== "object" || (!n.vertexSource && !n.fragmentSource)) return make(name, ...rest);
          const [v, f] = [n.vertexSource, n.fragmentSource];
          // The first text stays its name, so a material asking for it gets the program already swapped and not a second one.
          return make({ ...n, ...(v && { vertexToken: n.vertexToken ?? v, vertexSource: later.get(v) ?? v }), ...(f && { fragmentToken: n.fragmentToken ?? f, fragmentSource: later.get(f) ?? f }) }, ...rest);
        };
      }
      const later = w.__teksty;
      const compile = async (texts: ReadonlyMap<string, string>): Promise<{ programs: number; used: Set<string>; errors: Set<string> }> => {
        const used = new Set<string>();
        const errors = new Set<string>();
        const waits: Promise<void>[] = [];
        for (const e of Object.values(engine._compiledEffects)) {
          const [v, f] = [e._rawVertexSourceCode, e._rawFragmentSourceCode];
          if (!texts.has(v) && !texts.has(f)) continue;
          for (const s of [v, f]) if (texts.has(s)) used.add(s);
          waits.push(
            new Promise((done) => {
              const [onError, onCompiled] = [e.onError, e.onCompiled];
              const end = (): void => {
                [e.onError, e.onCompiled] = [onError, onCompiled];
                done();
              };
              e.name = { vertexSource: texts.get(v) ?? v, fragmentSource: texts.get(f) ?? f };
              e._isReady = false;
              // The program it had, which nothing else frees: 17 programs grew to 24 in seven swaps, some 40 MB each (measured 26.12).
              if (e._pipelineContext) engine._deletePipelineContext(e._pipelineContext);
              e._pipelineContext = null;
              e.onError = (_e, why) => {
                errors.add(String(why));
                end();
              };
              e.onCompiled = end;
              void e._processShaderCodeAsync();
            }),
          );
        }
        const out = await Promise.race([Promise.all(waits).then(() => false), new Promise<boolean>((r) => setTimeout(() => r(true), limit))]);
        if (out) errors.add(`kompilacja nie skończyła się w ${limit / 1000} s`);
        engine._currentEffect = null;
        for (const s of engine.scenes) {
          s.resetCachedMaterial();
          s.markAllMaterialsAsDirty(127);
        }
        return { programs: waits.length, used, errors };
      };
      const r = await compile(new Map(pairs.map((p) => [p.from, p.to])));
      if (r.errors.size > 0) {
        const back = await compile(new Map(pairs.map((p) => [p.to, p.from])));
        for (const e of back.errors) r.errors.add(`powrót: ${e}`);
      } else
        for (const p of pairs) {
          for (const [first, now] of later) if (now === p.from) later.set(first, p.to);
          later.set(p.from, p.to);
        }
      return { programs: r.programs, unused: pairs.filter((p) => !r.used.has(p.from)).map((p) => p.name), errors: [...r.errors] };
    },
    { pairs, limit: COMPILE_MS },
  );
  return { ...r, errors: compilerLines(r.errors) };
};

/** Asleep, the game asks for no frames: 1 % of a core instead of all of it (measured 26.12). */
export const setAsleep = (page: Page, on: boolean): Promise<void> =>
  page.evaluate((asleep) => {
    const w = window as unknown as Win;
    if (!w.__klatka) {
      const next = (w.__klatka = window.requestAnimationFrame.bind(window));
      w.__czeka = [];
      window.requestAnimationFrame = (f) => (w.__spi ? (w.__czeka!.push(f), 0) : next(f));
    }
    w.__spi = asleep;
    if (!asleep) for (const f of w.__czeka!.splice(0)) w.__klatka(f);
  }, on);
