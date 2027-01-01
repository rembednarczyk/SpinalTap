import { readFileSync, writeFileSync } from "node:fs";
let s=readFileSync("sw.mjs","utf8");
s=s.replace("return window.kab.shot(q); }, [s, B]);",`await window.kab.shot(q); const r = window.kab.renderer, out = []; const id = 1; const rig = r.characters.views.get(id).rig; const lo = r.characters.kit.loadouts; const st = lo.states.get(rig); const hol = st.stowage.holsterR;
 r.playEffect({ kind: "weapon", entityId: id, drawn: true }); let was = rig.drawn;
 for (let i = 0; i < 60; i++) { r.updateTransform(id, { position: { x: q.figs[0].at[0], y: 0, z: 0 }, yaw: q.figs[0].yaw, pitch: 0, speed: 0 }); r.frame(1 / 60); const hip = st.mounted.hip?.node.isEnabled(); const h = rig.gunHand ?? rig.grip; h.computeWorldMatrix(true); hol.computeWorldMatrix(true); const grip = st.mounted.hand?.node ?? h; grip.computeWorldMatrix?.(true); out.push([+rig.drawn.toFixed(2), Math.round(1000 * h.getAbsolutePosition().subtract(hol.getAbsolutePosition()).length()), h.getAbsolutePosition().subtract(hol.getAbsolutePosition()).asArray().map((x) => Math.round(x * 1000)).join()]); }
 console.log(JSON.stringify(out.filter((o,i)=>i<50&&i%2==0))); return out.filter((o) => o[0] > 0.2 && o[0] < 0.9); }, [s, B]); console.log(JSON.stringify(u)); continue;`);
writeFileSync("dob-run.mjs",s);
