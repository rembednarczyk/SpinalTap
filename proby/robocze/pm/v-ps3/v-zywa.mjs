// node zywa.mjs <port>; zlecenie JSON {dist,out,nazwa,q,lista,par,swap,eval}
// dawniej: node gra.mjs <dist> <katalog wyników> <scena> <high|low> <kto-bok-odległość[.fov]+…> [parametry]: obsada w pełnej grze, kąt kamery gry, 720 linii.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { setAsleep, swapTexts } from "/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo/tools/zdjecia/src/podmiana.ts";
import { openTextReader, readSources } from "/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo/tools/zdjecia/src/teksty.ts";
import { openGame, chromium } from "/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo/tools/zdjecia/src/game.ts";
const konsola = []; { const la = chromium.launch.bind(chromium); chromium.launch = async (o) => { const b = await la(o), np = b.newPage.bind(b); b.newPage = async (q) => { const pg = await np(q); pg.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) konsola.push(m.text().slice(0, 300)); }); return pg; }; return b; }; }
const src = readFileSync(new URL("../cieniowanie/zbl5-ci.mjs", import.meta.url), "utf8");
const cut = (a, b) => { const i = src.indexOf(a) + a.length; return src.slice(i, src.indexOf(b, i)).trim().replace(/;$/, ""); };
const scena = eval(cut("const scena = ", "const glowa").replace("view: o.view,", "view: o.view, ...(z.akt && { activity: z.akt }),")), glowa = eval(cut("const glowa = ", "const kadr")), kadr = eval(cut("const kadr = ", "const BOK"));
const C = (cast, preset = "civilian") => ({ kind: "npc", preset, cast, umbrella: false }), L = (look, body) => ({ kind: "npc", preset: "civilian", look, umbrella: false, ...(body && { body }) });
const RZAD = { K: { kurosawa: C("kurosawa"), genzo: C("genzo"), t2: L(2, "woman"), t5: L(5), hana: C("hana"), mori: C("mori", "ripperdoc") },
  A: { kaito: C("kaito", "fixer"), ume: C("ume"), mei: C("mei"), hana: C("hana"), mori: C("mori", "ripperdoc"), genzo: C("genzo") },
  C: Object.fromEntries([1, 2, 3, 5, 8, 11].map((look, i) => ["o" + (i + 1), { kind: "crowd", look, umbrella: false }])),
  D: { mori: C("mori", "ripperdoc"), kaito: C("kaito", "fixer"), mei: C("mei"), t1: L(1, "woman"), hana: C("hana"), ume: C("ume") },
  B: { t1: L(1, "woman"), t2: L(2, "woman"), t3: L(3, "woman"), t4: L(4, "woman"), t5: L(5, "woman"), t6: L(6, "woman") } };
const GDZIE = { slonce: { x: 349, z: -83, yaw: -Math.PI / 2, h: 13, par: "weather=clear" }, cien: { x: 326, z: -88.5, yaw: Math.PI / 2, h: 13, par: "weather=clear" }, noc: { x: 322, z: -76, yaw: 0, h: 22, par: "weather=rain&look=full,elewacje" }, rano: { x: 349, z: -83, yaw: -Math.PI / 2, h: 10, par: "weather=clear" }, pozno: { x: 349, z: -83, yaw: -Math.PI / 2, h: 16, par: "weather=clear" }, nocr: { x: 326, z: -88.5, yaw: Math.PI / 2, h: 22, par: "weather=clear" } };

const AZ = { p: 0, l: 0.75, r: -0.75, b: 1.57, c: -1.57, t: 3.14, u: 2.3, v: -2.3 }, ROOT = "/home/user/SpinalTap/.claude/worktrees/postacie-swiatlo";
let g = null, key = "", sc = "", reader = null, texts = null, kto = {}, G = null;
let vt = null; const { createServer: vite } = await import(ROOT + "/node_modules/vite/dist/node/index.js");
const teksty = async () => { reader ??= await openTextReader(ROOT); const n = new Map(await reader.read(readSources(ROOT)));
  vt ??= await vite({ root: ROOT, configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, watch: null, ws: false }, optimizeDeps: { noDiscovery: true } });
  vt.moduleGraph.invalidateAll(); await vt.ssrLoadModule("/tools/osm-import/src/tiles-install.ts"); const T = await vt.ssrLoadModule("/packages/engine/src/npr/toon-shader.ts"), D = await vt.ssrLoadModule("/packages/engine/src/npr/cloth-dent.ts");
  for (const k of [...n.keys()]) if (/TOON_(FRAGMENT|VERTEX)$/.test(k)) n.delete(k); n.set("TOON_VERTEX", T.TOON_VERTEX); n.set("TOON_FRAGMENT", D.dentedFragment(T.TOON_FRAGMENT)); return n; };
