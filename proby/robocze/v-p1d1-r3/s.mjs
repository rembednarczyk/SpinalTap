// s.mjs <po|main> <F|R|K>  farba włączona i wyłączona w tej samej, zamrożonej klatce
import { gra, ustaw, start, gotowe, klatka, KADRY, PO, PRZED } from './h.mjs';
const [w, z, look = 'full,elewacje', par = 'weather=rain', godz = '22', q = process.argv[3] === 'A' ? 'low' : 'high'] = process.argv.slice(2), po = w === 'po';
const n0 = [w, z, q === 'high' ? '' : q, godz === '22' ? '' : 'd'].filter(Boolean).join('-');
const { page, stop } = await gra(po ? PO : PRZED, `${par}&look=${look}`, { godzina: +godz, quality: q });
const para = async (n) => { await klatka(page, `out/${n0}-${n}-z`, { off: 0 }); await klatka(page, `out/${n0}-${n}-bez`, { off: 1, czekaj: false }); };
try {
  if (z === 'F') {
    // Seki, ganger i strażnik Tessen (załoga radiowozu) na deptaku, 5, 15 i 30 m od oka; rząd w poprzek
    for (let k = 0; k < 3; k++) {
      const D = [5, 15, 30];
      const r = await page.evaluate(async ({ d, k }) => {
        const s = window.__seki, W = s.session.sim.world;
        if (!k) { await s.tilesAt(330, -92); s.teleport(330, -92, 0); s.step(3); }
        const oko = { x: 326, z: -92.5 }, f = { x: 0.9987, z: -0.0499 }, b = { x: 0.0499, z: 0.9987 };
        const at = (d, o) => ({ x: oko.x + f.x * d + b.x * o, z: oko.z + f.z * d + b.z * o }), odst = d * 0.16;
        const p = at(d, -odst); s.teleport(p.x, p.z, Math.PI); s.step(20);
        const y = s.session.sim.player().position.y;
        const st = (id, preset, o) => { let e = [...W].find((x) => x.id === id); if (!e) { e = W.add({ id, position: { x: 0, y, z: 0 }, prevPosition: { x: 0, y, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0, body: s.session.sim.player().body, view: { kind: 'enemy', preset, look: 5 }, velocity: { x: 0, y: 0, z: 0 } }); } const q = at(d, o); e.position = { x: q.x, y, z: q.z }; e.prevPosition = e.position; e.yaw = e.prevYaw = -1.2; };
        st(990001, 'ganger', 0); st(990002, 'corpo', odst); s.step(1);
        // inni ludzie z drogi
        for (const e of W) if (e.view && ['crowd', 'npc'].includes(e.view.kind) && Math.hypot(e.position.x - oko.x, e.position.z - oko.z) < d + 3) { e.position = { ...e.position, x: e.position.x - 60 }; e.prevPosition = e.position; }
        s.view({ x: oko.x, y: y + 1.6, z: oko.z }, { x: oko.x + f.x * d, y: y + 1.0, z: oko.z + f.z * d });
        await new Promise((r) => setTimeout(r, 4000)); s.step(1); return { y, d, ile: [...W].length };
      }, { d: D[k], k }); console.log(JSON.stringify(r));
      await para('f' + D[k]);
    }
    console.log('ciecia', JSON.stringify(await page.evaluate(() => globalThis.__g.cut)));
  }
  if (z === 'V') for (const n of ['prog', 'zdobienia', 'mega']) {
    const o = KADRY[n];
    await page.evaluate(async ({ oko, cel, fov, przes }) => { const s = window.__seki, d = Math.hypot(cel.x - oko.x, cel.z - oko.z); s.teleport(oko.x - (cel.x - oko.x) / d * 14, oko.z - (cel.z - oko.z) / d * 14, 0); s.step(1); globalThis.__kadr = { fov: fov * Math.PI / 180, przes }; s.view(oko, cel); }, o);
    await para(n);
  }
  if (z === 'A') { // za parą, ławka, stolik
    await page.evaluate(() => { const s = window.__seki, x = 312, zz = -83; s.teleport(x, zz - 0.8, 0); s.step(30, {}); const y = s.state().player.y; s.view({ x: x + 0.3, y: y + 1.6, z: zz + 3.2 }, { x, y: y + 1, z: zz - 0.8 }); });
    await gotowe(page); await page.waitForTimeout(6000); await para('para');
    const oko = (q, o, c, fov) => page.evaluate(async ({ q, o, c, fov }) => { const s = window.__seki; await s.tilesAt(q[0], q[1]); s.teleport(q[0], q[1], 0); s.step(2); const y = s.session.sim.player().position.y; globalThis.__kadr = { fov: fov * Math.PI / 180, przes: 0 }; s.view({ x: o[0], y: y + o[1], z: o[2] }, { x: c[0], y: y + c[1], z: c[2] }); }, { q, o, c, fov });
    await oko([325, -92], [345.5, 1.3, -90.5], [352, 0.9, -84.5], 50); await para('lawka');
    await oko([545, -40], [533.5, 1.5, -47], [537, 0.9, -41], 55); await para('stolik');
  }
  if (z === 'R') { // marsz 3 klatki, obrót 2; każda z farbą i bez, ta sama klatka
    await page.evaluate(() => { const s = window.__seki; s.teleport(300, -84, Math.PI / 2); s.step(40, { moveZ: 1 }); }); await gotowe(page);
    const [a, b] = process.env.CZ === '2' ? [2, 5] : [0, 3];
    for (let k = 0; k < b; k++) { if (k) await page.evaluate((k) => window.__seki.step(1, k < 3 ? { moveZ: 1 } : { lookYaw: 0.01 }), k); if (k >= a) await para('r' + k); }
  }
} finally { await stop(); }
