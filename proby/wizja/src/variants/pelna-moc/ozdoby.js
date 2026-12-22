// Ornament na kotwicach kitu: kartusz z koziołkiem w tympanonie portalu, stiukowa sieć lubelska w polach międzyokiennych i fryzach.
import { Bryly } from './bryly.js';
import { lin } from './gl.js';
export function ozdoby({ THREE, O, p, mat, scene, hi, lampy }) {
  const S = new Bryly(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), blisko = new Set([130, 131, 129, 127, 134, 97, 96, 95, 126, 111, 161]), wz = new Map(), k0 = lin('#c4bed8');
  const wzor = (kol, rzad, z) => { const k = `${kol},${rzad},${z}`; if (!wz.has(k)) wz.set(k, O.siec({ kol, rzad, modul: 1, wzor: ['gwiazda', 'serca', 'kolo'], ziarno: z })); return wz.get(k); };
  const wklejZ = (z, m) => { const g = z.gotowe ? z.gotowe({}).group : z.group; g.updateMatrixWorld(true); g.traverse((s) => { if (!s.isMesh) return; const kol = /zlot|zloc/.test(s.name + (s.userData.rola ?? '')) ? '#e0a850' : null; S.kolor(kol ? lin(kol) : k0).dane(kol ? 0.9 : 0.55, 0, kol ? 1 : 0, 0); if (s.isInstancedMesh) for (let i = 0; i < s.count; i++) { s.getMatrixAt(i, M2); S.wklej(s.geometry, M.copy(m).multiply(s.matrixWorld).multiply(M2)); } else S.wklej(s.geometry, M.copy(m).multiply(s.matrixWorld)); s.geometry.dispose(); }); };
  for (const e of p.elewacje) if (e.glowna && blisko.has(e.budynek)) for (const q of e.kotwice) {
    const R = e.rama;
    if (q.typ === 'kartusz') { const h = q.wys * 1.12, m = q.macierz.clone(); wklejZ(O.kartusz({ h, tresc: 'koziol', jakosc: hi && e.budynek === 130 ? 'high' : 'phone', winoroslPoBokach: e.budynek === 130 }), m); lampy.push({ p: R.p(q.u, q.v + 0.6, 0.9), k: lin('#ffd9a0'), i: 0.9, r: 3 }); continue; }
    if (q.typ !== 'pole' && q.typ !== 'fryzPortalu') continue; const po = q.typ === 'pole', kol = po ? 1 : Math.max(3, Math.round(q.szer / q.wys)), rz = po ? Math.max(1, Math.round(q.wys / q.szer)) : 1, s = wzor(kol, rz, 1 + (e.budynek * 3) % 4), P = s.linie.flatMap((l) => l.p), x0 = Math.min(...P.map((a) => a[0])), x1 = Math.max(...P.map((a) => a[0])), y0 = Math.min(...P.map((a) => a[1])), y1 = Math.max(...P.map((a) => a[1])), w = q.szer * 0.86, h = q.wys * 0.92, sk = Math.min(w / (x1 - x0), h / (y1 - y0)), r = po ? 0.021 : 0.016;
    S.dane(0.55).kolor(k0); for (const l of s.linie) { const n = l.zamk ? [...l.p, l.p[0]] : l.p, u = n.filter((_, i) => hi || i % 2 === 0 || i === n.length - 1).map(([a, b]) => R.p(q.u + (a - (x0 + x1) / 2) * sk, q.v + (b - (y0 + y1) / 2) * sk, (q.w ?? 0) + 0.028)); if (u.length > 1) S.rura(u, r, 5); }
  }
  const t = S.i.length / 3, g = new THREE.Mesh(S.geometria(), mat.ozdoba); g.name = 'ozdoby'; scene.add(g); return { trojkaty: t };
}
