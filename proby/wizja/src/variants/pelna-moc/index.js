// Wariant 4: PEŁNA MOC. Ta sama gra bez hamulców: gwasz pod spodem, celuloid i tusz na wierzchu, noc na Krakowskim, za Bramą żelazny wachlarz Tessenu.
import { fabryka, tekstury, lin } from './gl.js';
import { materialy } from './materialy.js';
import { wnetrza } from './wnetrza.js';
import { objetosc } from './swiatlo.js';
import { niebo } from './niebo.js';
import { post } from './post.js';
import { czcionki } from './litery.js';
import { szyldy } from './szyldy.js';
import { nadDeptakiem } from './nad.js';
import { ozdoby } from './ozdoby.js';
import { arkologia } from './arkologia.js';
import { postacie } from './postacie.js';

/** Farba kamienic: numer budynku → kolor. Kolory z zrzutów gry, reszta z palety śliwka, granat, róż, ochra. */
const FARBY = { 130: '#b4bdd0', 129: '#cf8f6c', 127: '#c2a09c', 131: '#8468c4', 134: '#9a94b4', 133: '#7a86b8', 97: '#96485a', 96: '#5e4aa0', 95: '#4060d0', 111: '#a48cd8', 87: '#9c98bc', 84: '#8a86b0', 126: '#743048', 161: '#6a4a90', 125: '#9a5a64', 123: '#5a5a9c', 122: '#a0707c', 144: '#6e5aa4', 140: '#a8707c', 143: '#6078b0', 8: '#9c7cb4', 135: '#8a8ab4', 136: '#b07c84', 137: '#6c74a8' };
const RESZTA = ['#7a6ca4', '#5c6698', '#8c6484', '#a07c84', '#6a7a9c', '#8a7ca8'];

