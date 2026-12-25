// @ts-nocheck
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import * as A from "./finger-measure";
import * as B from "./zz-finger-base";
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
it("koszt", async () => {
  for (const [name, speed, act] of [["stoi", 0, null], ["chod", 1.4, null], ["trucht", 3.5, null], ["talk", 0, "talk"], ["idle", 0, "idle"]]) {
    const st = [B, A].map((m) => m.fingerStage(() => 999));
    const casts = ["seki", "mei", "hana", "ume", "tetsu", "kaito", "kurosawa", "hina"];
    for (const s of st) { casts.forEach((c, i) => s.views.spawn(i + 1, c === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast: c, umbrella: false }, A.STAND)); await s.ready(); if (act) casts.forEach((_, i) => s.acts.set(i + 1, act, {})); }
    let z = 0; const ratio = []; const t = [[], []];
    const block = (s, z0) => { const b = process.hrtime.bigint(); for (let f = 0; f < 6; f++) { const z = z0 + f * speed / 60; s.cam.set(0, 1.6, z - 4); casts.forEach((_, i) => s.views.move(i + 1, { ...A.STAND, position: { x: i, y: 0, z }, speed })); s.views.update(1 / 60); } return Number(process.hrtime.bigint() - b) / 6e3 / casts.length; };
    for (let k = 0; k < 500; k++) { const first = k % 2; const r = [0, 0]; for (const w of [first, 1 - first]) r[w] = block(st[w], z); z += speed / 10; if (k > 100) { ratio.push(r[1] / r[0]); t[0].push(r[0]); t[1].push(r[1]); } }
    appendFileSync(process.env.LOG, `${name} przed ${med(t[0]).toFixed(1)} us/postac po ${med(t[1]).toFixed(1)} mediana par ${((med(ratio) - 1) * 100).toFixed(1)}%\n`);
  }
}, 900000);
