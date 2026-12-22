// Postacie z gry (modele VRM z packages/app/public/models upieczone w pozie przez skrypt): Seki, Ume i przechodnie.
import * as THREE from 'three';
import { Bryly, losuj, plus } from './bryly.js';
import { lin } from './gl.js';
import seki from './dane/seki.json'; import ume from './dane/ume.json'; import idaca from './dane/idaca.json'; import idacy from './dane/idacy.json'; import siedzi from './dane/siedzi.json';
const b64 = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
async function wczytaj(d) {
  const p = b64(d.p, Int16Array), h = b64(d.h, Int8Array), u = b64(d.u, Uint16Array), i = b64(d.i, Uint16Array), g = new THREE.BufferGeometry(), P = new Float32Array(p.length), N = new Float32Array(d.n * 3), D = new Float32Array(d.n * 4);
  for (let k = 0; k < p.length; k++) P[k] = p[k] / 32767 * d.k; for (let k = 0; k < d.n; k++) { for (let q = 0; q < 3; q++) N[k * 3 + q] = h[k * 4 + q] / 127; D[k * 4 + 3] = h[k * 4 + 3]; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('dane', new THREE.BufferAttribute(D, 4)); g.setIndex(new THREE.BufferAttribute(i, 1));
  const im = new Image(); im.src = d.t; await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return { g, t };
}
export async function postacie({ p, mat, scene, hi }) {
  const [S, U, A, B, C] = await Promise.all([seki, ume, idaca, idacy, siedzi].map(wczytaj)), M = new Map([S, U, A, B, C].map((x) => [x, mat.postac(x.t, x === C ? 'siedzi' : x === S)])), ruch = [];
  const staw = (x, z, kat, m, o = {}) => { const s = new THREE.Mesh(m.g, M.get(m)); s.position.set(x, p.teren(x, z) + 0.006 + (o.y ?? 0), z); s.rotation.y = kat; s.name = o.n ?? 'przechodzien'; scene.add(s); return s; };
  const par = (s, k, r = 0.62) => { const b = new Bryly(), c = [-0.16, 1.92, 0.14], n = 8; b.dane(losuj(k.length + s.position.x)(), 0, 0, 0).kolor(lin(k)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = (i + 1) / n * 6.2832, q = (f, t) => [c[0] + Math.cos(f) * r * t, c[1] - 0.26 * t * t, c[2] + Math.sin(f) * r * t]; b.q(q(a, 0.5), q(d, 0.5), c, c); b.q(q(a, 1), q(d, 1), q(d, 0.5), q(a, 0.5)); } const m = new THREE.Mesh(b.geometria(), mat.parasol); s.add(m); const t = new Bryly(); t.dane(0.2).kolor([0.05, 0.05, 0.07]).rura([[-0.16, 1.05, 0.2], c, plus(c, [0, 0.07, 0])], 0.01, 5); s.add(new THREE.Mesh(t.geometria(), mat.szmata)); };
  const sk = staw(319.3, 78.75, Math.PI * 0.04, S, { n: 'seki' });
  const [ux, , uz] = p.postacie.ume?.pozycja ?? [328.5, 0, 76.8], um = staw(ux, uz, -Math.PI * 0.55, U, { n: 'ume' });
  { // Ume: długa spódnica, chusta na ramionach, kok, miotła
    const b = new Bryly(); b.dane(0.35).kolor(lin('#2b2532')); b.tocz([0, 0, -0.01], [[0.30, 0.10], [0.255, 0.35], [0.20, 0.62], [0.155, 0.84]], 18); b.dane(0.6).kolor(lin('#5a3f56')); { const i0 = b.p.length; b.tocz([0, 0, 0.0], [[0.215, 0.90], [0.205, 1.0], [0.165, 1.12], [0.085, 1.20], [0.05, 1.215]], 16); for (let i = i0; i < b.p.length; i += 3) b.p[i + 2] += (b.p[i + 1] - 0.95) * 0.62; } b.dane(0.8).kolor(lin('#cfccd8')); b.tocz([0, 1.385, 0.10], [[0.001, -0.055], [0.045, -0.035], [0.06, 0], [0.045, 0.035], [0.001, 0.055]], 10); b.dane(0.1).kolor(lin('#8a5a3a')).rura([[0.34, 0.24, 0.42], [0.10, 1.32, 0.20]], 0.014, 6); b.dane(0.5).kolor(lin('#c89a4a')); for (let i = 0; i < 26; i++) { const r = losuj(i + 3), q = [0.34, 0.26, 0.42]; b.rura([q, [0.385 + (r() - 0.5) * 0.20, 0.02, 0.47 + (r() - 0.5) * 0.16]], 0.007, 3); } um.add(new THREE.Mesh(b.geometria(), mat.szmata)); }
  // tłum: idą środkiem, parasole łapią kolor szyldów
  const T = [[352.6, 95.6, -1.6, A, '#ff5aa8'], [358.6, 92.6, 1.5, B, null], [364, 97.2, -1.7, B, '#58e0ff'], [365.0, 97.9, -1.7, A, null], [377, 95.0, 1.6, A, '#ffd070'], [386, 99.6, -1.5, B, null], [398, 96.4, 1.5, A, '#ff5a4a'], [402, 100.2, -1.6, B, '#c08aff'], [314.6, 88.4, 1.3, B, null], [308.6, 86.6, -1.9, A, '#ffd070'], [303.6, 80.2, 1.35, A, '#58e0ff'], [297, 82.0, -1.8, B, null], [290, 78, 1.3, A, '#ff5aa8'], [336, 84.2, -1.9, B, '#c08aff'], [420, 98.8, -1.6, A, null], [428, 101, 1.5, B, null], [282, 80, -1.8, B, '#ff5a4a']];
  T.forEach(([x, z, k, m, pa], i) => { if (!hi && i % 2) return; const s = staw(x, z, k, m); if (pa) par(s, pa); ruch.push({ s, x, z, k, v: 0.9 + (i % 3) * 0.15, f: i }); });
  const l = [346.9, 88.5]; staw(l[0] + 0.25, l[1] + 0.05, -0.64, C, { y: -0.03 });
  return { seki: sk, update(t) { for (const r of ruch) { const d = ((t * r.v * 0.55 + r.f * 3) % 14) - (r.f * 3) % 14, q = Math.sin(t * 5.2 * r.v + r.f); r.s.position.x = r.x + Math.sin(r.k) * d; r.s.position.z = r.z + Math.cos(r.k) * d; r.s.position.y = p.teren(r.s.position.x, r.s.position.z) + 0.006 + Math.abs(q) * 0.02; r.s.rotation.z = q * 0.012; } }, dispose() { for (const x of [S, U, A, B, C]) { x.g.dispose(); x.t.dispose(); } } };
}
