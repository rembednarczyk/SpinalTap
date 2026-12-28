// ludzie.mjs <look> <katalog> <co: ludzie|film> [dodatek]
import { gra, kadr } from '../lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const D = '/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/', [look, kat, co, dod = ''] = process.argv.slice(2);
const O = D + kat + '/'; mkdirSync(O, { recursive: true });
const g = await gra(D + 'dist-prob', `weather=rain&look=${look}&traffic=off${co === 'film' ? '&crowd=off' : ''}${dod}`, co === 'film' ? { w: 640, h: 360 } : {});
const zap = (n, png) => writeFileSync(`${O}${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
try {
  if (co === 'ludzie') {
    console.log(JSON.stringify(await g.page.evaluate(() => { const c = {}; for (const e of window.__seki.session.sim.world.entities) { const v = e.view; if (v && ['enemy', 'npc', 'crowd'].includes(v.kind)) { const k = v.kind + ':' + (v.preset ?? ''); (c[k] ??= []).push([e.id, +e.position.x.toFixed(0), +e.position.z.toFixed(0)]); } } for (const k in c) c[k] = [c[k].length, c[k].slice(0, 4)]; return c; })));
    for (const [n, z, ku, kier] of [['ludzie-koi', -92, -87, 0], ['ludzie-klin', -74.6, -79.6, Math.PI]]) {
      const x = n === 'ludzie-koi' ? 315 : 319.4;
      const png = await g.page.evaluate(async ({ x, z, ku, kier }) => {
        const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
        s.teleport(x + 6, ku, 0); s.step(1); globalThis.__kadr = { fov: 30 * Math.PI / 180, przes: 0 }; s.view({ x: x + 0.5, y: 0.8, z: ku }, { x, y: 0.4, z });
        let od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
        const all = [...s.session.sim.world.entities], best = (k) => all.filter((e) => e.view?.kind === k).sort((a, b) => Math.hypot(a.position.x - x, a.position.z - z) - Math.hypot(b.position.x - x, b.position.z - z))[0];
        const kto = [best('crowd'), best('enemy'), best('npc')].filter(Boolean);
        const put = () => kto.forEach((e, i) => { const p = { x: x + (i - 1) * 0.85, y: -0.5, z }; e.position = p; if (e.prevPosition) e.prevPosition = { ...p }; e.yaw = e.prevYaw = kier; if (e.velocity) e.velocity = { x: 0, y: 0, z: 0 }; });
        put(); s.step(1); put(); 
        od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl();
        return [s.capture(), kto.map((e) => [e.view.kind, e.view.preset, e.position.x.toFixed(1), e.position.z.toFixed(1)])];
      }, { x, z, ku, kier });
      zap(n, png[0]); console.log(n, JSON.stringify(png[1]));
    }
  } else {
    // marsz pod RAMEN i KLINIKĄ, 3 s po 60 klatek na sekundę, kamera obok; kroki ręczne, zegar postaci z symulacji
    await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); globalThis.__kadr = { fov: 45 * Math.PI / 180, przes: 0 }; s.teleport(311, -74.8, Math.PI / 2); s.step(1); s.view({ x: 311, y: 0.7, z: -77.4 }, { x: 311, y: 0.45, z: -74.8 }); const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl(); });
    for (let i = 0; i < 12; i++) {
      const [png, x] = await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); let p; for (let j = 0; j < 5; j++) { p = s.state().player; s.teleport(p.x + 0.2, -74.8, Math.PI / 2); s.step(3); p = s.state().player; s.view({ x: p.x, y: 0.7, z: -77.4 }, { x: p.x, y: 0.45, z: -74.8 }); const od = s.frames(); while (s.frames() <= od) await kl(); } return [s.capture(), p.x]; });
      zap('f' + String(i).padStart(2, '0'), png); console.log(i, x.toFixed(2));
    }
  }
} finally { await g.stop(); }
