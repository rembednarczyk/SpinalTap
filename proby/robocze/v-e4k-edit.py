p='/tmp/claude-0/s/999399459739/scratchpad/v-e4k/packages/engine/test/v-e4k.test.ts'
s=open(p).read()
s+='''
it("sixty", async () => {
  if (V_PART !== "sixty") return;
  for (const [id, br] of [[1, false], [2, true]]) for (const [runFps, fallFps] of [[60, 60], [30, 30], [120, 120]]) {
    const all = [];
    for (let k = 0; k < 24; k++) {
      const s = await make(id, br); s.play({ speed: 5.5 }, 2 + k / 30, runFps); const last = s.read()[0]; const r = []; s.play(DEAD, 0.25, fallFps, (i) => r.push([...s.read(), i]));
      const w = worst(r); all.push([+(w[0] * 1000).toFixed(1), w[1], w[2], k, +(last * 1000).toFixed(1), r.filter((x) => x[0] > 0.01).length]); s.end();
    }
    all.sort((a, b) => b[0] - a[0]); say(`${process.env.V_NAME} bieg ${runFps} upadek ${fallFps} id${id}${br ? "p" : ""}: [mm, gdzie, klatka, faza, mm w ostatniej klatce biegu, klatek >1cm] ${JSON.stringify(all.slice(0, 5))}; faz >1cm ${all.filter((x) => x[0] > 10).length}/24`);
  }
}, 900000);
'''
open(p,'w').write(s)
