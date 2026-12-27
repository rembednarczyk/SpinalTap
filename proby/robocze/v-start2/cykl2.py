s=open('/tmp/claude-0/s/999399459739/scratchpad/v-start/cykl.ts').read()
import re
s=re.sub(r'const R = .*','const R = { x: 430, y: 2, z: -60 }, D = { x: 60, y: 2, z: -60 };',s)
i=s.index('it("cykl"')
s=s[:i]+'''
const map = (p) => new Map(near(p).map((m) => { const h = createHash("sha256"); for (const k of ["position", "normal", "color"]) h.update(Buffer.from(Float32Array.from(m.getVerticesData(k)).buffer)); return [m.name, [h.digest("hex").slice(0, 12), createHash("sha256").update(Buffer.from(Uint32Array.from(m.getIndices()).buffer)).digest("hex").slice(0, 12)]]; }));
it("cykl2", () => {
  const out = [];
  for (const quality of ["high", "medium"]) for (const name of ["tam i z powrotem", "forgetNear"]) {
    const run = (whole) => {
      let t = 0; const scene = new Scene(new NullEngine()); const p = new StreetProps({ scene, materials: new ToonMaterials(scene), quality, now: () => (t += 1) });
      LUBLIN_CHUNKS.forEach((c, i) => p.spawn(i + 1, LUBLIN_STREET_PROPS[c.id] ?? [], { x: 0, y: 0, z: 0 })); p.flush(); p.setProps(cp);
      const go = (eye, pace, n) => { for (let i = 0; i < n; i++) p.update(eye, whole ? "whole" : pace); };
      go(R, "start", 5);
      if (name === "forgetNear") { p.forgetNear(); go(D, "hold", 5); } else go(D, "play", 5);
      let n = 0; do { p.update(R, whole ? "whole" : "start"); } while (p.waiting > 0 && ++n < 5000); go(R, "start", 3);
      const r = map(p); scene.dispose(); return r;
    };
    const a = run(false), b = run(true);
    const only = [...b.keys()].filter((k) => !a.has(k)).concat([...a.keys()].filter((k) => !b.has(k)));
    out.push(`${quality} ${name}: blokow ${a.size}/${b.size}, tylko w jednym ${JSON.stringify(only)}, inne bajty ${[...a].filter(([k, v]) => b.has(k) && v[0] !== b.get(k)[0]).length}, inne indeksy ${[...a].filter(([k, v]) => b.has(k) && v[1] !== b.get(k)[1]).length}`);
  }
  writeFileSync(process.env.OUT, out.join("\\n"));
}, 600000);
'''
open('/tmp/claude-0/s/999399459739/scratchpad/v-start2/po/packages/engine/test/v-start2-cykl.test.ts','w').write(s)
