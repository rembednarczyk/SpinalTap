// Wariant 2: PLAKAT, „Miasto wycięte nożyczkami”. Scena liczy tylko krycie pięciu farb, kolor powstaje w druku (druk.js).
import { K, teksturaSzumu } from './farby.js';
import { fabryka, Slonce } from './material.js';
import { druk } from './druk.js';
import { Arkusz } from './arkusz.js';
import { FASADY, RESZTA, KREDA, szyld, okna } from './rysunki.js';
import { koziol } from './koziol.js';
import { zycie } from './zycie.js';
import { tektura } from './tektura.js';
import { WIDOKI } from './widoki.js';
import { kadr } from '../../kit/scene.js';

export default {
  id: 'plakat', nazwa: 'Plakat',
  async create({ THREE, renderer, plac, ornament, quality }) {
    const tel = quality === 'phone', par = new URLSearchParams(location.search), scene = new THREE.Scene(), tSzum = teksturaSzumu(), smieci = [];
    const oddech = () => new Promise((r) => setTimeout(r, 0)), T0 = performance.now(), czas = (n) => { if (par.get('czas')) console.log(n, Math.round(performance.now() - T0)); }; await oddech();
    const p = plac.buildPlac(THREE, { jakosc: quality, liscie: 0.55 }), S = new THREE.Vector3(-0.60, 0.66, 0.45).normalize(), O = new THREE.Vector3(-0.52, 0.58, -0.63).normalize();

    // --- arkusze: fasady, szyldy z oknami i kredą ---
    const nf = Object.keys(FASADY).map(Number), aF = new Arkusz(2048, 4096, tel ? 0.5 : 1), M = 47;
    for (const [n, q] of Object.entries(FASADY).sort((a, b) => b[1].wys - a[1].wys)) aF.dodaj(n, q.szer * M, q.wys * M, (c, f) => { c.scale(M, -M); c.translate(0, -q.wys); q.rys(c, f, q.szer, q.wys); });
    const aS = new Arkusz(2048, 2048, tel ? 0.5 : 1); aS.dodaj('okna', 64 * 6 * 2.2, 92 * 6 * 2.2, (c, f) => { c.scale(2.2, 2.2); okna(c, f); });
    for (const [n, [w, h, f]] of Object.entries(KREDA)) aS.dodaj(n, w * 95, h * 95, f);
    // napis omija konsole balkonów: litery stają na najdłuższym niezasłoniętym odcinku szyldu
    const wolne = (s) => { const e = p.elewacje.find((q) => q.budynek === s.budynek && q.szyldy.some((z) => z.nazwa === s.nazwa && z.typ === s.typ)); if (!e || s.typ === 'wysiegnik' || s.w > 0.5) return [0, 1]; const a = s.u - s.szer / 2, b = a + s.szer; let od = a, naj = [a, a]; for (const [l, r] of [...e.kotwice.filter((q) => q.typ === 'balkon' && Math.abs(q.v - s.v) < 1.2 && q.u + q.szer / 2 > a && q.u - q.szer / 2 < b).map((q) => [q.u - q.szer / 2, q.u + q.szer / 2]).sort((x, y) => x[0] - y[0]), [b, b]]) { if (l - od > naj[1] - naj[0]) naj = [od, l]; od = Math.max(od, r); } return [(naj[0] - a) / s.szer, (naj[1] - a) / s.szer]; };
    const szy = [...new Map(p.szyldy.map((s) => [s.id, s])).values()].sort((a, b) => (b.typ === 'wysiegnik') - (a.typ === 'wysiegnik')); for (const s of szy) { const k = Math.min(s.typ === 'wysiegnik' ? 105 : 190, 1000 / s.szer); aS.dodaj('s' + s.id, s.szer * k, s.wys * k, szyld(s, wolne(s))); }
    czas('plac'); await oddech(); const tF = aF.gotowe(), tS = aS.gotowe();

    // --- farby budynków ---
    const bw = 512, bd = new Uint8Array(bw * 8 * 4), wpisz = (n, slot, k, i = 0) => { const a = (slot * 2 * bw + n) * 4, b = ((slot * 2 + 1) * bw + n) * 4; for (let e = 0; e < 4; e++) bd[a + e] = k[e] * 255; bd[b] = k[4] * 255; bd[b + 1] = i; };
    const dachy = ['cynober', 'tusz', 'butelka', 'rdza', 'grafit', 'cynober', 'sliwka'], nadb = ['blekit', 'musztarda', 'papier', 'cynober', 'blekit'];
    for (let n = 0; n < bw; n++) { const h = plac.losuj(n * 977 + 5), q = FASADY[n], r = RESZTA[Math.floor(h() * RESZTA.length)]; wpisz(n, 0, K[q?.sciana ?? r[0]], q ? nf.indexOf(n) + 1 : 0); wpisz(n, 1, K[q?.detal ?? r[1]]); wpisz(n, 2, K[q?.dach ?? dachy[Math.floor(h() * dachy.length)]]); wpisz(n, 3, K[q?.nad ?? nadb[Math.floor(h() * nadb.length)]]); }
    const tBud = new THREE.DataTexture(bd, bw, 8, THREE.RGBAFormat); tBud.needsUpdate = true;
    const v4 = (a) => new THREE.Vector4(...a), szA = [], szB = [], szU = []; for (const n of nf) { const e = p.budynek(n)?.elewacje.find((x) => x.glowna), a = e?.punkt(0, 0, 0) ?? { x: 0, z: 0 }, b = e?.punkt(e.szer, 0, 0) ?? { x: 1, z: 0 }, G = (v, i) => (Array.isArray(v) ? v[i] : [v.x, v.y, v.z][i]), l = Math.hypot(G(b, 0) - G(a, 0), G(b, 2) - G(a, 2)) || 1; szA.push(v4([G(a, 0), G(a, 2), (G(b, 0) - G(a, 0)) / l, (G(b, 2) - G(a, 2)) / l])); szB.push(v4([G(a, 1) ?? 0, e ? e.szer : 0.001, FASADY[n].wys, 0])); szU.push(v4(aF.uv(String(n)))); }
    const zA = [], zB = [], zU = []; for (const [n, x, z, kat] of [['klasy', 317.8, 80.6, 1.35], ['koziol', 347.6, 92.4, 1.45]]) { zA.push(v4([x, z, Math.cos(kat), Math.sin(kat)])); zB.push(v4([KREDA[n][0] * 0.62, KREDA[n][1] * 0.62, 0, 0])); zU.push(v4(aS.uv(n))); }
    const wsp = { tSzum: { value: tSzum }, tBud: { value: tBud }, tC0: { value: null }, tC1: { value: null }, tC2: { value: null }, uC0: { value: new THREE.Matrix4() }, uC1: { value: new THREE.Matrix4() }, uC2: { value: new THREE.Matrix4() }, uS: { value: S }, uO: { value: O }, tO0: { value: null }, tO1: { value: null }, uO0: { value: new THREE.Matrix4() }, uO1: { value: new THREE.Matrix4() }, uT: { value: 0 }, uSztA: { value: szA }, uSztB: { value: szB }, uSztU: { value: szU }, uSzyld: { value: Array.from({ length: 24 }, (_, i) => v4(aS.pola.has('s' + i) ? aS.uv('s' + i) : [0, 0, 0, 0])) }, uOkna: { value: v4(aS.uv('okna')) }, uZiemA: { value: zA }, uZiemB: { value: zB }, uZiemU: { value: zU } };
    const fab = fabryka({ wspolne: wsp, szt: nf.length, ziem: zA.length }), mat = (o) => { const m = fab(o); smieci.push(m); return m; };

    // --- role miasta ---
    const jed = (k, o) => mat({ k: K[k], ...o }), scM = mat({ tryb: 'bud', slot: 0, mal: 1, arkusz: tF }), deM = mat({ tryb: 'bud', slot: 1, faktura: 0.5 }), deF = mat({ tryb: 'bud', slot: 1, mal: 1, arkusz: tF, faktura: 0.4 }), boM = mat({ tryb: 'bud', slot: 0, mal: 1, arkusz: tF, faktura: 0.6 }), da = mat({ tryb: 'bud', slot: 2, faktura: 1.4 }), na = mat({ tryb: 'bud', slot: 3 }), szy1 = mat({ tryb: 'szyba', arkusz: tS }), zie = mat({ tryb: 'ziemia', arkusz: tS, faktura: 0.5 });
    const pap = jed('papier'), tus = jed('tusz', { faktura: 0.3 }), cyn = jed('cynober'), mus = jed('musztarda'), but = jed('butelka'), ble = jed('blekit'), sza = jed('szary');
    const R = { domyslny: pap, tynk: scM, cegla: scM, bonie: boM, attyka: boM, pole: boM, pilaster: boM, opaska: deM, gzyms: deM, kamien: deM, oscieze: deM, stolarka: pap, cokol: jed('grafit'), szyba: szy1, szyld: mat({ tryb: 'szyld', arkusz: tS }), szyldRama: tus, kute: tus, zeliwo: tus, stal: tus, krata: tus, szczelina: sza, metal: tus, wnetrze: tus, zendrowka: tus, sprzety: mus, drzwi: cyn, dach: da, blacha: da, komin: jed('rdza'), ceramika: cyn, rynna: ble, nadbudowa: na, pomost: sza, zbiornik: cyn, zielen: but, miedz: but, zebra: ble, zloto: mus, tarcza: pap, lampa: jed('musztarda', { cien: 0.3 }), grunt: zie, plyty: zie, kostka: sza, drewno: cyn, liscie: jed('musztarda', { dwie: true }), kora: tus,
      skora: jed('roz'), wlosy: tus, kurtka: cyn, akcent: mus, koszula: pap, chrom: ble, spodnie: jed('grafit'), buty: tus, podeszwa: pap, torba: mus, chustka: cyn, sweter: mus, spodnica: but, fartuch: pap, rozgi: tus, sznurek: pap };
    const MALOWANE = new Set(['opaska', 'gzyms', 'kamien', 'oscieze']); // tu malowidło idzie też po sztukaterii, relief niesie samo światło
    const BR = { cegla: cyn, tynk: pap, opaska: pap, kamien: pap, dach: tus, gzyms: pap, cokol: tus, pole: pap, miedz: but, zebra: but };
    const miasto = p.siatki((r, g) => (g === 'brama' && BR[r]) || ((g === 'klinika' || g === 'koi') && MALOWANE.has(r) ? deF : null) || (g === 'brama' && r === 'oscieze' ? tus : null) || (g === 'dal' && r === 'tynk' ? sza : null) || (r in R ? R[r] : pap)); scene.add(miasto); miasto.traverse((o) => { if (o.isMesh && o.castShadow) o.layers.enable(1); });

    // --- megabudowla i życie ---
    czas('arkusze'); await oddech(); const kz = koziol({ quality, mat, K, ornament }); { const s = 0.585; kz.group.scale.setScalar(s); kz.group.position.set(1060, 26, 100); kz.group.rotation.order = 'YXZ'; kz.group.rotation.x = 0.2; kz.group.rotation.y = Math.atan2(320 - 1060, 86 - 100); kz.group.traverse((o) => { if (o.isMesh && o.name !== 'slonce') o.layers.enable(1); }); } if (par.get('bezmega') !== '1') scene.add(kz.group);
    czas('koziol'); await oddech(); const zy = zycie({ p, quality, mat, K, S }); scene.add(zy.group); scene.add(tektura({ p, quality, mat, K, mal: mat({ tryb: 'bud', slot: 0, mal: 1, arkusz: tF, faktura: 0.6 }) }));

    // --- cienie raz, potem już tylko odczyt ---
    czas('zycie'); await oddech(); scene.updateMatrixWorld(true); const sl = new Slonce(renderer, S, tel ? [2048, 1536, 1024, 1536, 1024] : [4096, 3072, 2048, 2560, 2048]); [[new THREE.Vector3(334, 6, 86), 40, 90], [new THREE.Vector3(370, 5, 95), 175, 260], [new THREE.Vector3(960, 330, 110), 640, 900]].forEach(([c, r, g], i) => { const m = sl.mapa(scene, c, r, g, i); wsp['tC' + i].value = m.tex; wsp['uC' + i].value.copy(m.m); }); [[new THREE.Vector3(326, 6, 92), 42, 90], [new THREE.Vector3(370, 5, 95), 150, 260]].forEach(([c, r, g], i) => { const m = sl.mapa(scene, c, r, g, 3 + i, O); wsp['tO' + i].value = m.tex; wsp['uO' + i].value.copy(m.m); });
    czas('cienie'); const dr = druk(renderer, tSzum, quality); dr.koz(new THREE.Vector3(1060, 400, 100)); const spokoj = matchMedia('(prefers-reduced-motion: reduce)').matches; dr.ruch(spokoj ? 0 : 1); renderer.toneMapping = THREE.NoToneMapping; let krok = 0;
    const wynik = {
      scene, views: WIDOKI,
      update(dt, t, cam) { cam.near = 0.25; cam.far = 4200; cam.updateProjectionMatrix(); krok = spokoj ? 0 : Math.floor(t * 8); const tk = krok / 8; wsp.uT.value = tk; kz.update(tk, cam); zy.update(tk, cam); },
      render(cam) { dr.render(scene, cam, S, krok); if (par.get('czas') && !this.log) { this.log = 1; console.log('trójkąty', dr.stat.t, 'rysowania', dr.stat.d); } },
      dispose() { dr.dispose(); sl.dispose(); smieci.forEach((m) => m.dispose()); [tSzum, tBud, tF.a, tF.b, tS.a, tS.b, kz.ark.a, kz.ark.b, zy.tex.a, zy.tex.b].forEach((t) => t.dispose()); scene.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); },
    };
    if (par.get('rob')) window.pl = (w, W, H) => { const k0 = kadr(WIDOKI, 'mega', W, H), v = typeof w === 'string' ? kadr(WIDOKI, w, W, H) : { ...k0, przes: 0, ...w }, c = new THREE.PerspectiveCamera(v.fov, W / H, 0.25, 4200); c.position.set(...v.poz); c.lookAt(...v.cel); if (v.przes) c.setViewOffset(W, H, 0, -v.przes * H, W, H); c.updateMatrixWorld(); wynik.update(0.03, v.t ?? 3, c); wynik.render(c); return { ...dr.stat }; }; // pracownia: kilka ujęć z jednej budowy
    return wynik;
  },
};
