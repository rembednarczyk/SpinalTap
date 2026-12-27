const n = 9000, mk = (k) => { const a = []; for (let i = 0; i < n * k; i++) a.push(Math.sin(i)); return a; };
const mp = mk(3), mn = mk(3), mc = mk(4), mi = []; for (let i = 0; i < n * 1.6; i++) mi.push(i % n);
const N = 200, P = new Float32Array(n * 3 * N), Q = new Float32Array(n * 3 * N), C = new Float32Array(n * 4 * N), I = new Uint32Array(mi.length * N), U = new Float32Array(n*2*N);
const t = (l, f) => { for (let r = 0; r < 3; r++) { const a = performance.now(); for (let j = 0; j < N; j++) f(j); console.log(l, ((performance.now() - a) / N * 1000).toFixed(0), 'us'); } };
t('pos', (j) => { for (let i = 0, o = j * n * 3; i < n * 3; i += 3, o += 3) { const x = mp[i], z = mp[i + 2]; P[o] = 5 + (x * .3 + z * .4) * 2; P[o + 1] = 1 + mp[i + 1] * 2; P[o + 2] = 3 + (-x * .4 + z * .3) * 2; } });
t('nor', (j) => { for (let i = 0, o = j * n * 3; i < n * 3; i += 3, o += 3) { const x = mn[i] / 1, z = mn[i + 2] / 1; Q[o] = (x * .3 + z * .4) * 1; Q[o + 1] = mn[i + 1]; Q[o + 2] = (-x * .4 + z * .3); } });
t('col plain', (j) => C.set(mc, j * n * 4));
const tc = new Float32Array(mc); t('col typed', (j) => C.set(tc, j * n * 4));
t('idx', (j) => { const f = j * mi.length, b = j * n; for (let i = 0; i < mi.length; i++) I[f + i] = b + mi[i]; });
