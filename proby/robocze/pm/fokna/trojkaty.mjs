// node trojkaty.mjs <dist> [<parametry>]: trójkąty telefonu na deptaku (scena phone-low) i w środku ulicy
import { gra } from '../lib.mjs';
const [dist, extra=''] = process.argv.slice(2);
const g = await gra(dist, 'models=off&quality=low&touch' + extra, { w: 800, h: 370 });
try {
  for (const [x, z, yaw, walk] of [[270, -81, Math.PI/2, 71], [330, -84, -Math.PI/2, 0]]) {
    const r = await g.page.evaluate(async ({ x, z, yaw, walk }) => {
      const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      s.teleport(x, z, yaw); if (walk) s.step(walk, { moveZ: 1 }); else s.step(1);
      const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled())) await kl();
      const { drawCalls, activeMeshes, activeTriangles } = s.perf(); return { drawCalls, activeMeshes, activeTriangles };
    }, { x, z, yaw, walk });
    console.log(dist.slice(-8), extra, x, JSON.stringify(r));
  }
} finally { await g.stop(); }
