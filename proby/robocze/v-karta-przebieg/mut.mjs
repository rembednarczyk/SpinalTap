import { readFileSync, writeFileSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
const R = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-karta/';
const V = 'packages/app/src/city-cost-verdict.ts', C = 'packages/engine/src/renderer/trial/city-cost.ts', G = 'packages/app/src/frame-gate.ts', F = 'packages/engine/src/perf/frame-cost.ts', M = 'packages/app/src/city-cost.ts', E = 'packages/app/src/city-cost-meter.ts', U = 'packages/app/src/city-cost-run.ts';
const m = [
 [V, 'read.work.ask + workOf(read.work, DRAW_PARTS)', 'read.work.ask', 'karta bez rysowania'],
 [V, '-Math.min(three, first)', '-Math.max(three, first)', 'gorsze z okien'],
 [V, '-Math.min(three, first)', '-three', 'bez pytania na poczatku'],
 [V, 'e.half > e.noise ||', 'e.half > e.noise * 0.5 ||', 'prog polowy x0,5'],
 [V, 'e.half > e.noise ||', 'e.half > e.noise * 3 ||', 'prog polowy x3'],
 [V, 'e.card > e.floor)', 'e.card > e.floor * 0.5)', 'karta-podloga x0,5'],
 [V, 'e.card > e.floor)', 'e.card > e.floor * 3)', 'karta-podloga x3'],
 [V, 'e.card > e.floor)', 'e.card > e.mean)', 'karta wobec klatki, nie podlogi'],
 [V, 'e.floor > everyRefresh ? "screen"', 'e.floor > 0 ? "screen"', 'ekran bez warunku'],
 [V, '- NEAR) - 1) * e.period', '- NEAR)) * e.period', 'nastepny prog o odswiezenie dalej'],
 [V, '(b - (bases[i]! + bases[i + 2]!) / 2)', '(b - bases[i]!)', 'szum wobec poprzedniej bazy'],
 [C, 'return this.pixels(2);', 'return this.pixels(4);', 'double x2'],
 [C, 'return this.pixels(2);', 'return this.pixels(1);', 'double x0,5'],
 [C, 'return this.pixels(1 / 2);', 'return this.pixels(1 / 4);', 'polowa -> cwierc'],
 [C, 'return this.inFlight(3);', 'return this.inFlight(4);', '4 w locie'],
 [C, 'return this.inFlight(3);', 'return this.inFlight(2);', '2 w locie'],
 [C, 'pacer.maxInFlight = own', 'own', 'ogranicznik nie wraca'],
 [C, 'return () => onAfterRenderObservable.remove(reading);', 'return () => void reading;', 'odczyt zostaje'],
 [C, 'readPixels(0, 0, 1, 1)', 'readPixels(0, 0, 0, 0)', 'odczyt pusty'],
 [G, 'if (this.mode === "first") return pacer.canDraw;', 'if (this.mode === "first") return true;', 'pytanie na poczatku nic nie robi'],
 [G, '|| !pacer.canDraw) return false;', ') return false;', 'rowne bez karty'],
 [F, 'const idle = this.before;', 'const idle = cpu;', 'idle = wszystko'],
 [F, 'this.refused++', 'this.refused += 2', 'wstrzymania x2'],
 [F, 'gap: beat - last.beat', 'gap: at - last.at', 'odstep z zegara'],
 [M, 'gate?.set(off.includes("first") ? "first" : off.includes("even") ? "even" : null);', '', 'brama nigdy nie wlaczona'],
 [M, 'gl.split.watch(parts, "waitForCard", () => "ask");', '', 'odczyt nie liczony jako pytanie'],
 [M, 'refused: () => gl.refuse()', 'refused: () => {}', 'wstrzymania nie liczone'],
 [M, 'params.run === "card" ? CARD_TIMES : undefined', 'undefined', 'czasy karty nieuzyte'],
 [U, 'settle: 8_000, measure: 11_000', 'settle: 4_000, measure: 11_000', 'ustalanie karty x0,5'],
 [U, 'settle: 8_000, measure: 11_000', 'settle: 8_000, measure: 5_500', 'pomiar karty x0,5'],
];
const [od, d] = process.argv.slice(2).map(Number);
const T = ['packages/app/test/city-cost-card.test.ts','packages/app/test/frame-gate.test.ts','packages/app/test/city-cost.test.ts','packages/app/test/city-cost-work.test.ts','packages/app/test/city-cost-limit.test.ts','packages/app/test/measure-panel.test.ts','packages/engine/test/city-cost.test.ts','packages/engine/test/city-work.test.ts','packages/engine/test/frame-cost.test.ts','packages/engine/test/gpu-pacer.test.ts'];
for (const [p, a, z, n] of m.slice(od, d)) { const s = readFileSync(R + p, 'utf8'); if (!s.includes(a)) { console.log('BRAK WZORCA', n); continue; } writeFileSync(R + p, s.replace(a, z)); const r = spawnSync('npx', ['vitest', 'run', ...T], { cwd: R, encoding: 'utf8' }); writeFileSync(R + p, s); const f = (r.stdout + r.stderr).match(/Tests +.*/)?.[0] ?? 'brak'; console.log(r.status ? 'pada     ' : 'PRZECHODZI', n, '|', f); }
