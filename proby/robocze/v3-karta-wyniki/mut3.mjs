import { readFileSync, writeFileSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
const R = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v3-karta/';
const V = 'packages/app/src/city-cost-verdict.ts', E = 'packages/app/src/city-cost-meter.ts', F = 'packages/engine/src/perf/frame-cost.ts', C = 'packages/engine/src/renderer/trial/city-cost.ts', M = 'packages/app/src/city-cost.ts', W = 'packages/engine/src/renderer/trial/city-work.ts', G = 'packages/app/src/frame-gate.ts', B = 'packages/app/src/boot-params.ts', R1 = 'packages/app/src/city-cost-report.ts';
const m = [
 [V, 'gain > e.noise ? "cityCost.pacer.blocks"', 'gain > 0 ? "cityCost.pacer.blocks"', 'wiersz ogranicznika: kazdy zysk ponad 0'],
 [V, 'gain > e.noise ? "cityCost.pacer.blocks"', 'gain > 0.05 ? "cityCost.pacer.blocks"', 'wiersz ogranicznika: ponad 0,05'],
];
const [od, d] = process.argv.slice(2).map(Number);
const T = ['city-cost-card','city-cost-start','frame-gate','city-cost','city-cost-work','city-cost-limit','measure-panel','boot-params'].map((n) => `packages/app/test/${n}.test.ts`).concat(['city-cost','city-work','frame-cost','gpu-pacer'].map((n) => `packages/engine/test/${n}.test.ts`));
for (const [p, a, z, n] of [[V, 'PACER_SHARE = 0.5', 'PACER_SHARE = 0.5', 'KONTROLA bez zmiany'], ...m].slice(od, d)) { const s = readFileSync(R + p, 'utf8'); if (!s.includes(a)) { console.log('BRAK WZORCA', n); continue; } writeFileSync(R + p, s.replace(a, z)); const r = spawnSync('npx', ['vitest', 'run', ...T], { cwd: R, encoding: 'utf8' }); writeFileSync(R + p, s); console.log(r.status ? 'pada      ' : 'PRZECHODZI', n, '|', (r.stdout + r.stderr).match(/Tests +.*/)?.[0] ?? 'brak'); }
