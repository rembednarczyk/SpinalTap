import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { poseWeaponArms } from "../src/renderer/character-poses";
import { type CharacterRig, animateRig, buildHeroine, raiseWeapon, setWeaponDrawn, startDeath, startReload, startSwing } from "../src/renderer/characters";
import { poseMeleeArms, stepSwing } from "../src/renderer/melee-poses";

/* Which way a pose takes the arms, before a clip or the clothes have their say (G-2092, G-2093): the rig's left is -X. */

const DT = 1 / 60;
const armed = (): CharacterRig => {
  const scene = new Scene(new NullEngine());
  const rig = buildHeroine(scene, new ToonMaterials(scene), "seki");
  setWeaponDrawn(rig, true, true);
  return rig;
};
/** How far out from the body each upper arm is turned (radians), in across it negative. */
const outOf = (rig: CharacterRig): readonly [number, number] => [-rig.armL.rotation.z, rig.armR.rotation.z];

describe("the way of the arms", () => {
  it("the left hand comes in under the gun aimed, and to the magazine reloading", () => {
    const rig = armed();
    raiseWeapon(rig);
    for (let i = 0; i < 30; i++) poseWeaponArms(rig, 0, 0, DT);
    expect(outOf(rig)[0]).toBeCloseTo(-0.42, 1);
    startReload(rig, 1);
    for (let i = 0; i < 30; i++) poseWeaponArms(rig, 0, 0, DT);
    expect(outOf(rig)[0]).toBeCloseTo(-0.5, 1);
  });

  it("the left arm swings out for balance on a blow", () => {
    const rig = armed();
    startSwing(rig, 0, 0.2, 0.3);
    let most = 0;
    for (let i = 0; i < 12; i++) {
      stepSwing(rig, DT);
      rig.armL.rotation.z = 0;
      poseMeleeArms(rig, 0, DT, 0, 0);
      most = Math.max(most, outOf(rig)[0]);
    }
    expect(most).toBeGreaterThan(0.25);
  });

  it("both arms fall out from the body in death", () => {
    const rig = armed();
    startDeath(rig);
    for (let i = 0; i < 90; i++) animateRig(rig, 0, DT);
    for (const out of outOf(rig)) expect(out).toBeGreaterThan(0.5);
  });
});
