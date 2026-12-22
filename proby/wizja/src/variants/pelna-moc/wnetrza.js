// Co jest za każdym oknem: typ i kolor wnętrza jako atrybuty szyby, a przy okazji lampy, które to światło wyrzuca na bruk.
import * as THREE from 'three';
import { lin } from './gl.js';
const R = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const WITRYNY = ['#ffb14e', '#ff4fae', '#35e6ee', '#b6ec52', '#ffb14e', '#ff8a4a'], DOM = ['#ffb86b', '#ffb86b', '#ffa552', '#ffc98a', '#ff9e64'];
export function wnetrza(g, { lokale = {}, lampy, grupa }) {
  const p = g.attributes.position, uv = g.attributes.uv, da = g.attributes.dane, nr = g.attributes.normal, ix = g.index, n = p.count, W = new Float32Array(n * 2), O = new Float32Array(n * 4), zrob = new Uint8Array(n), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), okna = new Map();
  for (let i = 0; i < ix.count; i += 3) {
    const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)], [a, b, c] = t; A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b).sub(A); C.fromBufferAttribute(p, c).sub(A);
    const u1 = uv.getX(b) - uv.getX(a), v1 = uv.getY(b) - uv.getY(a), u2 = uv.getX(c) - uv.getX(a), v2 = uv.getY(c) - uv.getY(a), D = u1 * v2 - u2 * v1; let X = 1, Y = 1; if (Math.abs(D) > 1e-8) { X = Math.hypot(B.x * v2 / D - C.x * v1 / D, B.y * v2 / D - C.y * v1 / D, B.z * v2 / D - C.z * v1 / D); Y = Math.hypot(C.x * u1 / D - B.x * u2 / D, C.y * u1 / D - B.y * u2 / D, C.z * u1 / D - B.z * u2 / D); }
    const bud = da.getX(a), los = da.getY(a), kond = da.getZ(a), os = da.getW(a), kl = `${bud}/${los}/${kond}/${os}`;
    let o = okna.get(kl); if (!o) { const lk = lokale[bud]; let typ = 0, kol = '#000000'; const r = R(los + bud * 3.1), pr = 0.30 + 0.34 * R(bud * 5.1 + kond * 2.3);
      if (kond === 0) { if (lk) { typ = lk.typ; kol = lk.kol[os % lk.kol.length]; } else if (R(bud * 9.7 + Math.floor(os / 3)) < 0.86) { typ = R(bud * 2.2 + Math.floor(os / 2) * 3.3) < 0.75 ? 2 : 4; kol = WITRYNY[Math.floor(R(bud * 1.9 + Math.floor(os / 2) * 7.7) * WITRYNY.length)]; } }
      else if (r < (kond > 8 ? 0.62 : pr)) { typ = 1; const q = R(los * 2.7 + bud); kol = q < 0.07 ? '#8fd8ff' : q < 0.13 ? '#ff7ac0' : DOM[Math.floor(R(los * 3.9) * DOM.length)]; }
      okna.set(kl, o = { typ, k: lin(kol), s: new THREE.Vector3(), m: 0, n: [nr.getX(a), nr.getY(a), nr.getZ(a)], kond, pow: 0 }); }
    for (const k of t) if (!zrob[k]) { zrob[k] = 1; W[k * 2] = X; W[k * 2 + 1] = Y; O.set([...o.k, o.typ], k * 4); o.s.x += p.getX(k); o.s.y += p.getY(k); o.s.z += p.getZ(k); o.m++; o.pow += X * Y / 4; }
  }
  g.setAttribute('wym', new THREE.BufferAttribute(W, 2)); g.setAttribute('okno', new THREE.BufferAttribute(O, 4));
  for (const o of okna.values()) if (o.typ) { const s = o.s.multiplyScalar(1 / o.m), l = Math.hypot(...o.n) || 1, N = o.n.map((v) => v / l); if (s.x < 226 || s.x > 488 || s.z < 52 || s.z > 128 || s.y > 32) continue; const wit = o.typ > 1; lampy.push({ p: [s.x + N[0] * 0.5, s.y + (wit ? 0.2 : 0), s.z + N[2] * 0.5], k: o.k, i: wit ? Math.min(2.6, 0.7 + o.pow * 0.35) : 0.22, r: wit ? 8 : 3.4, n: wit ? N : null }); }
  return okna.size;
}
