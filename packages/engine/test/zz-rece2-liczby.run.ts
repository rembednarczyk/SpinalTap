// @ts-nocheck
import { appendFileSync } from "node:fs";
import { it, vi } from "vitest";
import { setWeaponDrawn, startStagger } from "../src/renderer/characters";
import { armScene, CAST } from "./arm-scene";
const P = {
  stoi: [{}, 45, 110, 11], chod: [{ speed: 1.4 }, 45, 30, 2], idle: [{ activity: "idle" }, 45, 110, 11], talk: [{ activity: "talk" }, 45, 220, 20],
  ranny1: [{ speed: 1.4, with: { hurt: 1 } }, 60, 36, 3], ranny0: [{ with: { hurt: 1 } }, 60, 60, 8], kuc1: [{ speed: 1.4, with: { crouch: 1 } }, 45, 30, 3], bok: [{ speed: 1.4, way: [-1, 0] }, 45, 30, 3], obr: [{ spin: -2.5 }, 45, 40, 4],
  sit: [{ activity: "sit" }, 45, 40, 10], smoke: [{ activity: "smoke" }, 45, 240, 12], terminal: [{ activity: "terminal" }, 45, 40, 10], drink: [{ activity: "drink" }, 45, 150, 10],
  torba0: [{ activity: "carry_bag" }, 45, 40, 10], torba1: [{ activity: "carry_bag", speed: 1.3 }, 45, 32, 4], skrz0: [{ activity: "carry_box" }, 45, 40, 10], skrz1: [{ activity: "carry_box", speed: 1.3 }, 45, 32, 4],
  tel2: [(i) => (i < 5 ? { activity: "phone" } : { speed: 1.4 }), 45, 90, 45, { activity: "phone" }], telstoi: [(i) => (i < 5 ? { activity: "phone" } : {}), 45, 90, 45, { activity: "phone" }], chod3: [{ speed: 1.4 }, 60, 60, 30], tel: [(i) => (i < 5 ? { activity: "phone" } : { speed: 1.4 }), 45, 45, 1, { activity: "phone" }],
  chod2: [{ speed: 1.4 }, 150, 60, 2], ogl: [{}, 45, 24, 1], skok: [(i) => ({ with: i < 21 ? { air: 7 - i * 0.667 } : {} }), 30, 26, 1, {}],
};
it("liczby", async () => {
  const s = armScene();
  for (const c of (process.env.CASTS ?? CAST.join()).split(",")) for (const p of (process.env.POZY ?? Object.keys(P).join()).split(",")) {
    const [doing, warm, n, every, first] = P[p]; const d = await s.dressed(c, +(process.env.SEED ?? 1));
    if (c === "seki") setWeaponDrawn(d.rig, false, true);
    s.go(d, first ?? doing, warm);
    const w = s.watch(d, doing, n, every, p === "ogl" ? (i) => { if (i === 0) startStagger(d.rig, 0.7); } : undefined);
    const m = (v) => v.map((q) => Math.round(q * 1000)).join("/");
    appendFileSync(process.env.LOG, `${p.padEnd(8)} ${c.padEnd(8)} dlon ${m(w.hand)} przedr ${m(w.fore)} near ${m(w.near)} far ${m(w.far)} mean ${m(w.mean)} out ${w.out.map((q) => q.toFixed(1)).join("/")} jump ${m(w.jump)} ${w.into.join(";").replace(/e\d+-m-/g, "")}\n`);
    s.leave(d);
  }
}, 1200000);
