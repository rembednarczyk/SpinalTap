// node scena.mjs <dist> <katalog> "<parametry>" <godzina> <ujęcie,ujęcie> : postaci w samej grze, w rzędzie na ulicy
import { writeFileSync, mkdirSync } from 'node:fs';
import { gra } from './lib2.mjs';
import { UJECIA } from './ujecia.mjs';
const [dist, out, par, godz, lista] = process.argv.slice(2), n = lista.split(',');
if (n.length > 6) throw new Error('najwyżej 6');
mkdirSync(out, { recursive: true });
const g = await gra(dist, par, { godzina: +godz, w: 1500, h: 620 });
try {
  for (const k of n) {
    const t = Date.now(), u = UJECIA[k];
    const [png, perf] = await g.page.evaluate(async (u) => {
      const s = window.__seki, w = s.session.sim.world, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      const B = u.miejsce, os = [Math.cos(B.yaw), -Math.sin(B.yaw)], przod = [Math.sin(B.yaw), Math.cos(B.yaw)];
      const pkt = (bok, wprzod) => ({ x: B.x + os[0] * bok + przod[0] * wprzod, z: B.z + os[1] * bok + przod[1] * wprzod });
      const oko = pkt(u.oko[0], u.oko[2]), cel = pkt(u.cel[0], u.cel[2]);
      const seki = u.seki ? pkt(u.seki[0], u.seki[1]) : pkt(-14, -6);
      s.teleport(seki.x, seki.z, 0); s.step(2);
      for (const e of window.__akt ?? []) w.remove(e);
      window.__akt = [];
      let id = (window.__nr = (window.__nr ?? 900000) + 100);
      const start = -(u.predkosc ?? 0) * (u.kroki ?? 40) / 60;
      for (const a of u.kto) {
        const p = pkt(a.bok, start + (a.wprzod ?? 0)), y = s.session.sim.ctx?.streamer?.ground.heightAt(p.x, p.z) ?? s.state().player.y, yaw = B.yaw + (a.obrot ?? 0);
        const e = { id: id++, position: { x: p.x, y, z: p.z }, prevPosition: { x: p.x, y, z: p.z }, yaw, prevYaw: yaw, pitch: 0, body: { radius: .38, height: 1.8 }, view: { kind: 'npc', preset: 'civilian', ...(a.look !== undefined ? { look: a.look, body: a.cialo } : { cast: a.cast }) }, faction: 'civilians', velocity: { x: 0, y: 0, z: 0 }, health: { current: a.zycie ?? 50, max: 50 }, ...(a.robi ? { activity: a.robi } : {}) };
        w.add(e); window.__akt.push(e);
      }
      s.step(1); const od0 = s.frames(); while (!(s.frames() > od0 + 1 && s.modelsLoading() === 0)) await kl();
      const v = u.predkosc ?? 0, kr = u.kroki ?? 40;
      for (let i = 0; i < kr; i++) {
        for (const e of window.__akt) { e.velocity = { x: przod[0] * v, y: 0, z: przod[1] * v }; e.prevPosition = e.position; e.position = { x: e.position.x + przod[0] * v / 60, y: e.position.y, z: e.position.z + przod[1] * v / 60 }; }
        s.step(1); if (i % 4 === 3) { const o = s.frames(); while (s.frames() <= o) await kl(); }
      }
      const yy = window.__akt[0].position.y;
      globalThis.__kadr = { fov: u.fov * Math.PI / 180, przes: 0 };
      s.view({ x: oko.x, y: yy + u.oko[1], z: oko.z }, { x: cel.x, y: yy + u.cel[1], z: cel.z });
      const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      return [await s.capture(), s.perf()];
    }, u);
    writeFileSync(`${out}/${k}-${godz}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    console.log(k, ((Date.now() - t) / 1000).toFixed(0), 's', JSON.stringify(perf));
  }
} finally { await g.stop(); }
