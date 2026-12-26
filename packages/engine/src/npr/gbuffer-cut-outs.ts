import type { RenderTargetTexture } from "../babylon";

type DrawLists = RenderTargetTexture["customRenderFunction"];

/**
 * Lets the geometry buffer keep the depth of cut-out meshes (G-493). Babylon draws the alpha-tested
 * list with the depth write off: hair and cloth behind one another landed in the buffer in draw
 * order, and the line art inked the hidden seams of a shirt through its front. Every cut-out mesh
 * goes to the opaque list instead, whose shader still leaves the holes out.
 */
export const keepCutOutDepth = (target: { customRenderFunction: DrawLists }): void => {
  const draw = target.customRenderFunction;
  target.customRenderFunction = (opaque, cutOut, transparent, depthOnly, ...rest) => {
    for (let i = 0; i < cutOut.length; i++) opaque.push(cutOut.data[i]!);
    cutOut.reset();
    draw(opaque, cutOut, transparent, depthOnly, ...rest);
  };
};
