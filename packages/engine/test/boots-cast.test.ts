import { afterAll, describe, expect, it } from "vitest";
import { buildCivilian } from "../src/renderer/characters";
import { GAME, dressed } from "./boots-cast";
import { disposeModelScenes } from "./game-models";

/*
 * Files of the shared project run one after another in one worker, with their helpers kept: a stage another file closed
 * (`disposeModelScenes` closes them all) gave the next file a model with no root node.
 */
describe("the dressed cast's stage", () => {
  afterAll(disposeModelScenes);
  it("is made anew once a test file before has closed it", async () => {
    const spec = GAME.pools!.civilian![0]!;
    await dressed(spec, buildCivilian, 0, "nothing");
    disposeModelScenes();
    const { rig } = await dressed(spec, buildCivilian, 0, "nothing");
    expect(rig.root.getScene().isDisposed).toBe(false);
  });
});
