import re
W='/tmp/claude-0/s/999399459739/scratchpad/oc-rece4/'
s=open('/tmp/claude-0/s/999399459739/scratchpad/oc-rece2/ocena.ts').read()
a=s.index('const SHEETS'); b=s.index('const page0')
new='''const seq = (who: string, tag: string, warm: S, step: S, at: number[], angle: number) => seqCells(who, tag, warm, step, at, angle);
const jogT = { speed: 3.5 }, L = { speed: 1.4, hurt: 1 };
const SHEETS: Record<string, { columns: number; cells: S[] }> = {
  bieg: { columns: 8, cells: rows([["przód", 0], ["bok P", 90], ["bok L", -90], ["tył", 180]], [{ n: 57, t: jogT }], "bieg") },
  biegfaz: { columns: 8, cells: ["seki", "hana", "tetsu", "kurosawa"].flatMap((w) => seq(w, "bieg", { n: 55, t: jogT }, { t: jogT }, [0, 2, 4, 6, 8, 10, 12, 14], 70)) },
  ranny: { columns: 8, cells: [...rows([["przód", 0], ["bok L", -90], ["tył", 180]], [{ n: 88, t: L }], "ranny idzie"), ...rows([["przód2", 0]], [{ n: 72, t: L }], "ranny idzie")] },
  rannyfaz: { columns: 8, cells: ["seki", "hana", "kurosawa", "tetsu"].flatMap((w) => seq(w, "ranny", { n: 70, t: L }, { t: L }, [0, 4, 8, 12, 16, 20, 24, 28], 0)) },
  sprint: { columns: 8, cells: [...rows([["przód", 0], ["bok", 90]], [{ n: 55, t: { speed: 5.95 } }], "sprint"), ...rows([["przód", 0], ["tył", 180]], walk(15), "chód")] },
  stoi: { columns: 8, cells: [...rows([["przód", 0], ["bok", 90], ["tył", 180]], [{ n: 60 }], "stanie"), ...["seki", "kaito"].flatMap((w) => seq(w, "chód>bieg", { n: 60, t: { speed: 1.4 } }, { t: jogT }, [0, 3, 7, 12], 45))] },
  torba: { columns: 8, cells: [...rows([["przód", 0], ["tył", 180]], [{ n: 60, act: "carry_bag" }], "torba stoi"), ...rows([["przód", 0], ["bok", 90]], [{ n: 57, t: { speed: 1.3 }, act: "carry_bag" }], "torba idzie")] },
  skrzynka: { columns: 8, cells: [...rows([["skos", 35], ["tył", 180]], [{ n: 60, act: "carry_box" }], "skrz. stoi"), ...rows([["przód", 0], ["bok", -90]], [{ n: 57, t: { speed: 1.3 }, act: "carry_box" }], "skrz. idzie")] },
  oglskok: { columns: 8, cells: [...rows([["przód", 0], ["tył", 180]], [{ n: 40 }, { n: 5, stagger: 0.7 }], "ogł."), ...rows([["przód", 0], ["bok", 90]], [{ n: 40 }, { n: 12, t: { air: [7, 0.667] } }], "skok", ALL, { dist: 3.4 })] },
  kucabok: { columns: 8, cells: [...rows([["przód", 0], ["bok", 90]], [{ n: 60, t: { crouch: 1 } }], "kuca"), ...rows([["przód", 0], ["tył", 180]], [{ n: 57, t: { speed: 1.4 }, way: [-1, 0] }], "krok w bok")] },
  siadpali: { columns: 8, cells: [...rows([["skos", 45], ["bok", 90]], [{ n: 60, act: "sit" }], "siad", ALL, { low: true }), ...rows([["przód", 0]], [{ n: 60, act: "smoke" }], "pali"), ...["seki", "kurosawa"].flatMap((w) => seq(w, "tel>chód", { n: 60, act: "phone" }, { t: { speed: 1.4 } }, [0, 12, 24, 40], 0))] },
  kurtki: { columns: J.length, cells: ([["stoi", 0, [{ n: 60 }]], ["idzie", 180, walk(15)], ["bieg", 0, [{ n: 57, t: jogT }]], ["bieg", 135, [{ n: 57, t: jogT }]]] as [string, number, S][]).flatMap(([t, a, steps]) => J.map(([id, g]) => ({ who: "seki", label: `${id} ${t} ${a}°`, angle: a, steps, torso: (g as S).look }))) },
};
'''
st=open('/tmp/claude-0/s/999399459739/scratchpad/oc-rece2/strona.ts').read()
for k in ('po','przed'):
    open(W+k+'/tools/character-preview/src/ocena.ts','w').write(s[:a]+new+s[b:])
    open(W+k+'/tools/character-preview/src/page/main.ts','a').write('\n'+st)
