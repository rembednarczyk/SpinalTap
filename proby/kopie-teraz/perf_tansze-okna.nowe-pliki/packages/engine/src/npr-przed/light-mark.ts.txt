import { Constants, type Material, MaterialPluginBase, type Scene } from "../babylon";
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

/**
 * A mode of its own for what is solid and is still drawn among the see-through: a weapon's file has colours with an alpha, and
 * Babylon blends every such mesh. Its colour and its mark go in whole, its outline's as well (`keepMarks` sets the factors).
 */
export const SOLID_MODE = 1000;
/** GL: ONE, ZERO for the colour and for the alpha. */
export const SOLID_BLEND = [1, 0, 1, 0] as const;

/**
 * What a see-through thing lies on keeps its mark: under the trial look the steam, the smoke, a car's glass, a laser's beam and
 * the light in an eye blend their colour in and leave the target's alpha as it was. Babylon's own modes add the alphas up, so
 * a wisp of steam before a character turned its mark into the wall's (and the brush went over the face), and one before a
 * window lifted the pane's mark a step here and there. For every mode an engine sets, so nothing see-through is left out; a
 * material that puts in factors of its own at its bind (`markThroughAdditive`) has the last word.
 */
export const keepMarks = (engine: ReturnType<Scene["getEngine"]>): void => {
  const state = engine.alphaState;
  const [mode, factors] = [state.setAlphaMode.bind(state), state.setAlphaBlendFunctionParameters.bind(state)];
  let ofMode = false;
  state.setAlphaBlendFunctionParameters = (src, dst, srcAlpha, dstAlpha, target) => factors(src, dst, ofMode ? 0 : srcAlpha, ofMode ? 1 : dstAlpha, target);
  state.setAlphaMode = (to, target) => {
    ofMode = true;
    mode(to, target);
    ofMode = false;
    if (to === SOLID_MODE) factors(...SOLID_BLEND, target);
  };
};
