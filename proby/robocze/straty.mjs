import { createRequire } from "node:module"; import { readFileSync, readdirSync } from "node:fs"; import { pathToFileURL } from "node:url";
const r = createRequire("/home/user/SpinalTap/tools/animations/package.json");
const p = r.resolve("three"); const THREE = await import(pathToFileURL(p.replace(/three\.cjs$/, "three.module.js")).href);
const { FBXLoader } = await import(pathToFileURL(p.replace(/build\/three\.(cjs|module\.js)$/, "examples/jsm/loaders/FBXLoader.js")).href);
const D = 180 / Math.PI, V = THREE.Vector3, Q = THREE.Quaternion, down = new V(0, -1, 0);
const wq = (n) => n.getWorldQuaternion(new Q()), wp = (n) => n.getWorldPosition(new V());
const dir = (a, b) => wp(b).sub(wp(a)).normalize(); const sw = (d) => new Q().setFromUnitVectors(down, d);
const pct = (a, k) => { a = [...a].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(k * a.length))].toFixed(0) : "-"; };
const all = {};
for (const dirn of ["Action Adventure Pack", "Female Locomotion Pack"]) for (const f of readdirSync(`/root/mixamo/${dirn}`)) {
  if (f.startsWith("X Bot")) continue;
  const buf = readFileSync(`/root/mixamo/${dirn}/${f}`); let g; try { g = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), ""); } catch (e) { console.log(f, "NIECZYTELNY", buf.length); continue; }
  const N = {}; g.traverse((o) => { const n = o.name.replace(/^mixamorig/, ""); N[n] ??= o; }); g.updateMatrixWorld(true);
  const B = {}; for (const k in N) B[k] = { w: wq(N[k]), l: N[k].quaternion.clone() };
  const rest = {}; for (const s of ["Left", "Right"]) { const T = new Q().setFromUnitVectors(dir(N[s + "Arm"], N[s + "ForeArm"]), down); rest[s] = T.multiply(B[s + "Hand"].w); }
  const m = new THREE.AnimationMixer(g), c = g.animations[0]; m.clipAction(c).play(); const out = { dlon: [], obojczyk: [], stopaBok: [], palceStop: [], szyja: [], kregi: [] };
  const n = Math.min(60, Math.max(8, Math.round(c.duration * 15)));
  for (let i = 0; i < n; i++) { m.setTime((i * c.duration) / n); g.updateMatrixWorld(true);
    const C = wq(N.Spine2).multiply(B.Spine2.w.clone().invert());
    for (const s of ["Left", "Right"]) {
      const inv = C.clone().invert(); const a = dir(N[s + "Arm"], N[s + "ForeArm"]).applyQuaternion(inv), b = dir(N[s + "ForeArm"], N[s + "Hand"]).applyQuaternion(inv), h = dir(N[s + "Hand"], N[s + "HandMiddle1"]).applyQuaternion(inv);
      const U = sw(a), L = sw(b.applyQuaternion(U.clone().invert())), UL = U.clone().multiply(L), H = sw(h.applyQuaternion(UL.clone().invert()));
      out.dlon.push(C.clone().multiply(UL).multiply(H).multiply(rest[s]).angleTo(wq(N[s + "Hand"])) * D);
      out.obojczyk.push(N[s + "Shoulder"].quaternion.angleTo(B[s + "Shoulder"].l) * D);
      const foot = B[s + "Foot"].l.clone().invert().multiply(N[s + "Foot"].quaternion); const tw = new Q(foot.x, 0, 0, foot.w).normalize(); out.stopaBok.push(tw.angleTo(foot) * D);
      out.palceStop.push(N[s + "ToeBase"].quaternion.angleTo(B[s + "ToeBase"].l) * D);
    }
    out.szyja.push(N.Neck.quaternion.angleTo(B.Neck.l) * D);
  }
  for (const k in out) (all[k] ??= []).push(...out[k]);
  console.log(f.padEnd(28), "dłoń", pct(out.dlon, .5), pct(out.dlon, .99), "| obojczyk", pct(out.obojczyk, .5), pct(out.obojczyk, .99), "| stopa bok", pct(out.stopaBok, .5), pct(out.stopaBok, .99), "| palce stóp", pct(out.palceStop, .5), pct(out.palceStop, .99));
}
console.log("RAZEM"); for (const k in all) if (all[k].length) console.log(k, "mediana", pct(all[k], .5), "p90", pct(all[k], .9), "max", pct(all[k], .999));
