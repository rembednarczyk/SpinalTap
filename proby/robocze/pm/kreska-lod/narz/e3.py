p='packages/engine/src/npr/painted-ink.ts'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
r("""        // Across a step in depth the crease is the nearer surface's silhouette, drawn above.
        if (abs(dn - d) > 0.08 * d + 0.05) continue;
""","""        // Across a step in depth the crease is the nearer surface's silhouette, drawn above.
        if (abs(dn - d) > most) continue;
""")
r("""        if (cover <= 0.0) dn = depthAt(vUV + to);
        float gap = abs(dn - d);
        if (gap > 0.08 * d + 0.05) continue;
""","""        if (cover <= 0.0) dn = depthAt(vUV + to);
        float gap = abs(dn - d);
        if (gap > most) continue;
""")
r("""  float whole = edge * mix(2.0, 1.3, flat1);
""","""  float whole = edge * mix(2.0, 1.3, flat1);
  float most = 0.08 * d + 0.05;
""")
open(p,'w').write(s)
import re
src='/tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/narz/'; dst='/tmp/claude-0/s/999399459739/scratchpad/pm/kreska-lod/narz/'
z=open(src+'zrodlo.mjs').read().replace('worktrees/lzejsza/node_modules','worktrees/kreska-lod/node_modules'); open(dst+'zrodlo.mjs','w').write(z)
o=open(src+'odtworz.mjs').read()
def q(a,b):
    global o
    assert o.count(a)==1,(o.count(a),a); o=o.replace(a,b)
# osobna maska dla A i B
q("const mk = M.B ?? M.A; if (mk && O.etap === 'kreska') console.log(n, 'maska', JSON.stringify(await page.evaluate(([m, c]) => maska(m, c), [[conv(mk[0], head0(rec.src)), conv(mk[1], head0(rec.src)), mk[2], ...(O.licz ? [licz(conv(mk[0], head0(rec.src))), licz(conv(mk[1], head0(rec.src)))] : [])], O.czas ?? 1])));",
"const mm = {}; if (O.etap === 'kreska') for (const k of B ? ['A', 'B'] : ['A']) { const mk = M[k]; mm[k] = [conv(mk[0], head0(rec.src)), conv(mk[1], head0(rec.src)), mk[2], ...(O.licz ? [licz(conv(mk[0], head0(rec.src))), licz(conv(mk[1], head0(rec.src)))] : [])]; if (O.licz || O.czas) { const x = await page.evaluate(([m, c]) => { delete TEX.reachSampler; return maska(m, c); }, [mm[k], O.czas ?? 1]); console.log(n, 'maska', k, 'ms', x.ms, 'odczyty', x.odczyty, 'plaskie', x.plaskie); } }")
q("const r = await page.evaluate(([W, czas]) => { const o = {}; PIX = {}; for (const [k, s] of Object.entries(W)) { const x = puść(s, k === 'zapis' ? 1 : czas);",
"const r = await page.evaluate(([W, czas, mm]) => { const o = {}; PIX = {}; globalThis.MM = mm; for (const [k, s] of Object.entries(W)) { if (mm[k]) maska(mm[k]); const x = puść(s, k === 'zapis' ? 1 : czas);")
q("[W, O.czas ?? 1]);\n  console.log(n, JSON.stringify(r));","[W, O.czas ?? 1, mm]);\n  console.log(n, JSON.stringify(r));")
q("for (const [n, s] of Object.entries(W)) { const p = puść(s).o, t = NAZ","for (const [n, s] of Object.entries(W)) { if (MM[n]) maska(MM[n]); const p = puść(s).o, t = NAZ")
q("const k = puść(R).o, NAZ","if (MM.A) maska(MM.A); const k = puść(R).o, NAZ")
o=o.replace("{ zapis: rec.src }","{ ...(O.zapis ? { zapis: rec.src } : {}) }")
open(dst+'odtworz.mjs','w').write(o)
