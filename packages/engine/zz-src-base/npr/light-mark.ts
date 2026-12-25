import { Constants, type Material, MaterialPluginBase } from "../babylon";
import { INK_MARK } from "./painted-ink";

/**
 * Marks a sign's Babylon material as a light for the painted ink (ADR-0143, `INK_MARK`), as the toon shader marks its own
 * lights: the pass then draws the sign's outline on the wall round it and not over its frame. Only the alpha written into
 * the scene's target changes; the material's own stays 1, since the glow layer dims a sign by it.
 */
export class LightMark extends MaterialPluginBase {
  constructor(material: Material) {
    super(material, "LightMark", 200, undefined, true, true);
  }

  override getClassName(): string {
    return "LightMark";
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    return shaderType === "fragment" ? { CUSTOM_FRAGMENT_MAIN_END: `gl_FragColor.a = ${INK_MARK.glow.toFixed(1)};` } : null;
  }
}

/** The blend factors of `markThroughAdditive` (GL: ONE, ONE, ZERO, ONE_MINUS_SRC_ALPHA): the colours add up, the target's alpha is what the source's leaves of it. */
export const MARK_BLEND = [1, 1, 0, Constants.GL_ALPHA_FUNCTION_ONE_MINUS_SRC_ALPHA] as const;

/**
 * The same for a material that adds its light over what stands behind it (the tubes of `map-signs`): alpha 1 out of its
 * shader takes the mark down to a light's, 0 leaves it. Babylon has no blend mode with these factors, so they go in at each
 * bind over a mode no other material has: the mode's own would come back only with a change of it.
 */
export const markThroughAdditive = (m: Material): void => {
  m.alphaMode = Constants.ALPHA_ONEONE_ONEZERO;
  m.onBindObservable.add(() => m.getScene().getEngine().alphaState.setAlphaBlendFunctionParameters(...MARK_BLEND));
};
