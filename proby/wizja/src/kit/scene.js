// Kadry i kamera. Kadr: { poz, cel, fov (pionowy, stopnie), przes (przesunięcie obiektywu w górę, ułamek wysokości), ruch, pion: {nadpisania dla 9:16} }.
// Przesunięcie obiektywu (shift) trzyma piony budynków pionowo przy patrzeniu w górę, jak w fotografii architektury.
import { Vector3, MathUtils } from 'three';

export const VIEWS = {
  mega: { nazwa: 'Megabudowla', poz: [340.2, 0.7, 92.9], cel: [420, 9.5, 95.4], fov: 55, przes: 0.2, ruch: [0.3, 0.12, 0.3], pion: { poz: [342.6, 0.7, 95.1], cel: [420, 12, 98.4], fov: 76, przes: 0.2 } },
  zdobienia: { nazwa: 'Zdobienia', poz: [314.9, 0.9, 83.9], cel: [322.3, 1.9, 72.6], fov: 65, przes: 0.27, ruch: [0.45, 0.18, 0.2], pion: { poz: [322.6, 0.8, 85], cel: [321.3, 2.4, 72.6], fov: 78, przes: 0.27 } },
  prog: { nazwa: 'Próg', poz: [322.7, 0.75, 73.3], cel: [317.0, 1.7, 93.6], fov: 62, przes: 0.24, ruch: [0.22, 0.1, 0.15], pion: { poz: [321.4, 0.8, 73.3], cel: [318.4, 2.4, 93.6], fov: 80 } },
  dachy: { nazwa: 'Dachy', poz: [282, 29, 82], cel: [440, 20, 92.5], fov: 62, przes: 0.24, ruch: [1.6, 0.7, 1], pion: { poz: [270, 32, 80], cel: [440, 21, 92.5], fov: 78, przes: 0.18 } },
};

export const kadr = (views, id, w, h) => { const v = { ...VIEWS[id], ...(views?.[id] ?? {}) }; return h > w && v.pion ? { ...v, ...v.pion } : v; };

/** Kamera kadru z łagodnym dryfem i oglądaniem przeciąganiem. sterowanie.klatka(dt, t) co klatkę. */
export function kamera(cam, el) {
  let v = VIEWS.mega, az = 0, el0 = 0, caz = 0, cel = 0, blisko = 1, cblisko = 1, chwyt = null, poprz = null, przej = 1, rozm = [1, 1];
  const P = new Vector3(), C = new Vector3(), D = new Vector3(), S = new Vector3(), G = new Vector3(0, 1, 0), p0 = new Vector3(), c0 = new Vector3(); let f0 = 50, s0 = 0;
  const pal = new Map();
  if (el) {
    el.addEventListener('pointerdown', (e) => { pal.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture?.(e.pointerId); chwyt = [e.clientX, e.clientY]; });
    el.addEventListener('pointermove', (e) => { if (!pal.has(e.pointerId)) return; const s = pal.get(e.pointerId), k = 1.7 / Math.min(el.clientWidth, el.clientHeight); if (pal.size === 2) { const [a, b] = [...pal.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); pal.set(e.pointerId, [e.clientX, e.clientY]); const [a1, b1] = [...pal.values()]; cblisko = MathUtils.clamp(cblisko * d / (Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) || 1), 0.35, 1.25); } else { caz = MathUtils.clamp(caz + (e.clientX - s[0]) * k * 0.6, -2.6, 2.6); cel = MathUtils.clamp(cel + (e.clientY - s[1]) * k * 0.5, -0.7, 0.9); pal.set(e.pointerId, [e.clientX, e.clientY]); } });
    const pusc = (e) => { pal.delete(e.pointerId); chwyt = null; }; el.addEventListener('pointerup', pusc); el.addEventListener('pointercancel', pusc);
    el.addEventListener('wheel', (e) => { e.preventDefault(); cblisko = MathUtils.clamp(cblisko * Math.exp(e.deltaY * 0.0008), 0.35, 1.25); }, { passive: false }); el.addEventListener('dblclick', () => { caz = cel = 0; cblisko = 1; });
  }
  const st = {
    get kadr() { return v; },
    ustaw(nowy, { plynnie = false } = {}) { if (plynnie && poprz) { p0.copy(cam.position); c0.copy(C); f0 = cam.fov; s0 = st.przes; przej = 0; } else przej = 1; v = nowy; caz = cel = 0; cblisko = 1; if (!plynnie) { az = el0 = 0; blisko = 1; } poprz = nowy; },
    rozmiar(w, h) { rozm = [w, h]; cam.aspect = w / h; }, przes: 0,
    klatka(dt, t) {
      const k = 1 - Math.exp(-dt * 7); az += (caz - az) * k; el0 += (cel - el0) * k; blisko += (cblisko - blisko) * k; przej = Math.min(1, przej + dt / 1.8); const e = przej * przej * (3 - 2 * przej), r = v.ruch ?? [0, 0, 0];
      P.set(...v.poz); C.set(...v.cel); D.subVectors(C, P); const L = D.length(); D.normalize(); S.crossVectors(D, G).normalize();
      P.addScaledVector(S, Math.sin(t * 0.21) * r[0]).addScaledVector(G, Math.sin(t * 0.17 + 1) * r[1] * 0.5 + r[1] * 0.5).addScaledVector(D, Math.sin(t * 0.13 + 2) * r[2]);
      D.subVectors(C, P).normalize(); let a = Math.atan2(D.x, D.z) + az, w = MathUtils.clamp(Math.asin(D.y) + el0, -1.45, 1.45); C.set(Math.sin(a) * Math.cos(w), Math.sin(w), Math.cos(a) * Math.cos(w)).multiplyScalar(L).add(P);
      let f = v.fov * blisko, s = (v.przes ?? 0) * Math.max(0, 1 - Math.abs(el0) * 0.8); if (e < 1) { P.lerpVectors(p0, P, e); C.lerpVectors(c0, C, e); f = f0 + (f - f0) * e; s = s0 + (s - s0) * e; }
      cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(C); cam.fov = f; st.przes = s; const [wi, hi] = rozm; if (s) cam.setViewOffset(wi, hi, 0, -s * hi, wi, hi); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    },
  };
  return st;
}
