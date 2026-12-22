// POLICHROMIA: „Miasto maluje swoich patronów”. Tempera na tynku, złoto płatkowe, niebieska godzina po deszczu.
import { K, mix } from './paleta.js';
import { faktura } from './faktura.js';
import { warsztat } from './materialy.js';
import { kopula, obloki } from './niebo.js';
import { obraz } from './post.js';
import { czcionki, atlasElewacji, przypnij, atlasSzyldow, atlasNisz } from './pracownia.js';
import { zycie } from './zycie.js';
import { rzezba, wytnij } from './rzezba.js';

/** Kroi ciężkie siatki na odcinki ulicy (wspólne wierzchołki, osobne indeksy), żeby to, co za plecami kamery, odpadło w całości. */
function podziel(THREE, grupa, xs) {
  const l = []; grupa.traverse((o) => { if (o.isMesh && o.geometry.index && o.geometry.index.count > 24000) l.push(o); }); const v = new THREE.Vector3();
  for (const o of l) { const g = o.geometry, p = g.attributes.position, ix = g.index.array, cz = Array.from({ length: xs.length + 1 }, () => []), dx = o.parent === grupa ? 0 : o.parent.position.x; if (o.parent !== grupa) continue; for (let i = 0; i < ix.length; i += 3) { const x = (p.getX(ix[i]) + p.getX(ix[i + 1]) + p.getX(ix[i + 2])) / 3 + dx; let k = 0; while (k < xs.length && x > xs[k]) k++; cz[k].push(ix[i], ix[i + 1], ix[i + 2]); }
    const uz = cz.filter((c) => c.length); if (uz.length < 2) continue; uz.forEach((c) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(new THREE.BufferAttribute(new Uint32Array(c), 1)); const b = new THREE.Box3(); for (const i of c) b.expandByPoint(v.fromBufferAttribute(p, i)); n.boundingBox = b; n.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const s = new THREE.Mesh(n, o.material); s.name = o.name; s.userData = { ...o.userData }; s.renderOrder = o.renderOrder; grupa.add(s); }); grupa.remove(o); }
}

