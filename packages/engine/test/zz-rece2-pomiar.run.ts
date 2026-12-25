// @ts-nocheck scratch probe, not committed
import { appendFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { setWeaponDrawn, startStagger } from "../src/renderer/characters";
import { ArmClearance } from "./zz-clear";
import { STAND, fingerStage } from "./finger-measure";
const env = process.env;
const DT = 1 / 30;
const ALL = ["seki", "mei", "hina", "hana", "ume", "tetsu", "kaito", "kurosawa"];
const CASTS = (env.CASTS ?? ALL.join(",")).split(",");
const viewOf = (c) => (c === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast: c, umbrella: false });
const act = (a, speed = 0, n = 120, every = 6) => ({ act: a, speed, n, every });
const SC = {
  stoi: { speed: 0, n: 90, every: 10 }, chod: { speed: 1.4, n: 57, every: 3 }, trucht: { speed: 3.5, n: 35, every: 2 }, sprint: { speed: 5.95, n: 24, every: 1 }, idle: act("idle", 0, 90, 10),
  ranny0: { speed: 0, hurt: 1, warm: 60, n: 150, every: 8 }, ranny1: { speed: 1.4, hurt: 1, warm: 60, n: 60, every: 3 }, ranny3: { speed: 3, hurt: 1, warm: 60, n: 40, every: 2 },
  kuc0: { speed: 0, crouch: 1, n: 60, every: 10 }, kuc1: { speed: 1.4, crouch: 1, n: 50, every: 3 },
  bokL: { speed: 1.4, dir: [-1, 0], n: 40, every: 3 }, bokR: { speed: 1.4, dir: [1, 0], n: 40, every: 3 }, tyl: { speed: 1.4, dir: [0, -1], n: 40, every: 3 },
  obrL: { speed: 0, spin: -2.5, n: 60, every: 4 }, obrR: { speed: 0, spin: 2.5, n: 60, every: 4 },
  sit: act("sit"), sleep: act("sleep"), smoke: act("smoke", 0, 360, 12), terminal: act("terminal"), drink: act("drink", 0, 150, 5), phone: act("phone", 0, 150, 8), eat: act("eat", 0, 90, 5), sweep: act("sweep", 0, 80, 5), guard: act("guard"), watch: act("watch"), cook: act("cook"), talk: act("talk", 0, 300, 12), browse: act("browse", 0, 300, 15), sell: act("sell", 0, 300, 15), lean: act("lean"),
  music: act("perform_music", 0, 60, 6), circus: act("perform_circus", 0, 60, 6), paint: act("paint", 0, 90, 8), dance: act("dance", 0, 90, 5),
  torba0: act("carry_bag"), torba1: act("carry_bag", 1.3, 60, 4), skrz0: act("carry_box"), skrz1: act("carry_box", 1.3, 60, 4),
  tel2chod: { act: "phone", speed: 0, warm: 60, n: 45, every: 1, then: (o, i) => { if (i === 0) { o.speed = 1.4; o.act = null; } } },
  tel2chodB: { act: "phone", speed: 0, warm: 60, n: 45, every: 1, then: (o, i) => { if (i === 0) { o.speed = 1.4; } } },
  oglL: { speed: 0, n: 36, every: 1, then: (o, i, rig) => { if (i === 0) startStagger(rig, 0.35); } }, oglH: { speed: 0, n: 36, every: 1, then: (o, i, rig) => { if (i === 0) startStagger(rig, 0.7); } },
  skok: { speed: 0, n: 30, every: 1, then: (o, i) => { o.air = i < 21 ? 7 - i * 0.667 : undefined; } }, skokb: { speed: 3.5, n: 30, every: 1, then: (o, i) => { o.air = i < 21 ? 7 - i * 0.667 : undefined; } }, spada: { speed: 0, n: 30, every: 2, then: (o, i) => { o.air = -4 - i * 0.3; } },
};
const POZY = (env.POZY ?? Object.keys(SC).join(",")).split(",");
const SEEDS = (env.SEEDS ?? "11,12").split(",").map(Number);
it("mierzy", async () => {
  const AC = env.KTO === "przed" ? null : await import("../src/renderer/arm-clear");
  const stage = fingerStage(() => 999);
  const out = {};
  for (const cast of CASTS) for (const seed of SEEDS) for (const p of POZY) {
    const s = SC[p]; const o = { speed: s.speed, act: s.act ?? null };
    stage.views.despawn(seed, false); stage.acts.forget(seed);
    stage.views.spawn(seed, viewOf(cast), STAND); await stage.ready();
    const rig = stage.views.rigOf(seed);
    if (env.KURTKA) { const { GARMENT_CATALOG } = await import("@seki/core"); stage.views.setAppearance(seed, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG[env.KURTKA].look }, implants: [] }); await stage.views.kit.loadouts.dress.settled(); await stage.ready(); if (p === POZY[0]) appendFileSync(env.LOG, `${env.KURTKA} ${stage.views.kit.loadouts.dress.garments(rig)} ${stage.views.kit.loadouts.dress.attachments(rig).map((a) => a.id)} bare ${!!rig.armsOut.bare} luz ${rig.armsOut.room.arm.loose.toFixed(2)} kat ${rig.armsOut.walk.toFixed(3)} bez ${rig.armsOut.bare?.walk?.toFixed(3)}\n`); }
    if (cast === "seki") setWeaponDrawn(rig, !!env.PISTOLET, true);
    const own = new Set(rig.meshes);
    const under = (n) => n === rig.root || (!!n?.parent && under(n.parent));
    const held = (n) => !!n && n !== rig.root && (/_Hand$/.test(n.name) || held(n.parent));
    const meshes = stage.scene.meshes.filter((m) => under(m) && !own.has(m) && m.isEnabled() && !held(m.parent) && !m.name.endsWith("-cane"));
    const hips = stage.scene.transformNodes.find((n) => under(n) && n.name.endsWith("J_Bip_C_Hips"));
    const prefix = hips.name.replace("J_Bip_C_Hips", "");
    const arms = ArmClearance.of(meshes, prefix);
    const nodes = ["L", "R"].map((q) => stage.scene.transformNodes.find((n) => under(n) && n.name === `${prefix}J_Bip_${q}_Hand`));
    const inBody = stage.scene.transformNodes.find((n) => under(n) && n.name === `${prefix}J_Bip_C_Hips`);
    let x = 0, z = 0, yaw = 0; const was = [null, null]; const wasW = [null, null]; const w = { hand: [0, 0], fore: [0, 0], near: [9, 9], far: [0, 0], sum: [0, 0], cnt: 0, kat: [0, 0], katm: [0, 0], fk: [0, 0], jump: [0, 0], swiat: [0, 0], into: ["", "", "", ""], at: [0, 0, 0, 0], palms: [] };
    const warm = s.warm ?? 45;
    for (let i = -warm; i < s.n; i++) {
      if (i === 0) globalThis.__min = undefined;
      if (i >= 0 && s.then) s.then(o, i, rig);
      const [dx, dz] = s.dir ?? [0, 1];
      x += o.speed * DT * dx; z += o.speed * DT * dz; if (s.spin) yaw += s.spin * DT;
      stage.cam.set(x, 1.6, z - 4);
      if ((stage.acts.activityOf(seed) ?? null) !== o.act) stage.acts.set(seed, o.act, {});
      stage.views.move(seed, { ...STAND, position: { x, y: 0, z }, yaw, speed: o.speed, ...(s.crouch ? { crouch: s.crouch } : {}), ...(s.hurt ? { hurt: s.hurt } : {}), ...(o.air !== undefined ? { air: o.air } : {}) });
      stage.views.update(DT);
      const inv = rig.root.computeWorldMatrix(true).clone().invert();
      nodes.forEach((n, k) => { const c = []; for (let q = n; q; q = q.parent) c.push(q); for (const q of c.reverse()) q.computeWorldMatrix(true); const at = Vector3.TransformCoordinates(n.getAbsolutePosition(), inv); if (was[k] && i > 0 - (s.then ? 1 : 0)) w.jump[k] = Math.max(w.jump[k], Vector3.Distance(at, was[k])); was[k] = at; const wo = n.getAbsolutePosition().clone(); if (wasW[k] && i > 0 - (s.then ? 1 : 0)) w.swiat[k] = Math.max(w.swiat[k], Vector3.Distance(wo, wasW[k])); wasW[k] = wo; });
      if (env.PRZOD && i >= 0) { w.przod ??= [[-9], [-9]]; for (const k of [0, 1]) { const el = stage.scene.transformNodes.find((n) => under(n) && n.name === `${prefix}J_Bip_${"LR"[k]}_LowerArm`); const e = Vector3.TransformCoordinates(el.computeWorldMatrix(true).getTranslation(), inv); const m1 = stage.scene.transformNodes.find((n) => under(n) && n.name === `${prefix}J_Bip_${"LR"[k]}_Middle1`); const t = Vector3.TransformCoordinates(m1.computeWorldMatrix(true).getTranslation(), inv); if (t.z > w.przod[k][0]) w.przod[k] = [t.z, Math.abs(t.x), Math.abs(e.x)]; } }
      if (env.PALMS && i >= 0) w.palms.push(was.flatMap((v) => v.asArray().map((q) => +q.toFixed(4))));
      if (env.NOREAD || i < 0 || i % s.every) continue;
      const r = arms.read(); w.cnt++;
      if (env.DLON) { const b = rig.body.computeWorldMatrix(true).clone().invert(); const u = rig.armsOut.room.arm.upper / rig.reach.upper; const Q = (n) => n.rotationQuaternion ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z); for (const a of arms.arms.filter((a) => a.part === "hand")) { const k = a.side; const H = Q([rig.armL, rig.armR][k]).multiply(Q([rig.elbowL, rig.elbowR][k])).multiply(Q([rig.wristL, rig.wristR][k])); const inv = Quaternion.Inverse(H); const wr = Vector3.TransformCoordinates(nodes[k].getAbsolutePosition(), b); for (const [pc, vi] of a.points) { const v = Vector3.TransformCoordinates(ArmClearance.place(pc, vi), b).subtract(wr).applyRotationQuaternion(inv).scale(u); const d = Math.round(-v.y * 50), z = Math.round(v.z / 0.03); const key = d + "," + z; w.dlon ??= [{}, {}]; (w.palce ??= [{}, {}])[k][i] = Array.from({ length: 6 }, (_, q) => (rig.hands.fingers[k * 6 + q] + (rig.hands.fist[k] - rig.hands.fingers[k * 6 + q]) * rig.hands.hold[k]).toFixed(2)).join(' '); const pr = ((w.prof ??= [{}, {}])[k][i] ??= {}); if (z >= -1 && z <= 3) { const o = v.x * (k ? -1 : 1); if (!(pr[d] && pr[d][0] >= o)) pr[d] = [o, v.z]; } w.dlon[k][key] = Math.max(w.dlon[k][key] ?? -9, v.x * (k ? -1 : 1)); } } }
      { const b = rig.body.computeWorldMatrix(true).clone().invert(); for (const k of [0, 1]) { const q = (n) => { const t = stage.scene.transformNodes.find((m) => under(m) && m.name === `${prefix}J_Bip_${"LR"[k]}_${n}`); return Vector3.TransformCoordinates(t.computeWorldMatrix(true).getTranslation(), b); }; const [u, l, h] = ["UpperArm", "LowerArm", "Hand"].map(q); const d = l.subtract(u), e = h.subtract(l), sg = k ? 1 : -1; const a = Math.asin(sg * d.x / d.length()) * 57.3, f = Math.asin(sg * e.x / e.length()) * 57.3; w.kat[k] += a; w.katm[k] = Math.max(w.katm[k], a); w.fk[k] += f; (w.pg ??= [9, 9])[k] = Math.min(w.pg[k], r.fore[k].gap); w.sum[k] += Math.min(0.12, r.hand[k].gap); (w.przebieg ??= [[], []])[k].push([r.hand[k].gap, r.hand[k].depth, a, f, h.x * sg, h.z].map((v, i) => i < 2 || i > 3 ? Math.round(v * 1000) : Math.round(v))); } }
      for (const k of [0, 1]) { for (const [j, part] of ["hand", "fore"].entries()) { if (r[part][k].depth > w[part][k]) { w[part][k] = r[part][k].depth; w.into[j * 2 + k] = `${r[part][k].of}>${r[part][k].into}`.replace(/e\d+-m-/g, ""); w.at[j * 2 + k] = i; } if (env.GDZIE && r[part][k].depth > 0.0005) { const b = rig.body.computeWorldMatrix(true).clone().invert(); const q = Vector3.TransformCoordinates(r[part][k].p, b); const sh = rig.reach.shoulderL; const u = rig.armsOut.room.arm.upper / rig.reach.upper; AC.readLegs(rig); const g = new Vector3(); const hipY = (sh.y - rig.hips) * u; const d = AC.distanceOf(rig.armsOut.room, rig, hipY, k, new Vector3(q.x * u, (sh.y - q.y) * u, (q.z - sh.z) * u), g); const E = (n) => { const Q = n.rotationQuaternion ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z); const e = Q.toEulerAngles(); return [e.x, e.y, e.z].map((v) => (v * 57.3).toFixed(0)).join('/'); }; appendFileSync(env.LOG, `  ${p} i ${i} ${'LP'[k]} ${part} w ${(r[part][k].depth * 1000).toFixed(0)} mm (${r[part][k].into.replace(/.*-m-/, '')}) x ${(q.x * u).toFixed(3)} y ${((sh.y - q.y) * u).toFixed(3)} z ${((q.z - sh.z) * u).toFixed(3)} pole ${(d * 1000).toFixed(0)} legL ${E(rig.legL)} legR ${E(rig.legR)} hipY ${hipY.toFixed(3)} cialo ${E(rig.body)}\n`); } } w.near[k] = Math.min(w.near[k], r.hand[k].gap); w.far[k] = Math.max(w.far[k], r.hand[k].gap); }
    }
    if (env.DLON) for (const k of [0, 1]) for (const i of Object.keys(w.palce[k])) appendFileSync(env.LOG, `${p} ${cast} ${'LP'[k]} ${i} palce ${w.palce[k][i]} | ` + Object.entries(w.prof[k][i]).map(([d, v]) => `${d * 2}:${Math.round(v[0] * 1000)}@${Math.round(v[1] * 1000)}`).join(' ') + '\n');
    if (env.DBG) appendFileSync(env.LOG, 'L ' + globalThis.__dbg[0] + '\nP ' + globalThis.__dbg[1] + '\n');
    if (env.PRZOD) appendFileSync(env.LOG, `${p} ${cast} przod L ${w.przod?.[0]?.map((v) => v.toFixed(3))} P ${w.przod?.[1]?.map((v) => v.toFixed(3))}\n`);
    if (env.TOR) for (const k of [0, 1]) appendFileSync(env.LOG, 'LP'[k] + ' ' + w.przebieg[k].map((v) => v.join(',')).join(' | ') + '\n');
    w.min = globalThis.__min; globalThis.__min = undefined; if (env.MIN) appendFileSync(env.LOG, `${p} ${cast} min ${(w.min ?? []).map((v) => (v * 1000).toFixed(0)).join(" ")}\n`);
    out[`${p}|${cast}|${seed}`] = w;
    const mm = (v) => String(Math.round(v * 1000)).padStart(4);
    appendFileSync(env.LOG, `${p.padEnd(9)} ${cast.padEnd(8)} ${seed} dlon ${mm(w.hand[0])}${mm(w.hand[1])} przedr ${mm(w.fore[0])}${mm(w.fore[1])} pg ${mm(w.pg[0])}${mm(w.pg[1])} odst ${mm(w.near[0])}${mm(w.near[1])} max ${mm(w.far[0])}${mm(w.far[1])} sr ${mm(w.sum[0]/w.cnt)}${mm(w.sum[1]/w.cnt)} kat ${w.kat.map((v)=>(v/w.cnt).toFixed(0)).join('/')} max ${w.katm.map((v)=>v.toFixed(0)).join('/')} przedr ${w.fk.map((v)=>(v/w.cnt).toFixed(0)).join('/')} skok ${mm(w.jump[0])}${mm(w.jump[1])} sw ${mm(w.swiat[0])}${mm(w.swiat[1])} | ${w.into.join(" ; ")} @${w.at.join(",")} ${w.gdzie ? JSON.stringify(w.gdzie) : ""}\n`);
  }
  if (env.OUT) writeFileSync(env.OUT, JSON.stringify(out));
}, 1200000);