t=open('/tmp/claude-0/s/999399459739/scratchpad/oc-rece3/zz-oc3.test.ts').read()
t=t.replace('import { armScene, worldOf } from "./arm-scene";','import { armScene, worldOf } from "./arm-scene";\nimport { setWeaponDrawn } from "../src/renderer/characters";')
i=t.index('const P = {'); j=t.index('};',i)+2
P='''const L = { speed: 1.4, with: H }, J = { speed: 3.5 };
const P0 = {
  stanie: [{}, 60, {}, 180], chod: [{ speed: 1.4 }, 60, { speed: 1.4 }, 66], sprint: [{ speed: 5.95 }, 60, { speed: 5.95 }, 40],
  "bieg a": [J, 45, J, 45], "bieg b": [J, 71, J, 45], "bieg 2.5": [{ speed: 2.5 }, 60, { speed: 2.5 }, 45], "bieg 4.8": [{ speed: 4.8 }, 60, { speed: 4.8 }, 45],
  "chod>bieg": [{ speed: 1.4 }, 60, J, 30], "bieg>chod": [J, 60, { speed: 1.4 }, 30], "bieg>sprint": [J, 60, { speed: 5.95 }, 30], "sprint>bieg": [{ speed: 5.95 }, 60, J, 30], "stoi>bieg": [{}, 60, J, 25], "bieg>stoi": [J, 60, {}, 30], "bieg skret": [J, 60, { ...J, spin: 2.5 }, 45],
  "ranny idzie a": [L, 60, L, 66], "ranny idzie b": [L, 83, L, 66], "ranny idzie 1.2": [{ speed: 1.2, with: H }, 70, { speed: 1.2, with: H }, 66], "ranny rusza": [{ with: H }, 95, L, 45], "ranny staje": [L, 77, { with: H }, 60], "ranny biegnie": [{ ...J, with: H }, 60, { ...J, with: H }, 45],
  "torba idzie": [{ activity: "carry_bag", speed: 1.3 }, 60, { activity: "carry_bag", speed: 1.3 }, 66], "skrz idzie": [{ activity: "carry_box", speed: 1.3 }, 60, { activity: "carry_box", speed: 1.3 }, 66],
  "kucki idzie": [{ speed: 1.4, with: { crouch: 1 } }, 60, { speed: 1.4, with: { crouch: 1 } }, 66], "bok -": [{ speed: 1.4, way: [-1, 0] }, 60, { speed: 1.4, way: [-1, 0] }, 66],
  siad: [{ activity: "sit" }, 60, { activity: "sit" }, 60], pali: [{ activity: "smoke" }, 45, { activity: "smoke" }, 200], "tel>chod": [{ activity: "phone" }, 60, { speed: 1.4 }, 70],
};
const P = Object.fromEntries(Object.entries(P0).filter(([n]) => !process.env.ONLY || new RegExp(process.env.ONLY).test(n)));'''
t=t[:i]+P+t[j:]
t=t.replace('const d = await scene.dressed(who, 1);','const d = await scene.dressed(who, 1); if (who === "seki") setWeaponDrawn(d.rig, false, true);')
t=t.replace('if (i % (n > 120 ? 4 : 2)) continue;','{ const r0 = d.bones.map((b) => at(b.wrist).z - at(b.shoulder).z); o.fz ??= [[], []]; r0.forEach((v, k) => o.fz[k].push(v)); }\n      if (i % (n > 120 ? 4 : 2)) continue;')
t=t.replace('into: [...o.into] })','przod: two((k) => mm(Math.min(...o.fz[k])) + ".." + mm(max(o.fz[k]))), into: [...o.into] })')
for k in ('po','przed','r2'): open(W+k+'/packages/engine/test/zz-oc4.test.ts','w').write(t)
