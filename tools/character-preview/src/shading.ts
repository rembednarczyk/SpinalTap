/**
 * The shadings a character can be shown in, by the game's own start parameter `?shading=` (ADR-0142). The page
 * passes the chosen one to the engine and shades nothing itself: a new shading is one line here once the engine has it.
 */
export const SHADINGS: Readonly<Record<string, string>> = {
  gra: "dzisiejsze cieniowanie gry (toon-shader)",
};

/** Announced, not in the engine yet: asked for, the tool says so instead of showing the old one under a new name. */
export const PLANNED: Readonly<Record<string, string>> = {
  sheet: "cieniowanie arkuszowe wchodzi z ADR-0142 etap C1",
};

/** What is wrong with a shading asked for, or null when the engine has it. */
export const shadingProblem = (id: string): string | null =>
  id in SHADINGS ? null : id in PLANNED ? `cieniowania „${id}” silnik jeszcze nie ma: ${PLANNED[id]}` : `nieznane cieniowanie „${id}”; są: ${Object.keys(SHADINGS).join(", ")}`;
