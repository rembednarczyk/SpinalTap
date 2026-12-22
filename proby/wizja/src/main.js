// Strona dla użytkownika: wizje na żywo na całym ekranie, pasek na dole, gotowy obraz kadru zawsze pod ręką.
// Kod wizji (wizja-<id>.js) wczytuje się dopiero przy jej wyborze i korzysta z three i kitu z tego pliku.
// Adres: #<wizja>-<kadr>, np. #plakat-dachy. Do testów: ?stala=1 wyłącza dopasowanie jakości i rysuje tylko po działaniu użytkownika, ?q=high|phone wymusza jakość.
import * as THREE from 'three';
import kit from 'wizja:kit';
import WIZJE from 'wizja:lista';
import { KADRY } from './strona/wizje.js';
import * as plac from './kit/plac.js';
import * as ornament from './kit/ornament.js';
import * as mega from './kit/mega.js';
import { VIEWS, kadr, kamera } from './kit/scene.js';

const moduly = (globalThis.WIZJA = { THREE, kit, wizje: {} }).wizje;
const $ = (id) => document.getElementById(id), par = new URLSearchParams(location.search), spokojnie = matchMedia('(prefers-reduced-motion: reduce)');
const el = { scena: $('scena'), obraz: $('obraz'), stan: $('stan'), wizje: $('wizje'), kadry: $('kadry'), opis: $('opis'), dzis: $('dzis'), pokaz: $('pokaz'), pasek: $('pasek') };
const czekaj = (ms) => new Promise((ok) => setTimeout(ok, ms)), klatka = () => new Promise((ok) => requestAnimationFrame(ok));
const telefon = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1100;

const s = {
  w: WIZJE[0].id, k: 'mega', dzis: false, // co wybrano
  akt: null, id: null, buduje: false, jakosc: par.get('q') ?? (telefon ? 'phone' : 'high'), // co stoi na scenie
  skala: 1, klatek: 0, pomiar: 0, ostatnia: 0, t: 3, spi: par.has('stala'), bezSceny: false, przejscie: 0, wskazowka: false,
};
window.stanStrony = s;

// ---------- pasek ----------
const wizja = (id) => WIZJE.find((w) => w.id === id);
const przycisk = (napis, akcja) => { const b = document.createElement('button'), n = document.createElement('span'); b.type = 'button'; n.textContent = napis; b.append(n); b.onclick = akcja; return b; };
for (const [i, w] of WIZJE.entries()) { const b = przycisk(w.nazwa, () => wybierz(w.id, s.k)); b.dataset.id = w.id; b.title = `Klawisz ${i + 1}`; el.wizje.append(b); }
for (const [id, nazwa] of KADRY) { const b = przycisk(nazwa, () => wybierz(s.w, id)); b.dataset.id = id; el.kadry.append(b); }

document.body.classList.toggle('duzo', WIZJE.length > 3);

function pasek() {
  const w = wizja(s.w), st = document.documentElement.style;
  for (const [n, k] of [['--tlo', 'tlo'], ['--tekst', 'tekst'], ['--znak', 'znak'], ['--na-znaku', 'naZnaku']]) st.setProperty(n, w[k]);
  el.opis.textContent = w.opis.replace(/(?<=\s)(\p{L}) /gu, '$1\u00a0'); // jednoliterowe słowo nie zostaje na końcu wiersza
  el.dzis.hidden = !w.dzis; el.dzis.setAttribute('aria-pressed', String(s.dzis));
  for (const [g, id] of [[el.wizje, s.w], [el.kadry, s.k]]) for (const b of g.children) b.setAttribute('aria-pressed', String(b.dataset.id === id));
  el.obraz.alt = `${w.nazwa}, kadr ${KADRY.find(([k]) => k === s.k)[1]}. ${w.opis}`;
}
function ukryjPasek(tak) { document.body.classList.toggle('bez', tak); el.pasek.hidden = tak; el.pokaz.hidden = !tak; (tak ? el.pokaz : $('ukryj')).focus({ preventScroll: true }); if (innerWidth / innerHeight < 0.5625) { s.akt?.ster.ustaw(ujecie(), { plynnie: !spokojnie.matches }); obudz(); } }
$('ukryj').onclick = () => ukryjPasek(true); el.pokaz.onclick = () => ukryjPasek(false);
el.dzis.onclick = () => { s.dzis = !s.dzis; pasek(); przejdz(); };