const zlec = async (o, say) => {
  const t0 = Date.now(), s = () => ((Date.now() - t0) / 1000).toFixed(0) + " s", [gdzie, rzad] = o.nazwa.split("-"); G = GDZIE[gdzie];
  const k = [o.dist, gdzie, o.q, o.par ?? ""].join();
  if (k !== key) { await g?.stop(); g = null; key = ""; sc = ""; texts = o.swap ? await teksty() : null; g = await openGame(o.dist, `${G.par}&crowd=off&traffic=off&quality=${o.q}${o.par ? "&" + o.par : ""}`, G.h, [720, 720], say); key = k; say("start " + s()); }
  else await setAsleep(g.page, false);
  if (o.swap && texts) { const n = await teksty(), p = [...n].filter(([a, v]) => texts.has(a) && texts.get(a) !== v).map(([name, to]) => ({ name, from: texts.get(name), to })); if (p.length) { const r = await swapTexts(g.page, p); say(`podmiana ${p.map((x) => x.name)} ${r.programs} ${r.errors.join("\n")} nieużyte ${r.unused} ${s()}`); if (r.errors.length) return; texts = n; } }
  if (o.cialo) { for (const h of o.godziny) { const y = await g.page.evaluate((h) => { const s = window.__seki; s.jump({ clock: { seconds: h * 3600 } }); s.step(1); s.teleport(531, -53, 0); s.step(2); return s.state().player.y; }, h);
      for (const [n, [deg, d, oh, ch, bok, fov, obr]] of Object.entries(o.cialo)) { const a = Math.PI / 2, sx = Math.cos(a) * bok, sz = -Math.sin(a) * bok; await g.page.evaluate((w) => { const s = window.__seki; s.teleport(531, -53, w); s.step(1); }, a - deg * Math.PI / 180 + (obr ?? 0));
        const png = await kadr(g.page, { oko: { x: 531 + Math.sin(a) * d + sx, y: y + oh, z: -53 + Math.cos(a) * d + sz }, cel: { x: 531 + sx, y: y + ch, z: -53 + sz }, fov }); mkdirSync(o.out, { recursive: true }); writeFileSync(`${o.out}/${n}-${h}${o.przyr ?? ""}.png`, Buffer.from(png.slice(png.indexOf(",") + 1), "base64")); say(n + h + " " + s()); } } sc = ""; return setAsleep(g.page, true); }
  if (o.nazwa !== sc || o.scena) { kto = {}; const obsada = []; Object.entries(RZAD[rzad]).forEach(([n, view], i) => { const d = (i - 2.5) * 0.9, x = G.yaw ? G.x : G.x + d, z = G.yaw ? G.z + d : G.z; kto[n] = [x, z]; obsada.push({ x, z, yaw: G.yaw, view }); });
    const back = G.yaw ? { x: G.x - Math.sign(G.yaw) * 3, z: G.z + 4 } : { x: G.x + 4, z: G.z - 3 }; kto.seki = [back.x, back.z]; say(JSON.stringify(await scena(g.page, { seki: { ...back, yaw: G.yaw }, obsada, pusto: 16, akt: o.akt }))); sc = o.nazwa; }
  if (o.eval) say(JSON.stringify(await g.page.evaluate(o.eval)));
  const y0 = await g.page.evaluate(() => window.__seki.state().player.y);
  mkdirSync(o.out, { recursive: true });
  for (const k of (o.lista || "").split("+").filter(Boolean)) {
    const [n, b, d, f] = k.split("-"); let r;
    if (n === "nogi") { const a = G.yaw + AZ[b[0]], m = +d / 10, [x, z] = kto[f]; r = { png: await kadr(g.page, { oko: { x: x + Math.sin(a) * m, y: y0 + 0.75, z: z + Math.cos(a) * m }, cel: { x, y: y0 + 0.6, z }, fov: 26 }) }; }
    else if (n === "rzad") { const m = +b / 10, si = Math.sin(G.yaw), c = Math.cos(G.yaw); r = { png: await kadr(g.page, { oko: { x: G.x + si * m, y: 1.3, z: G.z + c * m }, cel: { x: G.x, y: 0.95, z: G.z }, fov: +d || 48 }) }; }
    else if (rzad === "C") { const m = +d / 10, a = G.yaw + AZ[b[0]], [x, z] = kto[n]; r = { png: await kadr(g.page, { oko: { x: x + Math.sin(a) * m, y: 1.1, z: z + Math.cos(a) * m }, cel: { x, y: 0.85, z }, fov: 48 }) }; }
    else r = await glowa(g.page, { kto: kto[n], d: +d / 10, az: AZ[b[0]], el: b[1] === "g" ? 0.35 : b[1] === "d" ? -0.5 : 0, fov: +(f ?? 48), sam: 1, ...(o.prosto ? { prosto: 1 } : {}) });
    writeFileSync(`${o.out}/${o.q}-${o.nazwa}-${k}${o.przyr ?? ""}.png`, Buffer.from(r.png.slice(r.png.indexOf(",") + 1), "base64")); say(k + " " + s());
    for (const [war, kod] of Object.entries(o.warianty ?? {})) { await g.page.evaluate(kod); const png = await g.page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (s.frames() < od + 3) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }); writeFileSync(`${o.out}/${o.q}-${o.nazwa}-${k}-${war}.png`, Buffer.from(png.slice(png.indexOf(",") + 1), "base64")); say(war + " " + s()); }
  }
  if (o.film) { const [n, b, d] = o.film.kto.split("-"), dir = `${o.out}/film-${o.q}-${o.nazwa}-${n}`; mkdirSync(dir, { recursive: true });
    await glowa(g.page, { kto: kto[n], d: +d / 10, az: AZ[b[0]], el: 0, fov: 40, sam: 1 });
    await g.page.evaluate(([x, z, yaw]) => { const s = window.__seki, w = s.session.sim.world; window.__chodzi = [...w].filter((e) => e.view && Math.hypot(e.position.x - x, e.position.z - z) < 0.3); window.__idz = () => { for (const e of window.__chodzi) { e.home ??= { ...e.position }; e.position = { ...e.home }; e.prevPosition = { ...e.home }; e.yaw = e.prevYaw = yaw; e.velocity = { x: Math.sin(yaw) * 1.4, y: 0, z: Math.cos(yaw) * 1.4 }; } return window.__chodzi.length; }; return window.__idz(); }, [...kto[n], G.yaw]);
    for (let i = -6; i < o.film.n; i++) { const u = await g.page.evaluate(async ([dt, zapis]) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const od = s.frames(); s.step(Math.round(dt * 0.06)); window.__idz(); globalThis.__dt = dt; s.session.render?.(1); while (s.frames() === od) await kl(); globalThis.__dt = 0; return zapis ? s.capture() : null; }, [o.film.dt, i >= 0]);
      if (u) writeFileSync(`${dir}/${String(i).padStart(3, "0")}.png`, Buffer.from(u.slice(u.indexOf(",") + 1), "base64")); if (i % 10 === 0) say(`film ${n} ${i} ${s()}`); } }
  say("konsola: " + (konsola.splice(0).join(" | ") || "brak błędów")); await setAsleep(g.page, true);
};
let kol = Promise.resolve(), ostatnie = Date.now();
createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => { ostatnie = Date.now(); if (b === "stop") { r.end("stop\n"); return void kol.finally(async () => { await g?.stop(); process.exit(0); }); }
  kol = kol.then(async () => { try { await zlec(JSON.parse(b), (l) => r.write(l + "\n")); r.end("OK\n"); } catch (e) { r.end("BŁĄD " + e.stack + "\n"); } ostatnie = Date.now(); }); }); }).listen(+process.argv[2], "127.0.0.1");
setInterval(async () => { if (Date.now() - ostatnie > 25 * 60000) { await g?.stop(); process.exit(0); } }, 30000);
