import { FARA_HOLO_FACETS, FARA_HOLO_INNER } from "@seki/sim";

/**
 * The map's content a frame would compute on first use (ADR-0114 E1b), computed behind the
 * loading screen instead (ADR-0057): the Fara hologram's panes, read by the frame in which it
 * lights (about 37 ms). How many items it read.
 */
export const prepareMapContent = (): number => FARA_HOLO_FACETS.length + FARA_HOLO_INNER.length;
