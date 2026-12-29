import { createRequire } from "node:module"; import { readFileSync, readdirSync } from "node:fs"; import { pathToFileURL } from "node:url";
const r = createRequire("/home/user/SpinalTap/tools/animations/package.json");
const p = r.resolve("three"); const THREE = await import(pathToFileURL(p.replace(/three\.cjs$/, "three.module.js")).href);
const { FBXLoader } = await import(pathToFileURL(p.replace(/build\/three\.(cjs|module\.js)$/, "examples/jsm/loaders/FBXLoader.js")).href);
const D = 180 / Math.PI, V = THREE.Vector3, Q = THREE.Quaternion, down = new V(0, -1, 0);
const wq = (n) => n.getWorldQuaternion(new Q()), wp = (n) => n.getWorldPosition(new V());
const dir = (a, b) => wp(b).sub(wp(a)).normalize(); const sw = (d) => new Q().setFromUnitVectors(down, d);
const pct = (a, k) => { a = [...a].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(k * a.length))].toFixed(0) : "-"; };
for (const [f, a, z] of [["Getting Up.fbx", 1.2, 6.2], ["Stand Up.fbx", 0, 99]]) {
  const buf = readFileSync(`/root/mixamo/wstawanie/${f}`); const g = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), "");
  const N = {}; g.traverse((o) => { N[o.name.replace(/^mixamorig/, "")] ??= o; }); g.updateMatrixWorld(true);
  const B = {}; for (const k in N) B[k] = wq(N[k]); const T = {}; for (const s of ["Left", "Right"]) T[s] = new Q().setFromUnitVectors(dir(N[s + "Arm"], N[s + "ForeArm"]), down);
  const m = new THREE.AnimationMixer(g), c = g.animations[0]; m.clipAction(c).play(); console.log(f, c.duration.toFixed(2), "| czas: strona wysokość nadgarstka/kłykci cm, dłoń względem płaskiej: źródło -> gra, zgięcie nadgarstka, pochylenie przedramienia");
  const z2 = Math.min(z, c.duration - .01);
  for (let t = a; t < z2; t += 0.2) { m.setTime(t); g.updateMatrixWorld(true); const C = wq(N.Spine2).multiply(B.Spine2.clone().invert()), inv = C.clone().invert(); const row = [];
    for (const s of ["Left", "Right"]) { const h0 = wp(N[s + "Hand"]).y, h1 = wp(N[s + "HandMiddle1"]).y; if (Math.min(h0, h1) > 14) continue;
      const d = (x, y) => dir(N[s + x], N[s + y]); const w1 = d("Arm", "ForeArm"), w2 = d("ForeArm", "Hand"), w3 = d("Hand", "HandMiddle1");
      const U = sw(w1.clone().applyQuaternion(inv)), L = sw(w2.clone().applyQuaternion(inv).applyQuaternion(U.clone().invert())), UL = U.clone().multiply(L), H = sw(w3.clone().applyQuaternion(inv).applyQuaternion(UL.clone().invert()));
      const src = down.clone().applyQuaternion(wq(N[s + "Hand"]).multiply(B[s + "Hand"].clone().invert())); const game = down.clone().applyQuaternion(C.clone().multiply(UL).multiply(H).multiply(T[s]));
      row.push(`${s[0]} ${h0.toFixed(0)}/${h1.toFixed(0)} ${(src.angleTo(down) * D).toFixed(0)}->${(game.angleTo(down) * D).toFixed(0)} zg ${(w2.angleTo(w3) * D).toFixed(0)} poch ${(w2.angleTo(down) * D).toFixed(0)}`); }
    if (row.length) console.log(t.toFixed(1), row.join(" || ")); }
}
