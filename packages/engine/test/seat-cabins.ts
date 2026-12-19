// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { type VehicleModel, driverSeat, hoverSpec, vehicleSpec } from "@seki/core";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { type VehicleTemplate, closeUpTemplate } from "../src/renderer/vehicle-models";
import type { SeatAt } from "./vehicle-probes";

/**
 * The cabins she drives, each close-up on its own body (G-1557, the user's decision of 18.12: the floor under her feet
 * 0.13-0.15 m, the seat 0.19-0.20 m, the pedals' toe board ahead of her heel, in a car's heights; a hovercar's cabin
 * stands higher by its hips over a car's, `rise`): the Kozioł GT, the Porsche 930, the Datsun 240K, Tessen's patrol car
 * and the civilian hovercar (ADR-0131 stage 2). Surfaces read off a template's triangles over (x, z), with their facing.
 */

export interface Cabin {
  readonly name: string;
  readonly template: VehicleTemplate;
  readonly seat: SeatAt;
  /** How much higher the cabin stands than a car's on its wheels (her hips over a car's 0.33 m). */
  readonly rise: number;
}

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

const OWN: readonly [string, VehicleModel][] = [
  ["veh-koziol", "hatchback"],
  ["veh-porsche", "hatchback"],
  ["veh-datsun", "datsun"],
  ["veh-tessen", "tessen-hover"],
  ["veh-cyber", "cyber-hover"],
];

/** The five cabins on their own bodies. */
export const seatCabins = (): Cabin[] => {
  const kit = parseCityKit(bytesOf("city-kit.glb"));
  return OWN.map(([look, model]) => {
    const seat = driverSeat({ ...vehicleSpec(model), hips: hoverSpec(model)?.hips });
    const template = closeUpTemplate(kit, parseCityProps(bytesOf(`vehicles/${look}-hi.glb`)), `${look}-hi`, model, 0)!;
    return { name: look, template, seat, rise: seat.y - 0.33 };
  });
};

/** The template with only its triangles over the box [x0, x1] x [z0, z1] (its indices cut): the faces near a figure, read fast. */
export const cropped = (t: VehicleTemplate, x0: number, x1: number, z0: number, z1: number): VehicleTemplate => {
  const [P, I] = [t.positions, t.indices];
  const kept: number[] = [];
  for (let i = 0; i < I.length; i += 3) {
    const xs = [I[i]!, I[i + 1]!, I[i + 2]!].map((v) => P[v * 3]!);
    const zs = [I[i]!, I[i + 1]!, I[i + 2]!].map((v) => P[v * 3 + 2]!);
    if (Math.max(...xs) >= x0 && Math.min(...xs) <= x1 && Math.max(...zs) >= z0 && Math.min(...zs) <= z1) kept.push(I[i]!, I[i + 1]!, I[i + 2]!);
  }
  return { ...t, indices: Uint32Array.from(kept) };
};

/**
 * A template's faces over (x, z): their height and whether they face up, lowest first; at one height the face facing down
 * first (a slab's underside under its top: the Kozioł's floor and its underside both at 0.13 m), whatever the files' order.
 */
export const facesAt = (t: Pick<VehicleTemplate, "positions" | "normals" | "indices">, x: number, z: number): { readonly y: number; readonly up: boolean }[] => {
  const [P, N, I] = [t.positions, t.normals, t.indices];
  const out: { y: number; up: boolean }[] = [];
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!];
    const [ax, az, bx, bz, cx, cz] = [P[a * 3]!, P[a * 3 + 2]!, P[b * 3]!, P[b * 3 + 2]!, P[c * 3]!, P[c * 3 + 2]!];
    if ((x < ax && x < bx && x < cx) || (x > ax && x > bx && x > cx) || (z < az && z < bz && z < cz) || (z > az && z > bz && z > cz)) continue;
    const d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / d;
    const w = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / d;
    if (u < 0 || w < 0 || u + w > 1) continue;
    const [ay, by, cy] = [P[a * 3 + 1]!, P[b * 3 + 1]!, P[c * 3 + 1]!];
    out.push({ y: ay + u * (by - ay) + w * (cy - ay), up: N[a * 3 + 1]! + N[b * 3 + 1]! + N[c * 3 + 1]! > 0 });
  }
  return out.sort((p, q) => p.y - q.y || Number(p.up) - Number(q.up));
};

/**
 * How deep a point is in a solid of the cabin (m, 0 when not): the nearest face over it within `reach` facing up (the
 * floor's top, the toe board, the dashboard's top over a knee in it). Under a slab's underside a point is out of it (a
 * knee under the Kozioł's dashboard shelf), and so is a foot through the whole floor (`underFloor`).
 */
export const depthIn = (t: VehicleTemplate, x: number, y: number, z: number, reach = 0.12): number => {
  const over = facesAt(t, x, z).find((f) => f.y > y);
  return over && over.up && over.y - y < reach ? over.y - y : 0;
};

/** The floor under (x, z) up to `top`: the highest face there facing up, or null. */
export const floorUnder = (t: VehicleTemplate, x: number, z: number, top: number): number | null =>
  facesAt(t, x, z)
    .filter((f) => f.up && f.y <= top)
    .at(-1)?.y ?? null;

/**
 * How far a point is under the floor or the toe board over it within `reach` (m, 0 when not): the highest face there
 * facing up, whatever faces down on the way. A foot 2 mm down the cyber's floor met its sheet facing the road first, and
 * `depthIn` read 0 for it (verifier of 19.12).
 */
export const underFloor = (t: VehicleTemplate, x: number, y: number, z: number, reach = 0.12): number => {
  const floor = floorUnder(t, x, z, y + reach);
  return floor !== null && floor > y ? floor - y : 0;
};
