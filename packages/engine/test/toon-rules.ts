import { TOON_FRAGMENT, TOON_VERTEX } from "../src/npr/toon-shader";
import { type Env, compiled, mainOf, program, varying } from "./glsl-run";

/**
 * What the toon shader makes of a texel, run from its own source (ADR-0132 E0): the block between
 * the texture's read and the light, for the defines of a material. The colour before the light, or
 * null for a hole.
 */
export const texelRule = (defines: readonly string[]): ((env: Env) => readonly number[] | null) => {
  const main = mainOf(compiled(TOON_FRAGMENT, ["TEXTURE", "UV1", ...defines]));
  const from = main.indexOf("vec3 albedo = baseColor;");
  const to = main.indexOf("float dist =", from);
  if (from < 0 || to < 0) throw new Error("the toon shader's texture block has moved");
  // The sheet's curve for a film's or a linear file's paint (ADR-0142, `sheet-film.test.ts`) moves the colour alone, never what is cloth, skin or a hole.
  const run = program(main.slice(from, to), { sheetPainted: (c) => c! });
  return (env) => {
    const own = { ...env };
    return run(own) ? null : (own.albedo as readonly number[]);
  };
};

/** The height a vertex of the rest pose sends to the leggings' rule, from the vertex shader's source. */
export const restHeightRule = (defines: readonly string[]): ((position: readonly [number, number, number]) => number) => {
  // Neither the moved position nor the world's is known here: a rule that read them would throw.
  const run = varying(TOON_VERTEX, ["TEXTURE", "UV1", ...defines], "vRestHeight");
  return (position) => {
    const env: Env = { position };
    run(env);
    if (typeof env.vRestHeight !== "number") throw new Error("no vertex sends its rest height");
    return env.vRestHeight;
  };
};
