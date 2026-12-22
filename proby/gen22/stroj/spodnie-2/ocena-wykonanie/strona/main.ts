// Podglad postaci: prawdziwy BabylonRenderer gry (toon, line art, grading, cien, retarget, klipy), bez symulacji i bez miasta.
import { BabylonRenderer, Stage } from "@seki/engine";
import { Vector3 as ax_ } from "@babylonjs/core/Maths/math.vector";
type V = { x: number; y: number; z: number };
type Spec = { url: string; scale?: number; dress?: unknown; variant?: number; yaw?: number };
type Cell = {
  label: string; pos: V; target: V; fov?: number;
  who?: Record<string, { at?: V; yaw?: number; speed?: number; crouch?: number; hurt?: number; dead?: boolean; unconscious?: boolean; activity?: string | null; app?: any; drawn?: boolean; aim?: number; guard?: number }>;
  steps?: number; face?: Record<string, number>; same?: boolean;
  /** Kamera twarzy: odleglosc i kat od kosci glowy badanego. */ head?: { d: number; a: number };
};
type Sheet = { w: number; h: number; cols: number; cells: Cell[]; day?: number; /** Rozmiar obrazu gry, z ktorego wycinany jest srodek crop x crop*h/w. */ rw?: number; rh?: number; crop?: number };
let seed = 1;
Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); // te same obrazy z dwoch przebiegow
const params = new URLSearchParams(location.search);
const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const t0 = performance.now();
const log: Record<string, number> = {};
const stage = new Stage(canvas, { reference: false, quality: (params.get("quality") ?? "high") as "high" });
const r = new BabylonRenderer(stage, { world: [], farCity: false, fogScale: 0.35, cityKit: null, cityProps: null, detailTextures: null }) as any;
for (const m of r.farCity.meshes) m.setEnabled(false);
r.setWeather({ rain: 0, wetness: 0, cloud: 0.4, fog: 0, smog: 0 } as any);
r.loading.stepped = true;
log.renderer = performance.now() - t0;
const FAR = { x: 0, y: 0, z: -300 };
const ids = new Map<string, number>(); const extra: number[] = [];
const tr = (at: V, o: any = {}) => ({ position: at, yaw: o.yaw ?? 0, pitch: o.pitch ?? 0, speed: o.speed ?? 0, ...(o.crouch ? { crouch: o.crouch } : {}), ...(o.hurt ? { hurt: o.hurt } : {}), ...(o.aim ? { aim: o.aim } : {}), ...(o.guard ? { guard: o.guard } : {}), ...(o.unconscious ? { unconscious: true } : {}) });
r.spawn(900, { kind: "block", size: { x: 80, y: 0.2, z: 80 }, material: "asphalt" }, { position: { x: 0, y: -0.1, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
const spawn = (k: string, id: number, t: any) => {
  r.spawn(id, k === "heroine" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", umbrella: false, cast: k }, t);
  if (k === "heroine") r.playEffect({ kind: "weapon", entityId: id, drawn: false, instant: true });
};
let raw: any = null; // plik bez szkieletu humanoidalnego: pokazany jako nieruchoma bryla w tych samych materialach
const nap = (ms: number) => new Promise((f) => setTimeout(f, ms));
const models = () => r.characters.modelCounts;
const api = {
  ready: true, log,
  /** cast: klucz obsady -> wpis manifestu; "heroine" to Seki. */
  async load(manifest: any, keys: string[]) {
    const t = performance.now();
    r.loading.setCharacterModels(manifest); r.loading.setWeaponModels(Object.fromEntries(["pistol", "revolver", "smg", "shotgun", "rifle", "baton", "blade"].map((k) => [k, `${location.origin}/gra/weapons/${k}.glb`])));
    let id = 1;
    for (const k of keys) {
      ids.set(k, id);
      spawn(k, id, tr({ ...FAR, x: id * 3 }));
      id++;
    }
    while (models().loading > 0) await nap(20);
    log.models = performance.now() - t;
    const out: any = { loading: models(), files: {} };
    for (const [k, i] of ids) {
      const d = r.characters.models.of(r.characters.rigOf(i));
      out.files[k] = d ? { headHeight: d.retarget.headHeight, hipHeight: d.retarget.hipHeight, masculine: d.retarget.masculine, reach: { upper: d.retarget.reach.upper, fore: d.retarget.reach.fore }, meshes: d.model.meshes.filter((m: any) => m.getTotalVertices() > 0).length, face: d.model.face ? ["blink", "a", "i", "u", "e", "o"].filter((s) => d.model.face.has(s)) : null, springs: !!d.springs, fingers: d.retarget.fingers.length } : null;
    }
    if (keys.includes("mori") && (out.files.mori === null || out.files.mori.headHeight < 0.3)) { raw = await r.characters.library.instantiate(manifest.cast.mori, "raw"); out.surowy = true; for (const m of raw.meshes) if (m.getTotalVertices() > 0) r.shadow.addCaster(m); }
    return out;
  },
  async sheet(s: Sheet): Promise<string> {
    const t = performance.now();
    const [rw, rh] = [s.rw ?? s.w, s.rh ?? s.h];
    canvas.style.width = `${rw}px`; canvas.style.height = `${rh}px`;
    stage.engine.setSize(rw, rh);
    const day = s.day ?? 0;
    r.playEffect({ kind: "time-of-day", daylight: day, hour: day > 0.5 ? 13 : 22 });
    const rows = Math.ceil(s.cells.length / s.cols);
    const out = document.createElement("canvas"); out.width = s.w * s.cols; out.height = s.h * rows;
    const g = out.getContext("2d")!; g.font = "16px sans-serif";
    let i = 0;
    for (const c of s.cells) {
      // Kazda komorka zaczyna od swiezej postaci (model wraca z puli od razu), wiec poza nie zalezy od poprzedniej komorki.
      if (!c.same) for (const [k, id] of ids) {
        const w = c.who?.[k];
        r.despawn(id, "unloaded");
        if (k === "mori" && raw) { raw.root.position.set(w?.at?.x ?? 0, 0, w ? (w.at?.z ?? 0) : -300); continue; }
        if (!w) continue;
        spawn(k, id, tr(w.at ?? { x: 0, y: 0, z: 0 }, w));
        r.setActivity(id, w.activity ?? null);
        if (w.app) { r.setAppearance(id, w.app); for (let q = 0; q < 6; q++) { await nap(60); } r.playEffect({ kind: "weapon", entityId: id, drawn: !!w.drawn, instant: true }); }
      }
      for (const id of extra) r.despawn(id, "unloaded"); extra.length = 0;
      for (const [q, e] of ((c as any).tlum ?? []).entries()) { const id = 500 + q; r.spawn(id, e.enemy ? { kind: "enemy", preset: e.enemy } : e.npc ? { kind: "npc", preset: e.npc, umbrella: false } : { kind: "crowd", look: e.look, umbrella: false }, tr(e.at, e)); r.setActivity(id, null); extra.push(id); }
      while (models().loading > 0) await nap(10);
      const cam = r.rig.camera;
      if ((c as any).fpp) { r.rig.setReferenceView(null); r.setCameraMode("fpp"); r.attachCamera(ids.get("heroine")!); r.rig.setLook?.(0, (c as any).pitch ?? 0); } else r.rig.setReferenceView(c.pos, c.target);
      const n = c.steps ?? 12;
      for (let k = 0; k < n; k++) { if ((c as any).fx?.[k]) r.playEffect({ entityId: ids.get("heroine")!, ...(c as any).fx[k] }); r.frame(1 / 30); }
      if (c.fov) cam.fov = c.fov;
      if (c.head) {
        const d = r.characters.models.of(r.characters.rigOf(ids.get((c.head as any).k ?? "heroine")!));
        const bone = d?.retarget.anchors.get("head")?.bone; bone?.computeWorldMatrix(true);
        const p = bone?.getAbsolutePosition() ?? { x: 0, y: 1.5, z: 0 };
        const a = (c.head.a * Math.PI) / 180;
        r.rig.setReferenceView({ x: p.x + Math.sin(a) * c.head.d, y: p.y + 0.07, z: p.z + Math.cos(a) * c.head.d }, { x: p.x, y: p.y + 0.07, z: p.z });
        r.frame(0); if (c.fov) cam.fov = c.fov;
      }
      for (const [k, id] of ids) {
        const f = r.characters.models.of(r.characters.rigOf(id))?.model.face;
        if (!f || !c.who?.[k]) continue;
        for (const v of ["blink", "a", "i", "u", "e", "o"]) f.weights.set(v, c.face?.[v] ?? 0);
        f.apply();
      }
      if ((c as any).bones) { const d = r.characters.models.of(r.characters.rigOf(ids.get("heroine")!)); const names: string[] = [];
        const all = [d.model.root, ...d.model.root.getDescendants(false)];
        for (const [nm, ax, deg] of (c as any).bones) { const b = all.find((x: any) => x.name === nm || x.name.endsWith(nm)); if (!b) { (log as any)["brak_" + nm] = 1; continue; } b.computeWorldMatrix(true);
          b.rotate(new ax_(ax[0], ax[1], ax[2]), (deg * Math.PI) / 180, 0); names.push(b.name); } (log as any).bones = names.join(); }
      { const d = ids.has("heroine") ? r.characters.models.of(r.characters.rigOf(ids.get("heroine")!)) : null; // kat zgiecia kolan
        if (d && c.who?.heroine) { const all = [d.model.root, ...d.model.root.getDescendants(false)]; const P = (n: string) => { const b = all.find((x: any) => x.name === n || x.name.endsWith(n)); b?.computeWorldMatrix(true); return b?.getAbsolutePosition(); };
          const kat = (s: string) => { const [u, l, f] = ["UpperLeg", "LowerLeg", "Foot"].map((n) => P("J_Bip_" + s + "_" + n)); if (!u || !l || !f) return -1; const p = l.subtract(u).normalize(), q = f.subtract(l).normalize(); return Math.round((Math.acos(Math.min(1, p.x * q.x + p.y * q.y + p.z * q.z)) * 180) / Math.PI); };
          ((log as any).kolana ??= []).push([kat("L"), kat("R")]); } }
      stage.scene.render();
      const w0 = performance.now();
      for (let tries = 0; !stage.scene.isReady() && tries < 600; tries++) await nap(20);
      const waited = performance.now() - w0;
      if (waited > 30) { stage.scene.render(); log.shaders = (log.shaders ?? 0) + waited; }
      const [x, y] = [(i % s.cols) * s.w, Math.floor(i / s.cols) * s.h];
      if (s.crop) { const [cw, ch] = [s.crop, (s.crop * s.h) / s.w]; g.imageSmoothingEnabled = false; g.drawImage(canvas, (rw - cw) / 2, (rh - ch) / 2, cw, ch, x, y, s.w, s.h); }
      else g.drawImage(canvas, x, y);
      if (c.label) g.fillStyle = "rgba(0,0,0,.6)"; if (c.label) g.fillRect(x, y, g.measureText(c.label).width + 12, 24);
      g.fillStyle = "#fff"; g.fillText(c.label, x + 6, y + 17);
      i++;
    }
    log.lastSheet = performance.now() - t;
    return out.toDataURL("image/png");
  },
};
(window as any).__podglad = api;
