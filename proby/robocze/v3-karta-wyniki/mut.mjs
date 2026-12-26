import { readFileSync, writeFileSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
const R = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v3-karta/';
const V = 'packages/app/src/city-cost-verdict.ts', E = 'packages/app/src/city-cost-meter.ts', F = 'packages/engine/src/perf/frame-cost.ts', C = 'packages/engine/src/renderer/trial/city-cost.ts', M = 'packages/app/src/city-cost.ts', W = 'packages/engine/src/renderer/trial/city-work.ts', G = 'packages/app/src/frame-gate.ts', B = 'packages/app/src/boot-params.ts', R1 = 'packages/app/src/city-cost-report.ts';
const m = [
 [V, 'const wait = read.work?.ask ?? 0;', 'const wait = 0;', 'odczyt bez czekania'],
 [V, 'workOf(read.work, DRAW_PARTS)', 'workOf(read.work, DRAW_PARTS) * 0.5', 'gora karty: rysowanie x0,5'],
 [V, 'workOf(read.work, DRAW_PARTS)', 'workOf(read.work, DRAW_PARTS) * 3', 'gora karty: rysowanie x3'],
 [V, '-Math.min(three, first))', '-Math.max(three, first))', 'gorsze z okien'],
 [V, '-Math.min(three, first))', '-three)', 'bez pytania na poczatku'],
 [V, '-Math.min(three, first))', '-first)', 'bez trzech klatek'],
 [V, 'Math.ceil(floor / period - NEAR) - 1)', 'Math.ceil(floor / period - NEAR))', 'nastepny prog o odswiezenie dalej'],
 [V, 'Math.ceil(floor / period - NEAR) - 1)', 'Math.ceil(floor / period) - 1)', 'nastepny prog bez zapasu'],
 [V, 'if (excess > e.noise)', 'if (excess > e.noise * 0.5)', 'nadmiar x0,5'],
 [V, 'if (excess > e.noise)', 'if (excess > e.noise * 3)', 'nadmiar x3'],
 [V, 'const fewer = -e.half > e.noise;', 'const fewer = -e.half > e.noise * 0.5;', 'mniej pikseli x0,5'],
 [V, 'const fewer = -e.half > e.noise;', 'const fewer = -e.half > e.noise * 3;', 'mniej pikseli x3'],
 [V, 'if (e.floor <= everyRefresh) return "unknown";', '', 'ekran bez warunku podlogi'],
 [V, 'late: -late,', 'late,', 'znak spoznien'],
 [V, 'halfP95: fewer.p95,', 'halfP95: read.p95,', 'p95 z innego okna'],
 [V, 'e.three <= e.first ?', 'e.three >= e.first ?', 'nazwa gorszego okna'],
 [V, 'e.card[1] > next', 'e.card[0] > next', 'zdanie o karcie od dolnej granicy'],
 [V, 'gain > e.noise ? "cityCost.pacer.blocks"', 'gain > e.noise * 0.5 ? "cityCost.pacer.blocks"', 'wiersz ogranicznika x0,5'],
 [V, 'gain > e.noise ? "cityCost.pacer.blocks"', 'gain > e.noise * 3 ? "cityCost.pacer.blocks"', 'wiersz ogranicznika x3'],
 [V, '(e.held / e.period) * 100', 'e.held * 100', 'wstrzymania na 100 klatek'],
 [E, 'export const NEAR = 0.1;', 'export const NEAR = 0.05;', 'NEAR x0,5'],
 [E, 'export const NEAR = 0.1;', 'export const NEAR = 0.3;', 'NEAR x3'],
 [F, 'this.longest = Math.max(this.longest, own);', 'this.longest = own;', 'ostatni obrot zamiast najdluzszego'],
 [F, 'gap: beat - last.beat', 'gap: at - last.at', 'odstep z zegara'],
 [C, 'return this.pixels(2);', 'return this.pixels(4);', 'podwojne x2'],
 [C, 'return this.pixels(1 / 2);', 'return this.pixels(1 / 4);', 'polowa x0,5'],
 [C, 'scale(level / Math.sqrt(share));', 'scale(level / share);', 'pierwiastek zgubiony'],
 [C, 'return () => scale(level);', 'return () => {};', 'piksele nie wracaja'],
 [C, 'return () => onAfterRenderObservable.remove(reading);', 'return () => void reading;', 'odczyt zostaje'],
 [C, 'readPixels(0, 0, 1, 1)', 'readPixels(0, 0, 0, 0)', 'odczyt pusty'],
 [C, 'return () => (pacer.maxInFlight = own);', 'return () => void own;', '3 klatki zostaja'],
 [M, 'beat: beatNow, period: () => meter.rest', 'beat: beatNow, period: () => null', 'brama bez okresu ekranu'],
 [M, 'tag.now = null;\n      apply([variant]);', 'tag.now = null;\n      apply([]);', 'okna bez zmian'],
 [W, 'if (can === false) refused?.();', 'if (can === true) refused?.();', 'wstrzymania odwrotnie'],
 [B, 'if (first === "karta") return { run: "card", off, step: 0 };', '', 'adres bez karty'],
];
const [od, d] = process.argv.slice(2).map(Number);
const T = ['city-cost-card','city-cost-start','frame-gate','city-cost','city-cost-work','city-cost-limit','measure-panel','boot-params'].map((n) => `packages/app/test/${n}.test.ts`).concat(['city-cost','city-work','frame-cost','gpu-pacer'].map((n) => `packages/engine/test/${n}.test.ts`));
for (const [p, a, z, n] of [[V, 'PACER_SHARE = 0.5', 'PACER_SHARE = 0.5', 'KONTROLA bez zmiany'], ...m].slice(od, d)) { const s = readFileSync(R + p, 'utf8'); if (!s.includes(a)) { console.log('BRAK WZORCA', n); continue; } writeFileSync(R + p, s.replace(a, z)); const r = spawnSync('npx', ['vitest', 'run', ...T], { cwd: R, encoding: 'utf8' }); writeFileSync(R + p, s); console.log(r.status ? 'pada      ' : 'PRZECHODZI', n, '|', (r.stdout + r.stderr).match(/Tests +.*/)?.[0] ?? 'brak'); }
