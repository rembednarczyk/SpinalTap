/**
 * The report in numbers of one character file (ADR-0132 E2b): what an eye misses on a sheet and what a number shows
 * at once. Built in the page from the poses the game's renderer gives; the limits say what is a fault.
 */
import type { FigureFacts, FigureShape } from "@seki/engine";
import { type Breach, breaches } from "./breach.ts";
import { type Facing, facing } from "./facing.ts";
import { feetOver } from "./feet.ts";
import { type BodySize, bodySize } from "./girths.ts";

/** Above these a number is a fault. */
export const LIMITS = {
  /** A part into another, mm: under the 8.3 mm the trial of 22.12 found in an elbow nobody had seen. */
  breachMm: 5,
  /** The lower foot off the floor in a standing pose, cm, either way (ADR-0132 „Wartości”). */
  feetCm: 2,
  /** Triangles of a part with normals behind them, %: the game's files have at most 1.9. */
  againstPct: 10,
  /** Rays that meet a part from behind, %: a skirt seen from below has 11, an eyelash up to 29, a part inside out some 90. */
  behindPct: 50,
} as const;
export type Limits = { readonly [K in keyof typeof LIMITS]: number };

export interface PosedShape {
  readonly name: string;
  /** The feet are meant to be on the floor (standing, talking), not in a step or on a seat. */
  readonly standing: boolean;
  readonly shape: FigureShape;
}

export interface PoseReport {
  readonly name: string;
  readonly standing: boolean;
  readonly feetCm: number;
  /** Pairs over the limit, deepest first, with the bone and the place of the deepest point. */
  readonly breaches: readonly (Omit<Breach, "bone"> & { readonly bone: string })[];
}

export interface FigureReport {
  readonly facts: FigureFacts;
  readonly size: BodySize;
  readonly facing: readonly Facing[];
  readonly poses: readonly PoseReport[];
  /** Sentences for a person, one a fault; empty when every number is within its limit. */
  readonly faults: readonly string[];
}

/** `label` names a part for a person: the file's material behind the mesh's name. */
export const figureReport = (
  facts: FigureFacts,
  bind: FigureShape,
  poses: readonly PosedShape[],
  label: (part: string) => string = (p) => p,
  limits: Limits = LIMITS,
): FigureReport => {
  const faults: string[] = [];
  const turned = facing(bind.parts.map((p) => ({ ...p, name: label(p.name) })));
  for (const f of turned) {
    if (f.against > limits.againstPct) faults.push(`${f.part}: normalne przeciwne do ścian na ${f.against.toFixed(0)}% trójkątów`);
    if (f.behind !== null && f.behind > limits.behindPct) faults.push(`${f.part}: część wywrócona, ${f.behind.toFixed(0)}% promieni trafia w tył ścian`);
  }
  const reported = poses.map(({ name, standing, shape }): PoseReport => {
    const feetCm = feetOver(shape);
    if (standing && Math.abs(feetCm) > limits.feetCm) faults.push(`${name}: stopy ${Math.abs(feetCm).toFixed(1)} cm ${feetCm > 0 ? "nad podłogą" : "pod podłogą"}`);
    const deep = breaches(bind.parts, shape.parts)
      .filter((b) => b.mm > limits.breachMm)
      .map((b) => ({ ...b, part: label(b.part), into: label(b.into), bone: shape.boneNames[b.bone] ?? "?" }));
    for (const b of deep) faults.push(`${name}: ${b.part} wchodzi w ${b.into} na ${b.mm.toFixed(1)} mm przy kości ${b.bone}`);
    return { name, standing, feetCm, breaches: deep };
  });
  return { facts, size: bodySize(bind), facing: turned, poses: reported, faults };
};
