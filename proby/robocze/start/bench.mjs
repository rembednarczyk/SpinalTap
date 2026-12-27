const mk = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(i * 0.1 + 0.05, 0, i & 1 ? 1 : 0.5); return a; };
const a = mk(9000); let s = 0;
for (const [n, f] of [['from', (x) => Float32Array.from(x)], ['new', (x) => new Float32Array(x)]]) for (let r = 0; r < 3; r++) { const t = performance.now(); for (let i = 0; i < 400; i++) s += f(a)[5]; console.log(n, ((performance.now() - t) / 400).toFixed(3), 'ms / 27k'); }