function powiedz(tekst, { praca = false, przycisk: p = null } = {}) {
  el.stan.hidden = !tekst; if (!tekst) return; const n = document.createElement('span'); n.textContent = tekst;
  el.stan.replaceChildren(...(praca ? [document.createElement('i')] : []), n, ...(p ? [p] : []));
}

// ---------- gotowy obraz kadru ----------
const pion = () => innerHeight > innerWidth;
const adresObrazu = () => (s.dzis ? `obrazy/dzis-${s.k}.webp` : `obrazy/${s.w}-${s.k}${pion() ? '-pion' : ''}.webp`);
/** Pokazuje obraz wybranego kadru; poprzedni zostaje na ekranie, dopóki nowy się nie wczyta. */
async function pokazObraz() {
  const a = adresObrazu();
  if (!el.obraz.src.endsWith(a)) { const n = new Image(); n.src = a; await n.decode().catch(() => {}); if (a !== adresObrazu()) return; el.obraz.src = a; await el.obraz.decode?.().catch(() => {}); }
  if (el.obraz.classList.contains('schowany')) { el.obraz.classList.remove('schowany'); await czekaj(spokojnie.matches ? 60 : 360); }
}
const schowajObraz = () => el.obraz.classList.add('schowany');

// ---------- wybór ----------
function wybierz(w, k) {
  if (!wizja(w) || !KADRY.some(([id]) => id === k)) return;
  if (w === s.w && k === s.k && !s.dzis) { s.akt?.ster.ustaw(ujecie(), { plynnie: !spokojnie.matches }); obudz(); return; }
  s.w = w; s.k = k; s.dzis = false; pasek(); try { history.replaceState(null, '', `#${w}-${k}`); } catch { /* adres zostaje bez zmian */ }
  przejdz();
}
/** Każda zmiana idzie przez gotowy obraz: kamera przeskakuje pod nim, a nie leci przez ściany. */
async function przejdz() {
  const nr = ++s.przejscie; await pokazObraz(); if (nr !== s.przejscie || s.dzis || s.bezSceny) { if (s.bezSceny) await pokazObraz(); return; }
  if (s.id !== s.w) { buduj(); return; }
  s.akt.ster.ustaw(ujecie()); await odslon(nr);
}
async function odslon(nr) { obudz(); s.klatek = -3; for (let i = 0; i < 3; i++) await klatka(); if (nr === s.przejscie && s.id === s.w && !s.dzis) schowajObraz(); }

// ---------- kamera ----------
/** Na ekranie węższym niż 9:16 kadr trzyma szerokość, a nadwyżka wysokości trafia na dół, pod pasek. */
function ujecie() {
  const v = kadr(s.akt?.def.views, s.k, innerWidth, innerHeight), r = 0.5625 / (innerWidth / innerHeight); if (r <= 1) return v;
  const p = v.przes ?? 0, f = 2 * Math.atan(Math.tan(v.fov * Math.PI / 360) * r) * 180 / Math.PI;
  return { ...v, fov: f, przes: document.body.classList.contains('bez') ? p / r : (2 * p + 1 - r) / (2 * r) };
}
function rozmiar() {
  const a = s.akt; if (!a) return; const w = innerWidth, h = innerHeight, gora = s.jakosc === 'phone' ? 1.5 : 2;
  const dpr = Math.min(devicePixelRatio, gora, Math.sqrt(3.7e6 / (w * h))) * s.skala;
  a.renderer.setPixelRatio(dpr); a.renderer.setSize(w, h, false); a.ster.rozmiar(w, h); a.def.resize?.(w, h, dpr); a.ster.ustaw(ujecie()); s.klatek = -3; obudz();
}

