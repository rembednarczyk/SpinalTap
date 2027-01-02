import { it } from "vitest";
import { ANKLE_L, ANKLE_R, CROUCHED, DEG, HIPS, KNEE_L, KNEE_R, crouchCourse } from "./crouch-course";
it("s", { timeout: 200000 }, async () => {
  const c = await crouchCourse(); let id = 1;
  for (const way of [0, 90, 180, 270]) { const row: string[] = [];
    for (const at of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]) {
      const d = await crouchCourse();
      const f = d.go(60, at + 0.05, () => ({ speed: CROUCHED, crouch: 1, way: way * DEG }), 1);
      const nodes = ["C_Hips", "L_LowerLeg", "R_LowerLeg", "L_Foot", "R_Foot"].map((b) => d.stage.scene.getTransformNodeByName(`e1-m-J_Bip_${b}`)!);
      d.stage.views.despawn(d.id, true);
      let was = [HIPS, KNEE_L, KNEE_R, ANKLE_L, ANKLE_R].map((j) => f.at(-1)!.joints[j]!); let far = 0;
      for (let i = 0; i < 60; i++) { d.stage.views.update(1 / 60); d.rig.root.computeWorldMatrix(true); const now = nodes.map((n) => n.computeWorldMatrix(true).getTranslation().clone()); far = Math.max(far, ...now.map((p, k) => p.subtract(was[k]!).length())); was = now; }
      row.push((100 * far).toFixed(0)); d.close(); id++;
    }
    console.log("SM", way, row.join(" ")); }
  c.close();
});
