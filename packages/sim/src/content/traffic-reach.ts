/**
 * How far a street's carriageway reaches beside its axis, read off the import's width at the
 * axis' points (`RoadChain.half`, ADR-0080 decision 4), not measured on the asphalt drawn: a
 * lane does not move when a round join or a seam moves the asphalt's edge by a few centimetres
 * (G-744). `onRoad` only checks the lanes in the glitch scan (`car-lane-off-road`). The functions
 * live with the chains (`road-chains.ts`, ADR-0115 B3c5a), whose references the generator writes
 * with the chain's median reach.
 */
export { type Street, reachAt, roadHalfWidth, turnedRound } from "./lublin/road-chains";
