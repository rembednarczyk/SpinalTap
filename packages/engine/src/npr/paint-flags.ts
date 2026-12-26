/**
 * What the meshes write for the brush of the trial look (ADR-0143 P1d-1, `paint-look.ts`). Apart from it, for the glitch scan
 * builds the city's meshes in a plain node process, where Babylon does not load.
 */

/** The cables over the streets, unpainted as in the vision: their colour, and how near to it a mesh's colour is one (the poles' cables are 0.0096 off). */
export const CABLE = { color: "#15161b", near: 0.0105 } as const;
/** Vertex alpha of the still people baked into the street furniture (`figure-models.ts`): over a door's 0.9, under plain paint's 1. */
export const PERSON_FLAG = 0.97;
