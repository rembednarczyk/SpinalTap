/** The straight pose of the reference views: a character file as it was modelled, in place of the game's clip. */

interface Vector {
  readonly x: number;
}
interface Turn {
  set(x: number, y: number, z: number, w: number): unknown;
}
interface Swayed {
  readonly position: { setAll(v: number): unknown };
  readonly rotation: { setAll(v: number): unknown };
}
interface PosedNode {
  readonly name: string;
  readonly scaling: Vector;
  readonly rotationQuaternion: Turn | null;
  readonly position: Vector;
}
interface PosedBone {
  getTransformNode(): PosedNode | null;
  getRestMatrix(): { decompose(scale?: never, rotation?: never, translation?: never): unknown };
}

/**
 * Stands the figure straight: the clip sways `body`, the node over the whole model. Puts the file's bones back to its bind pose, then lets the upper arms down by `degrees` from the T it stands in.
 * A bone without a node is the engine's own (the dents of a jacket, `cloth-room.ts`): at rest it would squeeze the
 * cloth, so it keeps what the engine gave it.
 */
export const bindPose = (body: Swayed, skeletons: Iterable<{ readonly bones: readonly PosedBone[] }>, degrees: number): void => {
  body.position.setAll(0);
  body.rotation.setAll(0);
  const arms = new Map<PosedNode, 1 | -1>();
  for (const { bones } of skeletons)
    for (const bone of bones) {
      const node = bone.getTransformNode();
      if (!node) continue;
      bone.getRestMatrix().decompose(node.scaling as never, node.rotationQuaternion as never, node.position as never);
      const side = /J_Bip_([LR])_UpperArm$/.exec(node.name)?.[1];
      if (side) arms.set(node, side === "L" ? 1 : -1);
    }
  if (arms.size !== 2) throw new Error(`widoki orto: ${arms.size} kości ramion J_Bip_[LR]_UpperArm zamiast dwóch`);
  for (const [node, side] of arms) {
    const half = (side * degrees * Math.PI) / 360;
    node.rotationQuaternion!.set(0, 0, Math.sin(half), Math.cos(half));
  }
};