export default {
  id: 'polichromia', nazwa: 'Polichromia',
  async create({ THREE, renderer, plac, ornament: O, mega: M, quality }) {
    const tel = quality === 'phone', q = new URLSearchParams(location.search), scene = new THREE.Scene(), sprz = [], start = performance.now(), log = (s) => q.get('czasy') && console.log(s, Math.round(performance.now() - start));
    await czcionki(); const fakt = faktura(THREE, tel ? 256 : 512), LAMP = tel ? 6 : 10, w = warsztat(THREE, { lamp: LAMP }), { U, mat } = w; U.uFakt.value = fakt; log('faktura');
    const p = plac.buildPlac(THREE, { jakosc: quality, liscie: 0.55 }); log('plac'); { const q = p.postacie.seki.pozycja; q[0] = 313.0; q[2] = 78.3; p.postacie.seki.kat = 1.15; q[1] = p.teren(q[0], q[2]) + 0.005; }
    const id = (e) => p.budynek(e.budynek).id, blisko = new Set(['w67498760', 'w67499278', 'w67499276', 'w67498732', 'w66330638', 'w66264126', 'w67498759', 'r1156579', 'w67499274', 'w66330642']);
    const aK = atlasElewacji(THREE, p, O, { rozm: tel ? 1024 : 2048, waga: () => 200, ktore: (z) => z.id === plac.KLINIKA }), aO = atlasElewacji(THREE, p, O, { rozm: tel ? 1536 : 3072, waga: () => 200, ktore: (z) => z.id === plac.KOI });
    const boki = []; for (const b of p.budynki) if (b.front && b.id !== plac.KLINIKA && b.id !== plac.KOI && b.obrys.some((z) => z[0] > 285 && z[0] < 432)) for (const s of b.sciany) { if (!s.wolna || s.front || s.dlugosc < 1.4 || s.od[1] > 128 || s.od[1] < 55) continue; const U2 = [(s.do[0] - s.od[0]) / s.dlugosc, (s.do[1] - s.od[1]) / s.dlugosc], y0 = Math.min(b.podstawa, p.teren((s.od[0] + s.do[0]) / 2, (s.od[1] + s.do[1]) / 2)), rama = new plac.Rama(s.od, U2, y0, s.dlugosc, b.okap - y0); boki.push({ filar: true, rama, szer: s.dlugosc, wys: b.okap - y0, wysAttyki: 0, budynek: b.numer }); }
    const aF = atlasElewacji(THREE, p, O, { rozm: tel ? 2048 : 4096, waga: (z) => (z.id === 'w67498760' && z.e.glowna ? 110 : z.e.filar ? 44 : blisko.has(z.id) && z.e.glowna ? 72 : blisko.has(z.id) ? 36 : 28), ktore: (z) => z.id !== plac.KLINIKA && z.id !== plac.KOI, boki }); log('elewacje');
    const At = { klinika: aK, koi: aO, front: aF }; for (const g in At) for (const r of g === 'front' ? ['tynk', 'attyka', 'pole', 'cegla'] : ['tynk', 'attyka', 'pole', 'cegla', 'opaska', 'gzyms', 'bonie']) if (p.grupy[g][r]) p.grupy[g][r].userData.plaskie = r === 'tynk', przypnij(THREE, p.grupy[g][r], At[g].lista);
    const sz = atlasSzyldow(THREE, p, ['klinika', 'koi', 'front'].map((g) => p.grupy[g].szyld).filter(Boolean), tel ? 1024 : 2048); log('szyldy');
    const siec = O.teksturySieci(O.siecKafel({ wzor: ['gwiazda', 'serca', 'kolo', 'owal'] }), { rozmiar: 512 }); siec.dane.wrapS = siec.dane.wrapT = THREE.RepeatWrapping;

    // pod płaskorzeźbami znikają balkony, opaski i gzymsiki; mur i okna zostają
    { const el = p.klinika.elewacje[0], ek = p.koi.elewacje.find((e) => e.glowna) ?? p.koi.elewacje[0], bez = (g) => Object.entries(p.grupy[g]).filter(([r]) => !['tynk', 'wnetrze', 'dach'].includes(r)).map(([, g2]) => g2); wytnij(bez('klinika'), el, [[2.0, 7.7, 6.3, 12.9, 0.02, 3]]); wytnij(bez('koi'), ek, [[9.0, 12.4, 7.7, 9.6, 0.02, 3]]); }
    const mw = (g, niszcz) => mat('tynk', { mur: At[g].mur, murM: At[g].murM, niszcz, zgas: g === 'front' ? 0.55 : 0 }), at = (g) => mat('stiuk', { mur: At[g].mur, murM: At[g].murM, sw: -1, kol: K.kosc, kol2: K.ochraJ });
    const R = {
      domyslny: mat('stiuk', { kol: K.koscC, kol2: '#b08a5a' }), kamien: mat('stiuk', { kol: '#d9c39a', kol2: '#c9a368' }), opaska: mat('gzyms', { kol: K.kosc, kol2: '#d8b57c' }), gzyms: mat('gzyms', { kol: '#dcc49a', kol2: '#cfa766' }),
      bonie: mat('stiuk', { kol: '#8c4a30', kol2: '#c49a5c' }), cokol: mat('stiuk', { kol: '#5b4636', kol2: '#4a4a44' }), oscieze: mat('oscieze', { kol: K.cynoberC, kol2: K.lapisC }), cegla: mat('cegla', { kol: '#7c3420', kol2: '#a5532f' }), zendrowka: mat('cegla', { kol: '#3c241c', kol2: '#5c3226' }),
      stolarka: mat('prosty', { kol: '#6a4322', kol2: '#3f2a1a' }), drzwi: mat('prosty', { kol: '#7a2f1c', kol2: '#4c1c12' }), szyba: mat('szyba', { szklo: true, linia: 0 }), wnetrze: mat('wnetrze', { kol: '#a8763c' }), sprzety: mat('prosty', { kol: '#6a3018', kol2: '#3a1c10', sw: 0.35 }),
      metal: mat('zloto', { kol: K.zloto }), zloto: mat('zloto', { kol: K.zloto }), kute: mat('prosty', { kol: '#241a14', kol2: '#0f0c0a', zl: 0.42 }), stal: mat('prosty', { kol: '#3a2c22', kol2: '#1d1a18', zl: 0.05 }), rynna: mat('prosty', { kol: '#8c4a26', kol2: '#3e6b58', zl: 0.35 }), blacha: mat('prosty', { kol: '#4f7f6d', kol2: '#2f5a4c' }), miedz: mat('prosty', { kol: '#5f9a84', kol2: '#2f6b5a', zl: 0.12 }),
      dach: mat('dach', {}), komin: mat('cegla', { kol: '#6e2f1f', kol2: '#94502f' }), ceramika: mat('prosty', { kol: '#a8502c', kol2: '#7a3018' }), lampa: mat('swieci', { kol: '#ffb45a', sw: 3.6, linia: 0 }), szyld: mat('szyld', { ...sz, linia: 0.4 }), szyldRama: mat('zloto', { kol: K.zloto }),
      nadbudowa: mat('prosty', { kol: '#2f6b5a', kol2: '#1f4a5a' }), pomost: mat('prosty', { kol: '#5a3a22', kol2: '#38261a' }), zbiornik: mat('prosty', { kol: '#a8371f', kol2: '#7c2a18' }), zielen: mat('lisc', { kol: '#4f7f3c', kol2: '#8a8a3a', dwie: true }), liscie: mat('lisc', { kol: '#c08a3a', kol2: '#a5501f', dwie: true, linia: 0.2 }), kora: mat('prosty', { kol: '#4a3324', kol2: '#2a1d15' }),
      drewno: mat('prosty', { kol: '#7c4e28', kol2: '#50301a' }), zeliwo: mat('prosty', { kol: '#241d1a', kol2: '#141210', zl: 0.3 }), tarcza: mat('swieci', { kol: '#f3d9a0', sw: 0.9 }), zebra: mat('stiuk', { kol: K.kosc, kol2: K.kosc }),
      grunt: mat('grunt', { linia: 0.12, kol: '#4c4a4a', kol2: '#3c3a3e' }), plyty: mat('grunt', { linia: 0.12, kol: '#77706a', kol2: '#565457', siec: siec.dane }), kostka: mat('grunt', { linia: 0.1, kol: '#4b4648', kol2: '#38363a' }), krata: mat('grunt', { kol: '#2a2624', kol2: '#2a2624' }), szczelina: mat('grunt', { kol: '#1c1816', kol2: '#1c1816' }),
      skora: mat('prosty', { kol: '#d8a06a', kol2: '#b87a48' }), wlosy: mat('prosty', { kol: '#1c1210', kol2: '#2c1a14' }), kurtka: mat('prosty', { kol: '#b23a20', kol2: '#8a2614' }), akcent: mat('zloto', { kol: K.zloto }), koszula: mat('prosty', { kol: K.kosc, kol2: K.koscC }), chrom: mat('prosty', { kol: '#dfe8ea', kol2: '#9fb0b8' }), spodnie: mat('prosty', { kol: '#22345c', kol2: '#16233f' }), buty: mat('prosty', { kol: '#e2d3b4', kol2: '#b0986c' }), torba: mat('prosty', { kol: '#7a4a22', kol2: '#5a3416' }),
      chustka: mat('prosty', { kol: '#c23a22', kol2: '#d8a23f' }), sweter: mat('prosty', { kol: '#6f7a3f', kol2: '#565f30' }), spodnica: mat('prosty', { kol: '#22456a', kol2: '#18304c' }), fartuch: mat('prosty', { kol: K.kosc, kol2: K.koscC }), rozgi: mat('prosty', { kol: '#8a6a34', kol2: '#5a4420' }), podeszwa: mat('prosty', { kol: '#2c221c' }), sznurek: mat('prosty', { kol: K.koscC }),
    };
    const wl = { klinika: { tynk: mw('klinika', 0.35), attyka: at('klinika'), pole: mw('klinika', 0), opaska: mat('gzyms', { mur: aK.mur, murM: aK.murM, kol: K.kosc, kol2: K.kosc, malowany: true }), bonie: at('klinika') }, koi: { tynk: mw('koi', 0.4), attyka: at('koi'), pole: mw('koi', 0), opaska: mat('gzyms', { mur: aO.mur, murM: aO.murM, kol: K.kosc, kol2: K.kosc, malowany: true }) }, front: { tynk: mw('front', 0.8), attyka: at('front'), pole: mw('front', 0.3) } }, zw = mat('tynk', { niszcz: 0.7, zgas: 0.5 });
    const miasto = p.siatki((r, g) => wl[g]?.[r] ?? (r === 'tynk' || r === 'pole' ? zw : R[r] ?? R.domyslny), { cien: false }); podziel(THREE, miasto, tel ? [338] : [318, 338, 372]); scene.add(miasto); const ukryj = []; miasto.traverse((o) => { if (o.isMesh && ['ulica', 'reszta', 'dal', 'nadbudowa'].includes(o.userData.grupa)) ukryj.push(o); }); miasto.traverse((o) => { if (o.isMesh && o.userData.rola === 'szyba') o.renderOrder = 8; }); log('siatki');

    // ikonostas
    let m = null; if (q.get('bezmega') !== '1') {
      m = M.ikonostas({ jakosc: tel ? 'phone' : 'high', postacie: false, galerie: false }); M.postaw(m.group, ...plac.MIEJSCA.mega, 340, 95); log('mega'); const nis = atlasNisz(THREE, m.kotwice.nisze, m.czesci.nisze.geometry, { szer: tel ? 1536 : 3072 }); log('nisze'); m.nis = nis;
      const g = (c, o = {}) => mat(c, { mega: true, linia: 0, ...o }); m.ustawMaterialy({ korpus: g('prosty', { kol: '#94402a', kol2: '#6b2c20' }), stropy: g('prosty', { kol: '#c98d4a', kol2: '#a86a34' }), listwy: g('megaZl', { kol: '#d8a23f', sw: 0.08 }), zloto: g('megaZl', { kol: '#f0c060', sw: 0.12 }), koziol: g('megaZl', { kol: '#f0c060', sw: 0.35 }), okna: g('oknaM', { kol: '#1a1418' }), swiatla: g('swiatlaM', { sw: 1.7 }), szklo: g('oknaM', { kol: '#28344a' }), liny: g('prosty', { kol: '#3a2a22' }), pojazdy: g('prosty', { kol: '#c23a22', sw: 0.3 }), stiuk: g('prosty', { kol: '#c98d4a', kol2: '#a86a34' }), ptaki: g('prosty', { kol: '#1a1418' }), drzewa: g('lisc', { kol: '#3c6a3a', kol2: '#6a7a34' }), zielen: g('lisc', { kol: '#3f7a4a', kol2: '#2f6b5a' }), domy: g('prosty', { kol: '#e0c79a', kol2: '#c88a5a' }), dachy: g('prosty', { kol: '#7a2a18' }), nisze: g('fresk', { mur: nis.mur, murM: nis.murM }) });
      m.group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; }); scene.add(m.group); scene.add(obloki(THREE, U, LAMP));
    }
    const zy = zycie({ THREE, O, plac, p, mat, R, U, nis: m?.nis, tel, scene }); const rz = rzezba({ THREE, O, p, mat, tel, scene, zwolnij: zy.zwolnij }); log('rzeźba');
    scene.add(kopula(THREE, U, LAMP)); if (q.get('czasy')) { let tr = 0, ry = 0; scene.traverse((o) => { if (!o.isMesh) return; ry++; const g = o.geometry; tr += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); console.log('trójkąty', Math.round(tr), 'siatki', ry); }

    // cień ostatniego promienia: scena stoi, więc wystarczy jedna klatka mapy
    const S = tel ? 2048 : 4096, rc = new THREE.WebGLRenderTarget(S, S, { colorSpace: THREE.NoColorSpace }); rc.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); rc.depthTexture.compareFunction = THREE.LessEqualCompare; rc.depthTexture.minFilter = rc.depthTexture.magFilter = THREE.LinearFilter;
    const kc = new THREE.OrthographicCamera(-92, 92, 46, -46, 1, 420), sl = U.uSl.value, sr = new THREE.Vector3(348, 8, 90); kc.position.copy(sr).addScaledVector(sl, 210); kc.lookAt(sr); kc.updateMatrixWorld(); kc.updateProjectionMatrix(); U.uCienM.value.multiplyMatrices(kc.projectionMatrix, kc.matrixWorldInverse);
    const cienM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); let cienJest = false; const zrobCien = () => { const nie = []; scene.traverse((o) => { if (o.isMesh && o.visible && (o.name === 'niebo' || o.userData.bezCienia || o.userData.rola === 'szyba')) { o.visible = false; nie.push(o); } }); if (m) { m.group.visible = false; } scene.overrideMaterial = cienM; U.uCien.value = null; renderer.setRenderTarget(rc); renderer.clear(); renderer.render(scene, kc); renderer.setRenderTarget(null); scene.overrideMaterial = null; nie.forEach((o) => (o.visible = true)); if (m) m.group.visible = true; U.uCien.value = rc.depthTexture; cienJest = true; };

    const post = obraz(THREE, renderer, { tel, fakt }); post.eks.value = +(q.get('eks') ?? 1.25);
    const lampy = [...p.swiatla.map((l) => [...l, 17, 1.5, 0.80, 0.34]), ...zy.lampy, ...rz.lampy], wek = new THREE.Vector3(), prz = new THREE.Vector3();
    let W = 0, H = 0;
    return {
      scene, views: zy.views,
      update(dt, t, cam) {
        U.uCzas.value = t; U.uKam.value.copy(cam.position); cam.getWorldDirection(prz); wek.copy(cam.position).addScaledVector(prz, 12); m?.update(t, cam); zy.update(dt, t, cam);
        const L = lampy.map((l) => [Math.hypot(l[0] - wek.x, l[1] - wek.y, l[2] - wek.z), l]).sort((a, b) => a[0] - b[0]); const gr = L[LAMP]?.[0] ?? 1e9; for (let i = 0; i < LAMP; i++) { const [d, l] = L[i] ?? [1e9, [0, -999, 0, 1, 0, 0, 0]], k = Math.min(1, Math.max(0, (gr - d) / 4)); U.uLP.value[i].set(l[0], l[1], l[2], l[3]); U.uLK.value[i].set(l[4], l[5], l[6]).multiplyScalar(k); }
      },
      render(cam, s) { if (!cienJest) zrobCien(); renderer.info.autoReset = false; renderer.info.reset(); const a = renderer.getDrawingBufferSize(new THREE.Vector2()); if (a.x !== W || a.y !== H) { W = a.x; H = a.y; } const k = tel ? 0.8 : 1; post.rozmiar(Math.round(W * k), Math.round(H * k)); post.render(scene, cam, U.uCzas.value, U.uKam.value, ukryj); },
      resize() {}, dispose() { renderer.info.autoReset = true; post.dispose(); zy.dispose(); rc.depthTexture.dispose(); rc.dispose(); w.lista.forEach((x) => x.dispose()); [aK, aO, aF, sz, m?.nis].forEach((x) => { x?.mur.dispose(); x?.murM.dispose(); }); fakt.dispose(); scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); },
    };
  },
};
