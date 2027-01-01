// kon-sceny.mjs <postac|gra|koszt|film> : Seki na gałęzi i na main, te same ujęcia (ADR-0132 E8s, domknięcie).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { openGame, openArena, strip } = await import(process.env.ZDJECIA_LIB);
const OUT = process.env.OUT, CO = process.argv[2];
const DIST = { po: process.env.DIST_PO, przed: process.env.DIST_PRZED };
const zapisz = (strona, n, d) => { mkdirSync(join(OUT, strona), { recursive: true }); writeFileSync(join(OUT, strona, n), typeof d === 'string' ? Buffer.from(d.slice(d.indexOf(',') + 1), 'base64') : d); };
const GDZIE = { x: 319.0634, z: -82.9986, yaw: 0.24613 };
const ujecie = async (page, u) => page.evaluate(async ({ u, GDZIE }) => {
  const q = window.__seki, raf = () => new Promise((r) => requestAnimationFrame(() => r())), gr = () => { if (q.state().screen === 'paused') q.session.resume(); };
  const koniec = performance.now() + 200000, czekaj = async (f) => { while (!f()) { if (performance.now() > koniec) throw new Error('za długo: ' + u.n); await raf(); } };
  const d = q.session.saves.snapshot().domain; globalThis.__d ??= d; const D = globalThis.__d;
  const g = u.gdzie ?? GDZIE;
  await q.tilesAt(g.x, g.z);
  const items = [...D.inventory.items], eq = { ...D.equipment }; let i = 90;
  for (const [slot, def] of Object.entries(u.eq ?? {})) { const uid = 'i' + i++; items.push({ uid, def, rarity: 'common', level: 1, condition: 100 }); eq[slot] = uid; if (['primary', 'secondary', 'melee'].includes(slot)) eq.active = slot; }
  q.teleport(g.x, g.z, g.yaw, 0, g.y); q.step(1);
  q.jump({ inventory: { ...D.inventory, items, nextUid: i }, equipment: eq }); await czekaj(() => q.state().screen !== 'loading'); q.step(2);
  q.teleport(g.x, g.z, g.yaw, 0, g.y); gr(); q.step(20);
  const P = () => q.session.sim.player(), id = P().id; let wAucie = null;
  if (u.zdrowie) P().health = { ...P().health, current: Math.round(P().health.max * u.zdrowie) };
  if (u.act) q.activity(id, u.act);
  if (u.auto) wAucie = q.seatInNearestCar();
  const w0 = u.auto ? P().yaw : g.yaw;
  const kam = () => { const p = P().position, w = w0 + u.kat; q.view({ x: p.x + Math.sin(w) * u.r, y: p.y + u.y, z: p.z + Math.cos(w) * u.r }, { x: p.x + Math.sin(w0) * (u.przod ?? 0), y: p.y + u.c, z: p.z + Math.cos(w0) * (u.przod ?? 0) }); };
  globalThis.__kadr = { fov: (u.fov ?? 42) * Math.PI / 180, przes: 0 }; kam(); let f = q.frames();
  await czekaj(() => q.frames() > f + 1 && q.citySettled() && q.modelsLoading() === 0);
  for (let s = 0; s < (u.steps ?? 60); s += 4) { gr(); f = q.frames(); q.step(4, u.k ?? {}); kam(); await czekaj(() => q.frames() !== f); }
  const v = P().velocity ?? { x: 0, z: 0 };
  return [q.capture ? await q.capture() : '', JSON.stringify({ wAucie, v: Math.hypot(v.x, v.z).toFixed(2), ekran: q.state().screen, p: P().position })];
}, { u, GDZIE });
const A = Math.PI;
const POSTAC = [
  { n: 'przod', kat: 0.2, r: 2.5, y: 1.15, c: 0.85 }, { n: 'tyl', kat: A + 0.2, r: 2.5, y: 1.25, c: 0.85 },
  { n: 'twarz', kat: 0.3, r: 0.75, y: 1.5, c: 1.45 }, { n: 'kark', kat: A + 0.25, r: 0.75, y: 1.5, c: 1.4 },
  { n: 'bieg', k: { moveZ: 1, sprint: true }, kat: 0.5, r: 2.5, y: 1.2, c: 0.85 }, { n: 'biegtyl', k: { moveZ: 1, sprint: true }, kat: A - 0.3, r: 2, y: 1.4, c: 1.1 },
  { n: 'hebistoi', eq: { torso: 'hebi_jacket' }, kat: 0.35, r: 1.9, y: 1.3, c: 1.0 }, { n: 'hebisprint', eq: { torso: 'hebi_jacket' }, k: { moveZ: 1, sprint: true }, kat: 0.25, r: 2.1, y: 1.3, c: 1.05 },
  { n: 'kamizelka', eq: { torso: 'ballistic_vest' }, kat: 0.45, r: 1.9, y: 1.3, c: 1.05 },
  { n: 'kuleje1', zdrowie: 0.2, k: { moveZ: 1 }, kat: -A / 2 - 0.3, r: 2.2, y: 1.0, c: 0.8, steps: 72 }, { n: 'kuleje2', zdrowie: 0.2, k: { moveZ: 1 }, kat: -A / 2 - 0.3, r: 2.2, y: 1.0, c: 0.8, steps: 88 },
];
const LAWKA = { x: 317.55, z: -80.17, yaw: -3.06 }, KAPSULA = { x: 593.9, z: -131.3, yaw: 2.6, y: 1.22 }, AUTO = { x: 312, z: 44, yaw: 0 };
const GRA = [
  { n: 'auto', gdzie: AUTO, auto: true, eq: { torso: 'ballistic_vest' }, kat: -0.9, r: 2.0, y: 1.35, c: 0.85 },
  { n: 'auto2', gdzie: AUTO, auto: true, eq: { torso: 'ballistic_vest' }, kat: -0.15, r: 1.1, y: 1.25, c: 0.95 },
  { n: 'lawka', gdzie: LAWKA, act: 'sit', kat: 0.7, r: 2.2, y: 1.25, c: 0.65 }, { n: 'lawkabok', gdzie: LAWKA, act: 'sit', kat: 1.5, r: 2.0, y: 0.9, c: 0.6 },
  { n: 'telefon', act: 'phone', kat: 0.5, r: 1.5, y: 1.4, c: 1.15, steps: 90 },
  { n: 'kapsula', gdzie: KAPSULA, kat: 0.3, r: 1.5, y: 1.4, c: 0.95, fov: 65 },
];
const otworz = (strona, parametry, rozmiar) => openGame(DIST[strona], parametry, 13, rozmiar);
const seria = async (lista, strony, parametry, rozmiar, przyrostek = '') => {
  for (const s of strony) {
    const g = await otworz(s, parametry, rozmiar);
    try { for (const u of lista) { try { const [p, t] = await ujecie(g.page, u); zapisz(s, u.n + przyrostek + '.png', p); console.log(s, u.n + przyrostek, t); } catch (e) { console.log('BŁĄD', s, u.n, e.message.slice(0, 300)); } } } finally { await g.stop(); }
  }
};
const SPOKOJ = 'weather=clear&look=full&crowd=off&traffic=off';
if (CO === 'hebi') await seria(POSTAC.slice(6, 8), ['po', 'przed'], SPOKOJ, [640, 800]);
if (CO === 'stara') await seria(POSTAC.slice(3, 9), ['przed'], SPOKOJ, [640, 800]);
if (CO === 'postac') await seria(POSTAC, ['po', 'przed'], SPOKOJ, [640, 800]);
if (CO === 'gra') {
  for (const s of ['po', 'przed']) {
    const g = await otworz(s, 'weather=clear&look=full', [960, 600]);
    try {
      const czekaj = () => g.page.waitForFunction(() => window.__seki.citySettled() && window.__seki.modelsLoading() === 0, null, { timeout: 240000 });
      await czekaj(); zapisz(s, 'nowagra.png', await g.page.screenshot());
      await g.page.evaluate(() => { const q = window.__seki, p = q.session.sim.player(), m = [...q.session.sim.world].filter((e) => e.key === 'mori' || e.actor?.id === 'mori' || e.npc?.id === 'mori'); console.log(m.length); const w = p.yaw; q.view({ x: p.position.x + Math.sin(w + 0.5) * 1.7, y: p.position.y + 1.45, z: p.position.z + Math.cos(w + 0.5) * 1.7 }, { x: p.position.x, y: p.position.y + 1, z: p.position.z }); });
      await g.page.waitForTimeout(3000); zapisz(s, 'nowagra2.png', await g.page.screenshot());
    } catch (e) { console.log('BŁĄD nowa gra', s, e.message.slice(0, 300)); } finally { await g.stop(); }
  }
  await seria(GRA, ['po', 'przed'], 'weather=clear&look=full&crowd=off', [640, 640]);
  await seria([POSTAC[0], POSTAC[2], POSTAC[6]], ['po'], SPOKOJ + '&tekstury=ktx2', [640, 800], '-ktx2');
}
if (CO === 'arena') for (const s of ['po', 'przed']) for (const a of ['cios', 'oslona']) {
  const g = await openArena(DIST[s], '', a, [1056, 800]);
  try {
    const wide = await g.page.evaluate((a) => window.__arena.aspect(a), a); await g.page.setViewportSize({ width: Math.round(800 * wide), height: 800 });
    const kl = await g.page.evaluate((a) => window.__arena.open(a, { hour: 13 }), a);
    for (const i of [0, Math.floor(kl.length / 2), kl.length - 2]) for (const v of ['bok', 'przod']) zapisz(s, `${a}-${i}-${v}.png`, await g.page.evaluate(({ i, v }) => window.__arena.shoot(i, v), { i, v }));
    console.log(s, a, kl.length);
  } catch (e) { console.log('BŁĄD', s, a, e.message.slice(0, 300)); } finally { await g.stop(); }
}
if (CO === 'koszt') {
  const wyniki = [];
  for (const s of ['przed', 'po', 'po', 'przed', 'przed', 'po']) {
    const g = await otworz(s, SPOKOJ, [640, 360]);
    try {
      await ujecie(g.page, { n: 'koszt', kat: 0.4, r: 2.6, y: 1.2, c: 0.9 });
      const w = await g.page.evaluate(async () => {
        const q = window.__seki, t = []; let a = performance.now(), f = q.frames();
        while (t.length < 40) { await new Promise((r) => requestAnimationFrame(() => r())); if (q.frames() !== f) { const b = performance.now(); t.push((b - a) / (q.frames() - f)); a = b; f = q.frames(); } }
        const x = q.perf(); t.sort((p, r) => p - r);
        return { klatka: +t[20].toFixed(1), najszybsza: +t[2].toFixed(1), frameTimeMs: +x.frameTimeMs.toFixed(1), drawCalls: x.drawCalls, activeMeshes: x.activeMeshes, activeTriangles: Math.round(x.activeTriangles), totalMeshes: x.totalMeshes, materials: x.materials, textures: x.textures, skeletons: x.skeletons, nodes: x.nodes, stos: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) };
      });
      wyniki.push({ s, ...w }); console.log(JSON.stringify({ s, ...w }));
    } finally { await g.stop(); }
  }
  writeFileSync(join(OUT, 'koszt.json'), JSON.stringify(wyniki, null, 1));
}
if (CO === 'film') {
  const g = await otworz('po', SPOKOJ, [720, 720]);
  try {
    let n = 0;
    await ujecie(g.page, { n: 'film', kat: 0.2, r: 2.5, y: 1.3, c: 0.9, steps: 8 });
    const AKTY = [[72, {}, 0.3, 2.6, 0.3 + A * 0.9], [72, { moveZ: 1 }, A * 1.1, 2.6, A * 0.6], [72, { moveZ: 1, sprint: true }, A * 0.6, 2.7, A * 1.05], [48, { moveZ: 1, sprint: true }, A * 1.05, 2.4, A * 1.2], [36, {}, A * 1.2, 2.2, A * 1.9]];
    for (const [ile, k, od, r, do_] of AKTY) for (let i = 0; i < ile; i++) {
      const kat = od + ((do_ - od) * i) / ile;
      const p = await g.page.evaluate(async ({ k, kat, r }) => {
        const q = window.__seki; if (q.state().screen === 'paused') q.session.resume();
        const f = q.frames(); q.step(3, k); const p = q.session.sim.player().position, w = 0.24613 + kat;
        q.view({ x: p.x + Math.sin(w) * r, y: p.y + 1.3, z: p.z + Math.cos(w) * r }, { x: p.x, y: p.y + 0.95, z: p.z });
        while (q.frames() <= f) await new Promise((x) => requestAnimationFrame(() => x())); return q.capture();
      }, { k, kat, r });
      zapisz('film', String(n++).padStart(4, '0') + '.png', p);
    }
    console.log('klatek', n);
  } finally { await g.stop(); }
}
console.log('KONIEC');
