import type { ViewDescriptor } from "@seki/core";

/**
 * The clinic's sign on its front of 2077 (ADR-0143 P3a-3): the game hangs it over the door and past its left (`interiors.ts`),
 * where the vision has the portal's broken gable; there it hangs over the shop windows by the door's right, before the ledge,
 * as in the vision. Only where the fronts are drawn: the game's own place for it, and its picture without them, stay.
 */
type Neon = Extract<ViewDescriptor, { kind: "neon" }>;

/** KLINIKA over the street, not the signs in the room. */
export const isClinicSign = (v: Neon): boolean => v.label === "KLINIKA" && v.facing === "z-";

/** How far it goes along its wall, which runs with the world's x, and out from it, against z (m). */
export const CLINIC_SIGN = { along: 5.3, out: 0.36 } as const;
