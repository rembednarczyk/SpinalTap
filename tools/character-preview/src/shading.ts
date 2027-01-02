/**
 * The shadings a character can be shown in, by the game's own start parameter `?shading=` (ADR-0142). The page gets
 * the chosen one in its address and shades nothing itself: it hands it to the renderer (`page/main.ts`), as the game does.
 */
export const SHADINGS: Readonly<Record<string, string>> = {
  gra: "cieniowanie gry: płaty światła i cienia jak na arkuszu (ADR-0142)",
  dawne: "cieniowanie sprzed ADR-0142, w grze pod ?shading=dawne",
};

/** What is wrong with a shading asked for, or null when the engine has it. */
export const shadingProblem = (id: string): string | null => (id in SHADINGS ? null : `nieznane cieniowanie „${id}”; są: ${Object.keys(SHADINGS).join(", ")}`);
