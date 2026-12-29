import re
W='/tmp/claude-0/s/999399459739/scratchpad/'
for t in ('v-e7','v-e7-main'):
    f=W+t+'/packages/engine/test/'
    s=open(f+'v-e7.test.ts').read()
    a=s.index('it.each(CAST)')
    s=s[:a]+'''import { planThrow, struckTransform } from "@seki/core";
it.each(CAST)("%s", async (cast) => {
  const d = await s.dressed(cast);
  const HIT = planThrow({ speed: 16, spin: 3 })!;
  for (const a of ["talk", "sit", "sleep", "phone", "drink", "carry_box"] as ActivityId[]) for (const [n, w] of [["unconscious", () => ({ unconscious: true })], ["struck", (i: number) => struckTransform(HIT, i / 30)], ["ladder", () => ({ climb: 1 })], ["cover", () => ({ crouch: 1, cover: { amount: 1, lateral: 0, low: true } })]] as const) {
    s.go(d, {}, 60); s.go(d, { activity: a }, 45);
    const rows: unknown[] = [];
    for (let i = 0; i < 60; i++) { s.go(d, { with: w(i) as never }, 1); if (i < 16 || i % 5 === 0) rows.push(snap(d)); }
    out[`${cast}/${a}>${n}`] = rows;
    s.go(d, {}, 120);
  }
  s.leave(d);
  writeFileSync(process.env.VOUT!, JSON.stringify(out));
}, 200_000);
'''
    open(f+'v-e7.test.ts','w').write(s)
