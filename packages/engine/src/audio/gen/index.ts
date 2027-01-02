/**
 * The sound generator (ADR-0146): a thing's build and what happens to it in, samples out. Pure functions of their
 * arguments, without WebAudio, Babylon or `Math.sin`, so the same samples in Node and in a browser. Stage 1 is a
 * trial: `tools/dzwieki` imports it and the game does not (`tools/dzwieki/test/proba.test.ts`).
 */
export type { Beam, Debris, EngineCard, ImpactCard, Material, Part, Plate, RotorCard } from "./cards";
export { type EngineRun, engine, firingRate, meanPressure } from "./engine";
export { crashOf, impact, impactSeconds } from "./impact";
export { bladeRate, hissOf, rotor, type RotorRun } from "./rotor";
export type { Curve } from "./signal";
export * from "./presets";
