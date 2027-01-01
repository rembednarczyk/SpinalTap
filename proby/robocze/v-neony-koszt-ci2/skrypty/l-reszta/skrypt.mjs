// args: jakosc pogoda kadry zadania(ruch,lag,tpp,rozmiar,tekstury) [WxH]
import { writeFileSync } from 'node:fs';
const { openGame, shoot, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const [q, pogoda, kadry, zad, rozm = '960x540', look = 'full,elewacje'] = process.argv.slice(2);
const WLASNE = { rynek: { eye: { x: 531, y: 3, z: -53 }, at: { x: 560, y: 6, z: -80 } }, krakowskie: { eye: { x: 360, y: 1.7, z: -88 }, at: { x: 400, y: 2.5, z: -92 } } };
const kamera = (n) => (WLASNE[n] ? { ...cameraNamed('mega'), ...WLASNE[n], fov: 60, shift: 0, seki: undefined } : cameraNamed(n));
const Z = new Set(zad.split(','));
const W = []; const pisz = (o) => { W.push(o); console.log(JSON.stringify(o)); writeFileSync(`${process.env.OUT}/wynik-${q}-${pogoda}.json`, JSON.stringify(W, null, 1)); };
const g = await openGame(process.env.DIST_PO, `quality=${q}&weather=${pogoda}&crowd=off&traffic=off&look=${look}`, 22, rozm.split('x').map(Number));
const zapisz = (n, src) => writeFileSync(`${process.env.OUT}/${q}-${pogoda}-${n}.png`, Buffer.from(src.split(',')[1], 'base64'));
try {
  for (const n of kadry.split(',')) {
    const c = kamera(n);
    await shoot(g.page, c);
    await g.page.evaluate(() => {
      const s = window.__seki, kl = () => new Promise((ok) => requestAnimationFrame(() => ok()));
      const V = window.__V = window.__V ?? {};
      V.czek = async (k) => { const o = s.frames(); while (s.frames() < o + k) await kl(); };
      const sc = window.__kamera.getScene(); V.sc = sc;
      V.mats = () => sc.materials.filter((m) => m._vectors4?.neonEye);
      V.oko = V.mats()[0]._vectors4.neonEye.__oko ?? V.mats()[0]._vectors4.neonEye; V.kafle = V.mats()[0]._textures.neonTiles; V.px = V.mats()[0]._vectors4.neonPixel;
      V.petla = (on) => { for (const m of V.mats()) m.setVector4('neonEye', on ? { x: 0, y: 0, z: 0, w: 0 } : V.oko); };
      V.pix = async (k = 2) => { await V.czek(k); const src = await s.capture(); const i = new Image(); i.src = src; await i.decode(); const x = new OffscreenCanvas(i.width, i.height).getContext('2d'); x.drawImage(i, 0, 0); return { d: x.getImageData(0, 0, i.width, i.height).data, src, w: i.width, h: i.height }; };
      // roznica najwiekszego kanalu, ze znakiem
      V.roz = (a, b) => { const o = new Int16Array(a.length / 4); for (let i = 0; i < a.length; i += 4) { let m = 0; for (let k = 0; k < 3; k++) { const r = a[i + k] - b[i + k]; if (Math.abs(r) > Math.abs(m)) m = r; } o[i / 4] = m; } return o; };
      V.stat = (r, maska) => { const N = [1, 2, 4, 8, 16], h = N.map(() => 0); let n = 0, sum = 0; for (let i = 0; i < r.length; i++) { if (maska && maska[i]) continue; n++; const v = Math.abs(r[i]); sum += r[i]; N.forEach((t, j) => { if (v >= t) h[j]++; }); } return { licz: +(n / r.length).toFixed(3), sr: +(sum / n).toFixed(3), proc: Object.fromEntries(N.map((t, j) => [`>=${t}`, +(100 * h[j] / n).toFixed(2)])) }; };
      // srednie z kratek 16x16: to, co zostaje mimo deszczu
      V.krat = (a, b, w, h) => { let mx = 0, s2 = 0, n = 0, ile = 0; for (let y = 0; y + 16 <= h; y += 16) for (let x = 0; x + 16 <= w; x += 16) { let s1 = 0; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const p = 4 * ((y + j) * w + x + i); s1 += a[p] + a[p + 1] + a[p + 2] - b[p] - b[p + 1] - b[p + 2]; } const v = Math.abs(s1 / 768); mx = Math.max(mx, v); s2 += v; n++; if (v >= 2) ile++; } return { sr: +(s2 / n).toFixed(3), maks: +mx.toFixed(2), 'proc>=2': +(100 * ile / n).toFixed(2) }; };
      V.maska = (...rs) => { const m = new Uint8Array(rs[0].length); for (const r of rs) for (let i = 0; i < r.length; i++) if (Math.abs(r[i]) > 1) m[i] = 1; return m; };
      if (!V.hak) {
        V.hak = true; V.log = { klatek: 0, obrot: 0, oko: 0, piksel: 0, wObraz: {}, wCele: {} };
        sc.onBeforeDrawPhaseObservable.add(() => { const w = V.oko.w; V.log.wObraz[w] = (V.log.wObraz[w] ?? 0) + 1; });
        for (const t of sc.customRenderTargets) t.onBeforeRenderObservable.add(() => { const k = `${t.name}:${V.oko.w}`; V.log.wCele[k] = (V.log.wCele[k] ?? 0) + 1; });
        sc.onAfterRenderObservable.add(() => { const cam = sc.activeCamera; if (!V.kafle.isEnabled || V.oko.w === 0) return; const a = V.kafle._matrices.toWorld.m, b = cam.getWorldMatrix().m, L = V.log; L.klatek++; for (let i = 0; i < 16; i++) L.obrot = Math.max(L.obrot, Math.abs(a[i] - b[i])); const p = cam.globalPosition; L.oko = Math.max(L.oko, Math.hypot(p.x - V.oko.x, p.y - V.oko.y, p.z - V.oko.z)); const e = sc.getEngine(); L.piksel = Math.max(L.piksel, Math.abs(1 / V.px.x - e.getRenderWidth(true)), Math.abs(1 / V.px.y - e.getRenderHeight(true))); });
      }
    });
    const para = async (nazwa) => {
      const r = await g.page.evaluate(async () => {
        const V = window.__V; const t1 = await V.pix(), w = V.oko.w, t2 = await V.pix(1); V.petla(true); const l1 = await V.pix(), l2 = await V.pix(1); V.petla(false); const t3 = await V.pix();
        const m = V.maska(V.roz(t1.d, t2.d), V.roz(l1.d, l2.d), V.roz(t1.d, t3.d)); const r = V.roz(t2.d, l1.d);
        return { w, rozmiar: [t1.w, t1.h], nieruchome: V.stat(r, m), wszystkie: V.stat(r), szum: V.stat(V.roz(t1.d, t3.d)), kratki: V.krat(t2.d, l1.d, t1.w, t1.h), kratkiSzum: V.krat(t1.d, t3.d, t1.w, t1.h), t: t2.src, l: l1.src };
      });
      zapisz(`${n}-${nazwa}-kafle`, r.t); zapisz(`${n}-${nazwa}-petla`, r.l); delete r.t; delete r.l; pisz({ n, nazwa, ...r });
    };
    await para('stoi');
    if (Z.has('ruch')) for (const tryb of ['obrot', 'marsz']) {
      const r = await g.page.evaluate(async ({ c, tryb }) => {
        const V = window.__V, s = window.__seki, out = [], obr = []; let p = null;
        for (let k = 0; k < 6; k++) {
          const [dx, dz] = [c.at.x - c.eye.x, c.at.z - c.eye.z], a = tryb === 'obrot' ? k * 0.4 * Math.PI / 180 : 0, D = Math.hypot(dx, dz), kr = tryb === 'marsz' ? 0.2 * k : 0;
          const e = { x: c.eye.x + kr * dx / D, y: c.eye.y, z: c.eye.z + kr * dz / D };
          s.view(e, { x: e.x + dx * Math.cos(a) - dz * Math.sin(a), y: c.at.y, z: e.z + dx * Math.sin(a) + dz * Math.cos(a) });
          const t = await V.pix(2); V.petla(true); const l = await V.pix(2); V.petla(false);
          const d = V.roz(t.d, l.d);
          if (p) out.push({ k, kafleDoPetli: V.stat(d).proc, skokRoznicy: V.stat(Int16Array.from(d, (v, i) => v - p.d[i])).proc, skokKafle: V.stat(V.roz(t.d, p.t)).proc, skokPetla: V.stat(V.roz(l.d, p.l)).proc, kratki: V.krat(t.d, l.d, t.w, t.h) });
          p = { d, t: t.d, l: l.d }; obr.push(t.src, l.src);
        }
        s.view(c.eye, c.at); await V.czek(2); return { out, obr };
      }, { c, tryb });
      r.obr.forEach((o, i) => { if (i < 8) zapisz(`${n}-${tryb}${i >> 1}-${i & 1 ? 'petla' : 'kafle'}`, o); }); pisz({ n, tryb, klatki: r.out });
    }
    if (Z.has('lag')) pisz({ n, lag: await g.page.evaluate(async (c) => {
      const V = window.__V, s = window.__seki, o = {};
      for (const petla of [false, true]) { V.petla(petla); s.view(c.eye, c.at); await V.czek(3); const a = 12 * Math.PI / 180, [dx, dz] = [c.at.x - c.eye.x, c.at.z - c.eye.z], e = { x: c.eye.x + 1, y: c.eye.y + 0.5, z: c.eye.z }; s.view(e, { x: e.x + dx * Math.cos(a) - dz * Math.sin(a), y: c.at.y, z: e.z + dx * Math.sin(a) + dz * Math.cos(a) }); const f1 = await V.pix(1), f2 = await V.pix(3), f3 = await V.pix(1); o[petla ? 'petla' : 'kafle'] = { pierwszaDoUstalonej: V.stat(V.roz(f1.d, f2.d)).proc, szum: V.stat(V.roz(f2.d, f3.d)).proc, kratki: V.krat(f1.d, f2.d, f1.w, f1.h) }; }
      V.petla(false); s.view(c.eye, c.at); await V.czek(2); return o;
    }, c) });
    if (Z.has('rozmiar')) {
      await g.page.setViewportSize({ width: 620, height: 800 }); await para('okno620x800');
      await g.page.evaluate(() => { const e = window.__V.sc.getEngine(); window.__V.skala = e.getHardwareScalingLevel(); e.setHardwareScalingLevel(window.__V.skala * 1.6); e.resize(); }); await para('rozdzielczosc1.6');
      await g.page.evaluate(() => { const e = window.__V.sc.getEngine(); e.setHardwareScalingLevel(window.__V.skala); e.resize(); });
      const [w, h] = rozm.split('x').map(Number); await g.page.setViewportSize({ width: w, height: h }); await para('zpowrotem');
    }
    if (Z.has('sonda')) { await g.page.evaluate(async () => { const V = window.__V; for (const t of V.sc.customRenderTargets) t.resetRefreshCounter?.(); await V.czek(3); }); await para('posondzie'); }
    if (Z.has('tpp')) {
      await g.page.evaluate(async () => { const s = window.__seki, V = window.__V; window.__kadr = null; s.view(null); await V.czek(2); for (let i = 0; i < 8; i++) { s.step(6, { moveZ: 1, lookYaw: 0.1 }); await V.czek(1); } });
      await para('tpp');
    }
  }
  if (Z.has('tekstury')) pisz({ tekstury: await g.page.evaluate(() => {
    const V = window.__V, e = V.sc.getEngine(), gl = e._gl, r = []; const smp = new Set([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_CUBE_SHADOW]);
    for (const [k, f] of Object.entries(e._compiledEffects)) { const p = f._pipelineContext?.program; if (!p || !gl.getProgramParameter(p, gl.LINK_STATUS)) { r.push([-1, k.slice(0, 80)]); continue; } let n = 0, z = []; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); if (smp.has(u.type)) { n += u.size; z.push(u.name); } } r.push([n, z.join(' ')]); }
    const zm = r.filter(([n, z]) => / ?neonTiles/.test(z)).sort((a, b) => b[0] - a[0]);
    return { programow: r.length, niezlinkowane: r.filter(([n]) => n < 0), najwiecej: r.sort((a, b) => b[0] - a[0]).slice(0, 2), zMgla: zm.slice(0, 2), limit: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS), blad: gl.getError() };
  }) });
  pisz({ log: await g.page.evaluate(() => window.__V.log) });
} finally { await g.stop(); }
