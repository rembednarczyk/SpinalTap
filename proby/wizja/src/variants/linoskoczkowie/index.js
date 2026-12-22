// Wariant 3: LINOSKOCZKOWIE. Miasto wisi na linach. Głęboka noc po ulewie, pełnia, bursztyn żarnika.
import { fabryka, tekstury } from './gl.js';
import { materialy, wymiarySzyb } from './materialy.js';
import { objetosc } from './swiatlo.js';
import { niebo, otoczenie } from './niebo.js';
import { post } from './post.js';
import { rozwies } from './liny.js';
import { zdobienia } from './zdobienia.js';
import { megabudowla } from './mega.js';
import { ryba } from './ryba.js';
import { czcionki } from './litery.js';
import { VIEWS, kadr, kamera } from '../../kit/scene.js';

export default {
  id: 'linoskoczkowie', nazwa: 'Linoskoczkowie',
  async create({ THREE, renderer, plac, ornament: O, mega: M, quality }) {
    const hi = quality === 'high', par = new URLSearchParams(location.search), bez = (k) => par.get(`bez${k}`) === '1';
    const T0 = performance.now(), czas = (n) => par.get('miary') && console.log(n, Math.round(performance.now() - T0));
    const oddech = () => new Promise((ok) => setTimeout(ok)); // między etapami budowy przeglądarka dostaje chwilę na ekran ładowania
    if (document.readyState !== 'complete') await new Promise((ok) => addEventListener('load', () => setTimeout(ok), { once: true })); // budowa blokuje wątek, najpierw niech strona skończy ładowanie
    await czcionki();
    const scene = new THREE.Scene(), p = plac.buildPlac(THREE, { jakosc: quality, liscie: 0.5 }); czas('plac');
    if (par.get('miary')) window.plac = p;
    const AZ = 21 * Math.PI / 180, EL = 37 * Math.PI / 180, ks = new THREE.Vector3(Math.cos(EL) * Math.cos(AZ), Math.sin(EL), Math.cos(EL) * Math.sin(AZ));
    // światło kładzie się na elewacjach z boku bardziej niż wynika z tarczy (kinowe oszustwo): rzeźba stiuków wychodzi z cienia
    const A2 = 47 * Math.PI / 180, E2 = 39 * Math.PI / 180, kl = new THREE.Vector3(Math.cos(E2) * Math.cos(A2), Math.sin(E2), Math.cos(E2) * Math.sin(A2));
    const siecK = O.siecKafel({ wzor: ['gwiazda', 'serca', 'kolo', 'owal'], modul: 1.15 }), ts = O.teksturySieci(siecK, { rozmiar: 1024 }), siecT = ts.dane; siecT.generateMipmaps = true; siecT.minFilter = THREE.LinearMipmapLinearFilter; siecT.anisotropy = 8; siecT.needsUpdate = true; ts.normalna?.dispose?.();
    const T = tekstury(renderer, siecT, hi ? 1024 : 512);
    const pust = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); pust.needsUpdate = true;
    const U = { ...T.U, uCzas: { value: 0 }, uKsiezyc: { value: ks }, tSw: { value: pust }, tSwK: { value: pust }, uSwMin: { value: new THREE.Vector3() }, uSwRoz: { value: new THREE.Vector3(1, 1, 1) }, uBursztyn: { value: new THREE.Color(0.27, 0.133, 0.053) }, uSiecM: { value: new THREE.Vector2((ts.szerokoscM ?? 2.3) * 1.6, (ts.wysokoscM ?? ts.szerokoscM ?? 2.3) * 1.6) }, tLitery: { value: null } };
    const Mt = fabryka(U), mat = materialy(Mt, U); czas('tekstury'); await oddech();
    const env = otoczenie(renderer, U); scene.environment = env.texture; scene.environmentIntensity = 0.82;

    for (const g of Object.values(p.grupy)) if (g.szyba) wymiarySzyb(g.szyba);
    const ROLE = { opaska: 'gzyms', attyka: 'gzyms', oscieze: 'gzyms', pole: 'gzyms', zebra: 'stal', glowne: 'gzyms' };
    const Z = {}; // role szyldów i pomijane: wnętrza liczy szyba
    const REF = 'vec3 lb = vec3(449., 0., 91.) - wp; float db = length(lb); emis += alb * vec3(1.,.58,.25) * (max(dot(N, lb / db), 0.) * 1500. / (260. + db * db) * smoothstep(60., 20., db));'; // reflektory na placu przed Bramą Krakowską
    const matB = materialy((k, o) => Mt(k + REF, { ...o, nazwa: `${o.nazwa}B` }), U); for (const k of ['szyba', 'tarcza', 'plyty', 'grunt']) matB[k] = mat[k];
    const daj = (r, gr) => (r === 'wnetrze' || r === 'sprzety' || r === 'szyld' ? null : (gr === 'brama' ? matB : mat)[r] ?? (gr === 'brama' ? matB : mat)[ROLE[r]] ?? (Z[r] = 1, mat.gzyms));
    const miasto = p.siatki(daj); scene.add(miasto); if (par.get('miary')) console.log('role bez materiału', Object.keys(Z).join(' ')); czas('siatki'); await oddech();

    const ctx = { THREE, O, M, plac, p, mat, Mt, U, hi, quality, scene, lampy: [], par };
    const mg = bez('mega') ? null : megabudowla(ctx); czas('mega'); await oddech();
    const rb = ctx.ryba = bez('ryba') ? null : ryba(ctx); czas('ryba'); await oddech();
    const li = rozwies(ctx); czas('liny'); await oddech();
    const zd = bez('zdob') ? null : zdobienia(ctx); czas('zdobienia'); await oddech();
    for (const s of p.swiatla) ctx.lampy.push({ p: s, i: 5.2, r: 14 });
    const ob = objetosc(p, ctx.lampy, hi ? {} : { krok: 1.35 }); U.tSw.value = ob.tSw; U.tSwK.value = ob.tSwK; U.uSwMin.value.copy(ob.min); U.uSwRoz.value.copy(ob.roz); czas(`objętość, lamp ${ctx.lampy.length}`);

    const nb = niebo(U); scene.add(nb);
    const MOC = 4.7, sl = new THREE.DirectionalLight('#c9dcda', MOC); sl.castShadow = true; sl.shadow.mapSize.set(hi ? 4096 : 2048, hi ? 4096 : 2048); sl.shadow.bias = -0.0005; sl.shadow.normalBias = 0.04; sl.shadow.autoUpdate = false; scene.add(sl, sl.target);
    // światło żyrandola na dachach: szerokie, ciepłe, z góry, bez cienia
    const zy = new THREE.DirectionalLight('#ffb066', 0.9); zy.position.set(300, 330, -10); scene.add(zy);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
    const po = post(renderer, U, { quality, ksiezycSwiatlo: sl });
    let cien = null; const V = new THREE.Vector3(), pr = new THREE.Vector2();
    const cienDla = (cam) => { cam.getWorldDirection(V); const dal = cam.position.y > 15, r = dal ? 150 : 78, c = [Math.round((cam.position.x + V.x * r * 0.72) / 24) * 24, Math.round((cam.position.z + V.z * r * 0.72) / 24) * 24, r].join(); if (c === cien) return; cien = c; const [x, z] = c.split(',').map(Number); sl.target.position.set(x, 0, z); sl.position.set(x, 0, z).addScaledVector(kl, 240); const k = sl.shadow.camera; k.left = k.bottom = -r; k.right = k.top = r; k.near = 10; k.far = 520; k.updateProjectionMatrix(); sl.shadow.needsUpdate = true; };
    const views = {
      dachy: { poz: [284, 25.6, 82.5], cel: [440, 22.6, 87], fov: 69, przes: 0.25, ruch: [0.8, 0.4, 0.6], pion: { poz: [284, 27, 82.5], cel: [440, 22, 81], fov: 80, przes: 0.2 } },
      zdobienia: { poz: [316.3, 0.9, 82.6], cel: [323.6, 1.9, 72.6], fov: 66, przes: 0.28 },
      prog: { fov: 55, przes: 0.25, pion: { poz: [321.4, 0.8, 73.3], cel: [313.6, 2.4, 93.6], fov: 82, przes: 0.24 } },
      mega: { poz: [345.5, 0.7, 96], cel: [425.5, 11, 98], fov: 58, przes: 0.24, ruch: [0.25, 0.08, 0.2], pion: { poz: [346.6, 0.7, 96.2], cel: [426, 12, 99.6], fov: 76, przes: 0.2 } },
    };
    const DOF = { mega: { ostrosc: 24, przyslona: 0.018, maks: 0.004 }, zdobienia: { ostrosc: 10, przyslona: 0.02, maks: 0.005 }, prog: { ostrosc: 7, przyslona: 0.02, maks: 0.005 }, dachy: { ostrosc: 34, przyslona: 0.035, maks: 0.003 } };
    let dof = DOF.mega;
    const seki = miasto.getObjectByName('seki'); // widziana od deptaka odwraca się i patrzy na elewację kliniki, zawsze pokazujemy plecy
    const api = {
      scene, views,
      update(dt, t, cam) { U.uCzas.value = t; if (cam) { cam.near = 0.3; cam.far = 4000; cam.updateProjectionMatrix(); cienDla(cam); let m = 1e9; for (const k in DOF) { const q = views[k]?.poz ?? null; const w = q ?? { mega: [345.5, 0.7, 96], zdobienia: [316.3, 0.9, 82.6], prog: [322.7, 0.75, 73.3], dachy: [284, 25.6, 82.5] }[k]; const d = Math.hypot(w[0] - cam.position.x, w[1] - cam.position.y, w[2] - cam.position.z); if (d < m) { m = d; dof = DOF[k]; } } } mg?.update(t, cam); li.update(t, cam); zd?.update?.(t); rb?.update(t); if (seki && cam) seki.rotation.y = p.postacie.seki.kat + (cam.position.z > 79 && cam.position.x < 330 ? Math.PI * 0.86 : 0); },
      render(cam) { renderer.getDrawingBufferSize(pr); if (po.R.sc.width !== pr.x || po.R.sc.height !== pr.y) po.resize(pr.x, pr.y); if (bez('post')) { renderer.setRenderTarget(null); renderer.render(scene, cam); } else po.rysuj(scene, cam, bez('dof') ? null : dof); },
      resize() {},
      dispose() { renderer.shadowMap.enabled = false; po.dispose(); T.dispose(); env.dispose(); ob.tSw.dispose(); ob.tSwK.dispose(); scene.traverse((o) => { o.geometry?.dispose(); }); for (const m of Object.values(mat)) m.dispose(); sl.shadow.map?.dispose(); },
    };
    if (par.get('miary')) { // pracownia: strojenie na żywo i zrzuty z jednej strony (narzedzia/pracownia.mjs)
      const c0 = new THREE.PerspectiveCamera(50, 1, 0.3, 4000), st = kamera(c0, null);
      window.lin = { THREE, O, M, scene, U, p, mat, sl, zy, po, renderer, views, DOF, api, cam: c0, licznik: null, zrzut(q) {
        const w = +(q.w ?? 640), h = +(q.h ?? 360), t = +(q.t ?? 3), km = q.kam?.split(',').map(Number), v = km ? { poz: km.slice(0, 3), cel: km.slice(3, 6), fov: km[6] ?? 50, przes: km[7] ?? 0 } : kadr(views, q.k ?? 'mega', w, h);
        renderer.setPixelRatio(1); renderer.setSize(w, h, false); st.rozmiar(w, h); st.ustaw(v); renderer.info.autoReset = false; for (let i = 1; i >= 0; i--) { st.klatka(1 / 30, t - i / 30); api.update(1 / 30, t - i / 30, c0); } renderer.info.reset(); api.render(c0); renderer.getContext().finish(); this.licznik = { trojkaty: renderer.info.render.triangles, wywolania: renderer.info.render.calls }; return renderer.domElement.toDataURL('image/png'); } };
      void VIEWS;
    }
    return api;
  },
};
