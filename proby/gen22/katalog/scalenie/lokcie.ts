// Największe zgięcia stawów w pozach tłumu (activity-poses.ts), lewa i prawa osobno, w stopniach. Tylko odczyt repo.
import { activityJoints, propsOf } from "/home/user/SpinalTap/packages/engine/src/renderer/activity-poses.ts";
const A = ["idle","smoke","phone","lean","sit","eat","drink","talk","watch","browse","sweep","carry_bag","carry_box","sell","cook","guard","terminal","sleep","dance","perform_circus","perform_music","work","wake"] as any[];
const d = (r: number) => Math.round((r * 180) / Math.PI);
for (const a of A) { try {
  const m = { eL: 0, eR: 0, aL: 0, aR: 0, k: 0, h: 0 };
  for (let t = 0; t < 60; t += 0.05) { const j = activityJoints(a, t); m.eL = Math.max(m.eL, -j.elbowL); m.eR = Math.max(m.eR, -j.elbowR); m.aL = Math.max(m.aL, Math.hypot(j.armLX, j.armLZ)); m.aR = Math.max(m.aR, Math.hypot(j.armRX, j.armRZ)); m.k = Math.max(m.k, j.kneeL, j.kneeR); m.h = Math.max(m.h, -j.legLX, -j.legRX); }
  console.log(a.padEnd(15), "łokieć L", d(m.eL), "P", d(m.eR), "| ramię L", d(m.aL), "P", d(m.aR), "| kolano", d(m.k), "biodro", d(m.h), "|", propsOf(a).join(","));
} catch (e) { console.log(a, "brak"); } }
console.log("COWER: łokieć", d(1.7), "ramię", d(2.3), "kolano", d(2.05), "biodro", d(1.25));
