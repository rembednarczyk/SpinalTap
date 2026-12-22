import type { ContractModifier } from "../world/wave2";

/**
 * Kinds of job. `eliminate`: kill every target. `delivery`: carry a package to Hana before the
 * deadline. `retrieve`: take a crate from a guarded Hebi stash and bring it back. `protect`:
 * keep Oyaji alive until the whole Hebi wave is down. In the docks (Genzō): `escort` walks a
 * defector to the boat through a Tessen ambush, `infiltrate` copies data from the corporate office
 * without being seen, `hack` holds a terminal while a wave comes. Kept free of imports but a type (the
 * modifier names) so the reputation rules and `contracts.ts` can name the kinds without a cycle. `title` is the catalog key of the kind's name (ADR-0056).
 */
export const CONTRACT_KINDS = {
  eliminate: { id: "eliminate", giver: "kaito", title: "contract.kind.eliminate" },
  delivery: { id: "delivery", giver: "kaito", title: "contract.kind.delivery" },
  retrieve: { id: "retrieve", giver: "hana", title: "contract.kind.retrieve" },
  protect: { id: "protect", giver: "hana", title: "contract.kind.protect" },
  // The docks (ADR-0024).
  escort: { id: "escort", giver: "genzo", title: "contract.kind.escort" },
  infiltrate: { id: "infiltrate", giver: "genzo", title: "contract.kind.infiltrate" },
  hack: { id: "hack", giver: "genzo", title: "contract.kind.hack" },
  // W-3's one-off job (ADR-0082): spoil the army's batch of drones in the hall before it ships.
  sabotage: { id: "sabotage", giver: "genzo", title: "contract.kind.sabotage" },
} as const;

export type ContractKind = keyof typeof CONTRACT_KINDS;

export type ContractGiverId = (typeof CONTRACT_KINDS)[ContractKind]["giver"];

export const CONTRACT_KIND_IDS = Object.keys(CONTRACT_KINDS) as ContractKind[];

export const isContractKind = (id: string): id is ContractKind => Object.hasOwn(CONTRACT_KINDS, id);

/**
 * Contract variations (ADR-0034): rolled once at acceptance, they change the plan of a
 * templated job, not its look. The modifiers each kind can take are the ones its site and
 * its job make sense for; the plan itself is laid out by the simulation.
 */
export const KIND_MODIFIERS: Readonly<Record<ContractKind, readonly ContractModifier[]>> = {
  eliminate: ["night_only", "time_limit", "bodyguards", "ambush", "twin"],
  delivery: [],
  retrieve: ["time_limit", "bodyguards", "ambush"],
  protect: [],
  escort: [],
  infiltrate: ["time_limit", "bodyguards"],
  hack: ["ambush"],
  // A one-off job without a variation (ADR-0082).
  sabotage: [],
};
