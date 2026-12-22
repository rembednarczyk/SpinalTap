// Strona robocza do zrzutów (shot.mjs), osobna od strony dla użytkownika (main.js): ?w=<wariant>&k=<kadr>&t=<czas>&q=<high|phone>&czysty=1&zrzut=1. window.gotowe = true po narysowaniu klatki.
import * as THREE from 'three';
import * as plac from './kit/plac.js';
import * as ornament from './kit/ornament.js';
import * as mega from './kit/mega.js';
import { VIEWS, kadr, kamera } from './kit/scene.js';
import warianty from 'wizja:warianty';

const par = new URLSearchParams(location.search), tel = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const quality = par.get('q') ?? (tel ? 'phone' : 'high'), czysty = par.get('czysty') === '1', zrzut = par.get('zrzut') === '1';
const stan = { w: warianty.find((v) => v.id === par.get('w'))?.id ?? warianty[0].id, k: VIEWS[par.get('k')] ? par.get('k') : 'mega', akt: null, t0: 0, praca: 0 };
window.gotowe = false;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: zrzut });
document.body.prepend(renderer.domElement);
const wlasna = new THREE.PerspectiveCamera(50, 1, 0.1, 4000); let ster = kamera(wlasna, renderer.domElement);
const rozmiar = () => { const w = innerWidth, h = innerHeight, dpr = zrzut ? devicePixelRatio : Math.min(devicePixelRatio, quality === 'phone' ? 1.5 : 2); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); ster.rozmiar(w, h); stan.akt?.resize?.(w, h, dpr); };
// &kam=x,y,z,cx,cy,cz,fov,przes nadpisuje kadr (szukanie ujęć i oględziny bryły)
const km = par.get('kam')?.split(',').map(Number), wlasnyKadr = km && { poz: km.slice(0, 3), cel: km.slice(3, 6), fov: km[6] ?? 50, przes: km[7] ?? 0 };
const ustawKadr = (k, plynnie) => { stan.k = k; ster.ustaw(wlasnyKadr ?? kadr(stan.akt?.views, k, innerWidth, innerHeight), { plynnie }); if (!czysty) ui(); };

async function wlacz(id) {
  const nr = ++stan.praca; stan.akt?.dispose?.(); stan.akt = null; renderer.setRenderTarget(null); renderer.info.reset(); stan.w = id;
  const def = warianty.find((v) => v.id === id), start = performance.now(), nowy = await def.create({ THREE, renderer, plac, ornament, mega, views: VIEWS, quality });
  if (nr !== stan.praca) { nowy.dispose?.(); return; }
  stan.akt = nowy; if (nowy.camera && nowy.camera !== ster.cam) ster = Object.assign(kamera(nowy.camera, renderer.domElement), { cam: nowy.camera });
  rozmiar(); ustawKadr(stan.k, false); stan.budowa = Math.round(performance.now() - start);
}
const kam = () => stan.akt.camera ?? wlasna;
function rysuj(dt, t) { ster.klatka(dt, t); stan.akt.update?.(dt, t, kam()); const s = { w: innerWidth, h: innerHeight, width: innerWidth, height: innerHeight, dpr: renderer.getPixelRatio() }; if (stan.akt.render) stan.akt.render(kam(), s); else renderer.render(stan.akt.scene, kam()); }

function ui() {
  let u = document.getElementById('ui'); if (!u) { u = document.createElement('nav'); u.id = 'ui'; document.body.append(u); const s = document.createElement('style'); s.textContent = '#ui{position:fixed;left:0;right:0;bottom:0;padding:12px max(12px,env(safe-area-inset-left)) calc(12px + env(safe-area-inset-bottom));display:flex;gap:18px;justify-content:space-between;flex-wrap:wrap;font:500 14px/1 system-ui,sans-serif;pointer-events:none}#ui div{display:flex;gap:4px;flex-wrap:wrap}#ui button{pointer-events:auto;all:unset;pointer-events:auto;cursor:pointer;padding:10px 12px;color:#fff;background:#0009;border-radius:3px}#ui button[aria-pressed=true]{background:#fff;color:#111}#ui button:focus-visible{outline:2px solid #fff;outline-offset:2px}'; document.head.append(s); }
  u.replaceChildren(...[[warianty.map((v) => [v.id, v.nazwa]), stan.w, (id) => { wlacz(id); ui(); }], [Object.entries(VIEWS).map(([k, v]) => [k, v.nazwa]), stan.k, (k) => ustawKadr(k, true)]].map(([l, a, f]) => { const d = document.createElement('div'); d.append(...l.map(([id, n]) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', String(id === a)); b.onclick = () => f(id); return b; })); return d; }));
}

(async () => {
  try {
    await wlacz(stan.w); addEventListener('resize', () => { rozmiar(); ustawKadr(stan.k, false); });
    if (zrzut) { const t = +(par.get('t') ?? 3); for (let i = 3; i >= 0; i--) rysuj(1 / 30, t - i / 30); renderer.getContext().finish(); const c = wlasna.position; window.info = { trojkaty: renderer.info.render.triangles, wywolania: renderer.info.render.calls, budowa: stan.budowa, kamera: [c.x, c.y, c.z].map((x) => +x.toFixed(1)) }; requestAnimationFrame(() => { window.gotowe = true; }); return; }
    let p = performance.now(); const T0 = +(par.get('t') ?? 0) * 1000 - p; const petla = (n) => { requestAnimationFrame(petla); if (!stan.akt) return; const dt = Math.min(0.05, (n - p) / 1000); p = n; rysuj(dt, (n + T0) / 1000); window.gotowe = true; }; requestAnimationFrame(petla);
  } catch (e) { console.error(e); window.blad = e.stack ?? String(e); }
})();
