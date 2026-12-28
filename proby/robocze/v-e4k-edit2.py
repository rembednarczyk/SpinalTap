p='/tmp/claude-0/s/999399459739/scratchpad/v-e4k/packages/engine/test/v-e4k.test.ts'
s=open(p).read()
s+='''
it("own", async () => {
  if (V_PART !== "own") return;
  const drawn = (m) => { m.computeWorldMatrix(true); m.skeleton.prepare(true); const a = m.getPositionData(true, true), w = m.getWorldMatrix().m; return Array.from({ length: a.length / 3 }, (_, v) => [0, 1, 2].map((k) => a[v*3]*w[k] + a[v*3+1]*w[4+k] + a[v*3+2]*w[8+k] + w[12+k])); };
  const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  // turns of a triangle about a point: the solid angle, summed over the closed-off trousers' leg it is the winding number
  const angle = (p, a, b, c) => { const [x, y, z] = [sub(a, p), sub(b, p), sub(c, p)], [l, m, n] = [x, y, z].map((v) => Math.hypot(...v)); return 2 * Math.atan2(dot(x, cross(y, z)), l*m*n + dot(x, y)*n + dot(y, z)*l + dot(z, x)*m); };
  const near = (p, a, b, c) => { let best = 9; const N = 6; for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) { const u = i / N, v = j / N, q = a.map((x, k) => x + (b[k] - x) * u + (c[k] - x) * v); best = Math.min(best, Math.hypot(...sub(p, q))); } return best; };
  for (const [fps, k] of [[60, 20], [60, 23], [30, 20]]) {
    const s = await make(1, false); s.play({ speed: 5.5 }, 2 + k / 30, fps);
    const body = s.ms.find((m) => m.name.endsWith("Body_primitive0")), legs = s.ms.find((m) => m.name.includes("spodnie"));
    const J = body.getVerticesData("matricesIndices"), W = body.getVerticesData("matricesWeights"), B = body.skeleton.bones;
    const hand = [...new Set(body.getIndices())].filter((v) => { let b = 0; for (let q = 1; q < 4; q++) if (W[v*4+q] > W[v*4+b]) b = q; return /_R_(Hand|Thumb|Index|Middle|Ring|Little)/.test(B[J[v*4+b]].name); });
    const look = (label) => { const h = drawn(body), t = drawn(legs), ix = legs.getIndices(); let inside = 0, deep = 0;
      for (const v of hand) { let sum = 0; for (let i = 0; i < ix.length; i += 3) sum += angle(h[v], t[ix[i]], t[ix[i+1]], t[ix[i+2]]); if (Math.abs(sum) / (4 * Math.PI) < 0.5) continue; inside++; let d = 9; for (let i = 0; i < ix.length; i += 3) d = Math.min(d, near(h[v], t[ix[i]], t[ix[i+1]], t[ix[i+2]])); deep = Math.max(deep, d); }
      say(`wlasna miara ${fps} kl/s faza ${k} ${label}: punktow prawej dloni w spodniach ${inside}/${hand.length}, najglebiej ${(deep * 1000).toFixed(1)} mm`); };
    look("ostatnia klatka biegu"); for (let i = 0; i < 3; i++) { s.play(DEAD, 1 / fps, fps); look(`upadek klatka ${i}`); } s.end();
  }
}, 900000);
it("stop", async () => {
  if (V_PART !== "own") return;
  for (const sp of [1.4, 5.5]) { const all = []; for (let k = 0; k < 24; k++) { const s = await make(1, false); s.play({ speed: sp }, 2 + k / 30, 60); const r = []; s.play({}, 0.3, 60, (i) => r.push([...s.read(), i])); all.push([...worst(r), k, r.filter((x) => x[0] > .01).length]); s.end(); } all.sort((a, b) => b[0] - a[0]); say(`zatrzymanie z ${sp} m/s przy 60 kl/s: ${JSON.stringify(all.slice(0, 3))}`); }
  const all = []; for (let k = 0; k < 24; k++) { const s = await make(1, false); s.play({ speed: 1.4 }, 2 + k / 24, 60); const r = []; s.play(DEAD, 0.3, 60, (i) => r.push([...s.read(), i])); all.push([...worst(r), k]); s.end(); } all.sort((a, b) => b[0] - a[0]); say(`upadek z chodu 60 kl/s: ${JSON.stringify(all.slice(0, 3))}`);
}, 900000);
'''
open(p,'w').write(s)
