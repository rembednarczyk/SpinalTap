// node geo.mjs <dist> <look> <plik> : trójkąty nad deptakiem (świat), do liczenia zasłon
import { gra } from '../../p4/robocze/lib.mjs';
import { writeFileSync } from 'node:fs';
const [dist, look, plik] = process.argv.slice(2);
const g = await gra(dist, `weather=rain&look=${look}&crowd=off&traffic=off`, { godzina: 22, w: 640, h: 360 });
try {
  await g.page.evaluate(async () => { const s = window.__seki; s.teleport(275, -82, 0); s.view({ x: 238, y: 1, z: -78 }, { x: 312, y: 12, z: -86 }); s.step(1); const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(r)); });
  const r = await g.page.evaluate(() => {
    const lo = [226, 2, -112], hi = [420, 40, -56], sc = globalThis.__cam.getScene(), T = [], names = [], cnt = [];
    for (const m of sc.meshes) {
      if (!m.isEnabled() || !m.isVisible || /^(map-far|props-far|props-halo|sky|wet|moon|rain|koi-carp)/.test(m.name)) continue;
      const p = m.getVerticesData?.('position'), ix = m.getIndices?.(); if (!p || !ix || !m.getTotalVertices()) continue;
      m.computeWorldMatrix(true); const Ws = m.hasThinInstances ? m.thinInstanceGetWorldMatrices().map((x) => x.multiply(m.getWorldMatrix()).m) : [m.getWorldMatrix().m];
      const id = names.length; let c = 0;
      for (const W of Ws) {
        const v = (i) => { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; return [x * W[0] + y * W[4] + z * W[8] + W[12], x * W[1] + y * W[5] + z * W[9] + W[13], x * W[2] + y * W[6] + z * W[10] + W[14]]; };
        for (let t = 0; t < ix.length; t += 3) {
          const a = [v(ix[t]), v(ix[t + 1]), v(ix[t + 2])]; let po = false;
          for (let k = 0; k < 3; k++) if (Math.min(a[0][k], a[1][k], a[2][k]) > hi[k] || Math.max(a[0][k], a[1][k], a[2][k]) < lo[k]) po = true;
          if (po) continue; c++; T.push(id, ...a[0], ...a[1], ...a[2]);
        }
      }
      names.push(m.name); cnt.push([m.name, c, m.material?.name, m.alphaIndex, !!m.material?.needAlphaBlending?.()]);
    }
    globalThis.__T = new Uint8Array(new Float32Array(T).buffer); return { n: __T.length, cnt: cnt.filter((x) => x[1]) };
  });
  const cz = []; for (let i = 0; i < r.n; i += 6e6) cz.push(Buffer.from(await g.page.evaluate(([i]) => { const a = __T.subarray(i, i + 6e6); let s = ''; for (let k = 0; k < a.length; k += 32768) s += String.fromCharCode.apply(null, a.subarray(k, k + 32768)); return btoa(s); }, [i]), 'base64'));
  writeFileSync(plik + '.f32', Buffer.concat(cz)); writeFileSync(plik + '.json', JSON.stringify(r.cnt)); console.log(r.n / 40, 'trójkątów');
} finally { await g.stop(); }
