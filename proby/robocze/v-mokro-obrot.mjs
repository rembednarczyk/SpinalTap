import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs'; import { writeFileSync } from 'node:fs';
const [look, tag] = process.argv.slice(2);
const g = await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/mokro/dist-po', 'crowd=off&traffic=off&models=off&weather=rain&look=' + look, { godzina: 22 });
try {
  const cam = [[316, -88, 0.12], [326, -90, 0.12], [321.5, -76, 1.75]];
  await g.page.evaluate(() => { const s = window.__seki; globalThis.__kadr = { fov: 58 * Math.PI / 180, przes: 0 }; s.teleport(306, -84, 1.57); s.step(1); });
  for (const [i, [x, z, a]] of cam.entries()) for (const [k, da] of [['a', 0], ['b', 0.0105]]) {
    const png = await g.page.evaluate(async ({ x, z, a }) => { const s = window.__seki; s.view({ x, y: 1.7, z }, { x: x + 40 * Math.cos(a), y: -3, z: z - 40 * Math.sin(a) }); const o = s.frames(); while (!(s.frames() > o + 1 && s.citySettled() && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }, { x, z, a: a + da });
    writeFileSync('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-mokro-shots/' + tag + '-' + i + k + '.png', Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(tag, i, k);
  }
} finally { await g.stop(); }
