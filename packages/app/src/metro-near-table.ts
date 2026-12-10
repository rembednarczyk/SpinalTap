import type { MessageKey, MetroNearKind } from "@seki/ui";

/**
 * The shape of the baked table of what the metro's kiosk names near a station (`metro-near.generated.ts`, ADR-0115
 * B3c5c3b): a point per row as [kind, label, x, z] and the person's name last where the label has one. Kept apart
 * from the table's reader, so the table imports no module that imports it.
 */
export type MetroNearRow = readonly [kind: MetroNearKind, label: MessageKey, x: number, z: number, name?: string];
export type MetroNearTable = readonly MetroNearRow[];