// ---------- scena ----------
const skrypt = (adres) => new Promise((ok, zle) => { const n = document.createElement('script'); n.src = adres; n.onload = ok; n.onerror = () => { n.remove(); zle(new Error(`nie wczytano ${adres}`)); }; document.head.append(n); });

let webgl = null; const maWebgl = () => (webgl ??= (() => { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; })());

/** Zwalnia wizję razem z jej kontekstem WebGL, więc cała pamięć karty wraca od razu. */
function zwolnij() {
  const a = s.akt; if (!a) return; s.akt = s.id = null; const c = a.renderer.domElement; c.removeEventListener('webglcontextlost', zgubiony);
  try { a.def.dispose?.(); } catch (e) { console.warn('zwalnianie', e); }
  a.renderer.dispose(); if (!a.renderer.getContext().isContextLost()) a.renderer.forceContextLoss(); c.width = c.height = 1; c.remove();
}

async function buduj() {
  if (s.buduje) return; s.buduje = true; let rob = null;
  try {
    while (s.id !== s.w && !s.bezSceny) {
      const id = s.w, w = wizja(id); powiedz('Gotowy obraz. Scena 3D się buduje, to potrwa chwilę.', { praca: true });
      if (!moduly[id]) await skrypt(`wizja-${id}.js`);
      zwolnij(); await klatka(); await klatka(); if (id !== s.w) continue;
      let renderer; rob = null; try { if (!maWebgl()) throw 0; renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { s.bezSceny = true; powiedz('Ta przeglądarka nie uruchomiła grafiki 3D (WebGL 2). Oglądasz gotowe obrazy.'); return; }
      const c = renderer.domElement; c.addEventListener('webglcontextlost', zgubiony); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${w.nazwa}: ${w.opis}`);
      const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 4000), nowy = { renderer, cam, ster: kamera(cam, c), def: null };
      for (const z of ['pointerdown', 'pointermove', 'wheel']) c.addEventListener(z, () => { obudz(); if (z !== 'pointermove' && s.wskazowka) koniecWskazowki(); }, { passive: true });
      rob = renderer; nowy.def = await moduly[id].create({ THREE, renderer, plac, ornament, mega, views: VIEWS, quality: s.jakosc });
      rob = null; s.akt = nowy; s.id = id; el.scena.append(c); s.t = 3; s.pomiar = 0; rozmiar();
      if (id !== s.w) continue; // w czasie budowy wybrano inną
      rysuj(0); await klatka(); await pokazObraz(); if (id !== s.w) continue;
      await odslon(s.przejscie); powiedz(''); wskazowka();
    }
  } catch (e) { console.error(e); zwolnij(); rob?.dispose(); rob?.forceContextLoss(); powiedz('Scena 3D się nie zbudowała. Oglądasz gotowy obraz.', { przycisk: przycisk('Spróbuj ponownie', () => { powiedz(''); buduj(); }) }); }
  finally { s.buduje = false; }
}
function zgubiony(e) { e.preventDefault(); if (s.buduje) return; s.akt.renderer.domElement.removeEventListener('webglcontextlost', zgubiony); zwolnij(); pokazObraz(); powiedz('Urządzenie zwolniło pamięć grafiki. Oglądasz gotowy obraz.', { przycisk: przycisk('Włącz scenę 3D', () => { powiedz(''); buduj(); }) }); }

function wskazowka() { if (s.wskazowka !== false) return; s.wskazowka = 1; powiedz(telefon ? 'Przeciągnij palcem, żeby się rozejrzeć.' : `Przeciągnij, żeby się rozejrzeć. Klawisze 1–${WIZJE.length} i strzałki zmieniają wizję i kadr.`); setTimeout(koniecWskazowki, 7000); }
function koniecWskazowki() { if (s.wskazowka !== 1) return; s.wskazowka = null; if (!s.buduje) powiedz(''); }

// ---------- pętla ----------
function rysuj(dt) {
  const a = s.akt; s.t += dt; a.ster.klatka(dt, spokojnie.matches ? 3 : s.t); a.def.update?.(dt, s.t, a.cam);
  const r = { w: innerWidth, h: innerHeight, width: innerWidth, height: innerHeight, dpr: a.renderer.getPixelRatio() };
  if (a.def.render) a.def.render(a.cam, r); else a.renderer.render(a.def.scene, a.cam);
}
let aktywnosc = 0; const obudz = () => { aktywnosc = performance.now(); };

/** Za wolno: najpierw mniej pikseli, potem lżejsza wersja sceny, na końcu ruch tylko wtedy, gdy ktoś kręci kamerą. */
function dopasuj(n) {
  if (par.get('stala')) return; if (++s.klatek <= 0) { s.pomiar = n; return; }
  const ile = n - s.pomiar; if (s.klatek < 8 || ile < 1600) return; const sr = ile / s.klatek; s.klatek = 0; s.pomiar = n;
  if (sr < 42) return; if (s.skala > 0.6) { s.skala = Math.max(0.55, s.skala * (sr > 90 ? 0.6 : 0.8)); przeskaluj(); return; }
  if (sr > 60 && s.jakosc === 'high') { s.jakosc = 'phone'; s.skala = 0.8; s.id = null; pokazObraz().then(buduj); return; }
  if (sr > 260) s.spi = true;
}
function przeskaluj() { const a = s.akt, d = Math.min(devicePixelRatio, s.jakosc === 'phone' ? 1.5 : 2, Math.sqrt(3.7e6 / (innerWidth * innerHeight))) * s.skala; a.renderer.setPixelRatio(d); a.renderer.setSize(innerWidth, innerHeight, false); a.def.resize?.(innerWidth, innerHeight, d); s.klatek = -3; }

requestAnimationFrame(function petla(n) {
  requestAnimationFrame(petla); const dt = Math.min(0.05, (n - s.ostatnia) / 1000); s.ostatnia = n;
  if (!s.akt || s.id !== s.w || document.hidden || (s.dzis && !el.obraz.classList.contains('schowany')) || (s.spi && performance.now() - aktywnosc > 2500)) { s.klatek = -3; return; }
  try { rysuj(dt); } catch (e) { console.error(e); zwolnij(); pokazObraz(); powiedz('Scena 3D się zatrzymała. Oglądasz gotowy obraz.'); return; }
  dopasuj(n);
});

// ---------- klawisze, okno, start ----------
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const nr = +e.key - 1, krok = (l, x, d) => l[(l.indexOf(x) + d + l.length) % l.length], ids = WIZJE.map((w) => w.id), ks = KADRY.map(([k]) => k);
  if (WIZJE[nr]) wybierz(ids[nr], s.k); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') wybierz(s.w, krok(ks, s.k, e.key === 'ArrowRight' ? 1 : -1));
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') wybierz(krok(ids, s.w, e.key === 'ArrowDown' ? 1 : -1), s.k); else if (e.key.toLowerCase() === 'h') ukryjPasek(!el.pasek.hidden); else return; e.preventDefault();
});
let czekaRozmiar = 0; addEventListener('resize', () => { clearTimeout(czekaRozmiar); czekaRozmiar = setTimeout(() => { rozmiar(); if (!el.obraz.classList.contains('schowany')) pokazObraz(); }, 120); });
const zAdresu = () => { const m = /^#([a-z-]+?)-(mega|zdobienia|prog|dachy)$/.exec(location.hash); return m && wizja(m[1]) ? [m[1], m[2]] : null; };
addEventListener('hashchange', () => { const a = zAdresu(); if (a && (a[0] !== s.w || a[1] !== s.k)) wybierz(...a); });
[s.w, s.k] = zAdresu() ?? [s.w, s.k]; pasek(); pokazObraz();
requestAnimationFrame(() => setTimeout(buduj, 60));