export default {
  id: 'pelna-moc', nazwa: 'Pełna moc',
  async create({ THREE, renderer, plac, ornament: O, quality }) {
    const hi = quality === 'high', par = new URLSearchParams(location.search), bez = (k) => par.get(`bez${k}`) === '1', T0 = performance.now(), czas = (n) => par.get('miary') && console.log(n, Math.round(performance.now() - T0));
    if (document.readyState !== 'complete') await new Promise((ok) => addEventListener('load', () => setTimeout(ok), { once: true }));
    await czcionki();
    const scene = new THREE.Scene(), p = plac.buildPlac(THREE, { jakosc: quality, liscie: 0.4 }); czas('plac');
    const ks = new THREE.Vector3(-0.46, 0.66, 0.60).normalize();
    const ts = O.teksturySieci(O.siecKafel({ wzor: ['gwiazda', 'serca', 'kolo', 'owal'], modul: 1.15 }), { rozmiar: hi ? 1024 : 512 }), siecT = ts.dane; siecT.generateMipmaps = true; siecT.minFilter = THREE.LinearMipmapLinearFilter; siecT.anisotropy = 8; siecT.needsUpdate = true; ts.normalna?.dispose?.();
    const T = tekstury(renderer, siecT, hi ? 1024 : 512);
    const bt = new Float32Array(256 * 4); for (let i = 0; i < 256; i++) { const k = lin(FARBY[i] ?? RESZTA[(i * 7) % 6]); bt.set([k[0], k[1], k[2], 1], i * 4); } const tBud = new THREE.DataTexture(bt, 256, 1, THREE.RGBAFormat, THREE.FloatType); tBud.needsUpdate = true;
    const pust = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); pust.needsUpdate = true;
    const U = { ...T.U, tBud: { value: tBud }, uCzas: { value: 0 }, uGora: { value: 0 }, uKs: { value: ks }, tLC: { value: pust }, tLD: { value: pust }, uLMin: { value: new THREE.Vector3() }, uLRoz: { value: new THREE.Vector3(1, 1, 1) }, uSiecM: { value: new THREE.Vector2(ts.szerokoscM ?? 2.3, ts.wysokoscM ?? ts.szerokoscM ?? 2.3) }, tLitery: { value: null }, tCienMap: { value: null }, uCienM: { value: new THREE.Matrix4() } };
    const Mx = fabryka(U), mat = materialy(Mx, U); czas('tekstury');
    const lampy = [], lokale = { 130: { typ: 5, kol: ['#ff5ab4', '#ff5ab4', '#ff6ac0', '#ff5ab4'] }, 129: { typ: 3, kol: ['#ffb14e'] }, 131: { typ: 2, kol: ['#e8b0ff', '#ffd9a0'] }, 127: { typ: 4, kol: ['#ffcf8a', '#8affb4'] }, 97: { typ: 6, kol: ['#35d8ee', '#35d8ee', '#4ae8d8'] } };
    for (const [g, r] of Object.entries(p.grupy)) if (r.szyba) wnetrza(r.szyba, { lokale, lampy, grupa: g });
    const ROLE = { glowne: 'gzyms' }, Zl = {}, daj = (r) => (r === 'wnetrze' || r === 'sprzety' || r === 'szyld' || r === 'szyldRama' ? null : mat[r] ?? mat[ROLE[r]] ?? (Zl[r] = 1, mat.gzyms));
    scene.add(p.siatki(daj, { zPostaciami: false })); if (par.get('miary')) console.log('role bez materiału:', Object.keys(Zl).join(' ')); czas('siatki');
    const ctx = { THREE, O, p, U, mat, Mx, lampy, scene, hi, par };
    const sz = szyldy(ctx); czas('szyldy'); if (par.get('atlas')) { const c = sz.AT.c; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9;object-fit:contain'; document.body.append(c); return { scene, views: {}, render() {}, dispose() {} }; } nadDeptakiem(ctx); czas('nad deptakiem'); const oz = ozdoby(ctx); czas(`ozdoby ${oz.trojkaty}`);
    const ark = bez('ark') ? null : arkologia({ ...ctx, AT: { r: sz.AT.r, L: sz.L } }); czas(`arkologia ${ark?.trojkaty}`);
    for (const [x, y, z, i, r] of [[461, 2.5, 87, 9, 17], [461, 2.5, 96, 9, 17], [462, 15, 91.5, 10, 16], [462, 27, 91.5, 7, 14]]) lampy.push({ p: [x, y, z], k: lin('#ffae62'), i, r });
    const lud = await postacie(ctx); czas('postacie');
    const ob = objetosc(p, lampy, hi ? {} : { krok: 1.35 }); U.tLC.value = ob.tLC; U.tLD.value = ob.tLD; U.uLMin.value.copy(ob.min); U.uLRoz.value.copy(ob.roz); czas(`światło, źródeł ${lampy.length}`);
    scene.add(niebo(U));
    // cień księżyca: jedna mapa na kadr, rysowana raz
    const cr = hi ? 4096 : 2048, cel = new THREE.WebGLRenderTarget(cr, cr, { depthTexture: new THREE.DepthTexture(cr, cr, THREE.UnsignedIntType) }), kc = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600), mc = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); cel.depthTexture.minFilter = cel.depthTexture.magFilter = THREE.NearestFilter; U.tCienMap.value = cel.depthTexture; let cien = '';
    const V = new THREE.Vector3(), odloz = (cam) => { cam.getWorldDirection(V); const dal = cam.position.y > 15, r = dal ? 130 : 62, x = Math.round((cam.position.x + V.x * r * 0.7) / 20) * 20, z = Math.round((cam.position.z + V.z * r * 0.55) / 20) * 20, k = `${x},${z},${r}`; if (k === cien) return; cien = k; kc.left = kc.bottom = -r; kc.right = kc.top = r; kc.position.set(x, 0, z).addScaledVector(ks, 260); kc.up.set(0, 1, 0); kc.lookAt(x, 0, z); kc.updateProjectionMatrix(); kc.updateMatrixWorld(true); U.uCienM.value.multiplyMatrices(kc.projectionMatrix, kc.matrixWorldInverse);
      const uk = []; scene.traverse((o) => { if (o.isMesh && o.visible && (o.userData.bezCienia || o.name === 'niebo' || o.userData.rola === 'szyba' || o.userData.rola === 'lampa')) { o.visible = false; uk.push(o); } }); scene.overrideMaterial = mc; renderer.setRenderTarget(cel); renderer.clear(); renderer.render(scene, kc); scene.overrideMaterial = null; for (const o of uk) o.visible = true; };
    renderer.toneMapping = THREE.NoToneMapping; const po = post(renderer, U, { hi }), pr = new THREE.Vector2(), ss = +(par.get('ss') ?? 0); let roz = '';
    if (par.get('miary')) window.pm = { scene, U, p, po, lampy };
    const views = { mega: { pion: { poz: [342.6, 0.7, 95.1], cel: [420, 11, 95.9], fov: 63, przes: 0.24 } }, zdobienia: { poz: [327.6, 0.9, 83.2], cel: [320.3, 1.9, 72.6], fov: 65, przes: 0.27, pion: { poz: [321.98, 0.8, 85], cel: [320.78, 2.4, 72.6], fov: 78, przes: 0.27 } }, prog: { poz: [321.5, 0.75, 73.3], cel: [316.4, 1.7, 93.6], fov: 62, przes: 0.24 } }; // te same ustawienia kamery co zrzuty DZIŚ
    return {
      scene, views,
      update(dt, t, cam) { U.uCzas.value = t; if (cam) { cam.near = 0.25; cam.far = 3200; cam.updateProjectionMatrix(); U.uGora.value = Math.min(1, Math.max(0, (cam.position.y - 12) / 10)); } lud.update(t); },
      render(cam) { const auto = renderer.autoClear; renderer.autoClear = false; odloz(cam); renderer.getDrawingBufferSize(pr); const s = ss || (hi && renderer.getPixelRatio() < 1.5 ? 1.5 : 1), k = `${pr.x},${pr.y},${s}`; if (k !== roz) { roz = k; po.resize(pr.x, pr.y, s); } po.rysuj(scene, cam, par.get('tryb')); renderer.autoClear = auto; },
      resize() {},
      dispose() { po.dispose(); T.dispose(); tBud.dispose(); ob.tLC.dispose(); ob.tLD.dispose(); cel.depthTexture.dispose(); cel.dispose(); sz.AT.tex.dispose(); lud.dispose(); ark?.dispose(); scene.traverse((o) => { o.geometry?.dispose(); if (o.material?.dispose) o.material.dispose(); }); for (const m of Object.values(mat)) m.dispose?.(); },
    };
  },
};
