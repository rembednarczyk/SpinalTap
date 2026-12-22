import { seedHash } from "../math/seed-hash";
import type { VehicleModel } from "../ports/types";

/**
 * The bodies of their own a drawn body hands a share of its cars to, by weight (ADR-0058, "Datsun on its own body",
 * the user's decision of 4.12). A look whose real car fits no body of the street gets one (`VEHICLE_SIZE`: the
 * Datsun 240K GT 1.63 m wide against the sedan's 1.82 m), and the draws of the traffic and the parked cars keep
 * drawing the body it was a look of: a car of that body becomes one of the look's by its tint seed (`bodyOf`).
 * The pattern: Type Object (Nystrom, "Game Programming Patterns"), a body is a type of car with its size, the
 * share a type's data. Unlike a draw of its own in each table, the shares split every draw alike (the lanes', the
 * kerbs', the car parks') and leave every other car of it as it was: the same seeds draw the same bodies but these.
 */
export const BODY_SHARES: Readonly<Partial<Record<VehicleModel, readonly (readonly [VehicleModel, number])[]>>> = {
  // A third of the sedans, as the Datsun's look was a third of theirs (with the sports car and the Porsche 930).
  sedan: [
    ["sedan", 2],
    ["datsun", 1],
  ],
};

/**
 * The salt of the shares' hash: the renderer's look draw's (`pickVariant`), so the cars that wore the Datsun on a
 * sedan's body (its third look, at 2 of 3) are the Datsuns on their own body.
 */
const SHARE_SALT = 11;

/** The body of a car drawn as `drawn` with tint seed `tint`: one of its shares', the drawn body for a body with none. */
export const bodyOf = (drawn: VehicleModel, tint: number): VehicleModel => {
  const shares = BODY_SHARES[drawn];
  if (!shares) return drawn;
  const total = shares.reduce((s, [, w]) => s + w, 0);
  let at = seedHash(tint >>> 0, SHARE_SALT) % total;
  for (const [body, w] of shares) {
    if (at < w) return body;
    at -= w;
  }
  return drawn;
};

/** Every body a car drawn as `drawn` may get: the drawn one and its shares'. */
export const bodiesOf = (drawn: VehicleModel): readonly VehicleModel[] => [drawn, ...(BODY_SHARES[drawn] ?? []).map(([m]) => m).filter((m) => m !== drawn)];

/**
 * The civilian hovercar's share of the lanes' cars (ADR-0116 stage 7a: a rare vehicle of the street's traffic): one in
 * `HOVER_ONE_IN` of the drawn sedans and hatchbacks, by their tint seed under a salt of its own, so the Datsuns' share
 * (`bodyOf`) and every other draw stay as they were. The parked cars keep their bodies: only the traffic drives it.
 */
export const HOVER_ONE_IN = 30;
const HOVER_DRAWN: readonly VehicleModel[] = ["sedan", "hatchback"];
const HOVER_SALT = 23;

/** The body of a lane's car drawn as `drawn` with tint seed `tint`: now and then the hovercar, else `bodyOf`'s. */
export const trafficBodyOf = (drawn: VehicleModel, tint: number): VehicleModel =>
  HOVER_DRAWN.includes(drawn) && seedHash(tint >>> 0, HOVER_SALT) % HOVER_ONE_IN === 0 ? "cyber-hover" : bodyOf(drawn, tint);
