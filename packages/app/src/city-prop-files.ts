/**
 * The props' files of the city, in `public/city/`, in the order the engine loads them: one list for the game (`game-renderer.ts`)
 * and the Lublin preview. A new file is one line here. Facade props (ADR-0058), the CC-BY street furniture (ADR-0063),
 * the vehicles (ADR-0058 stage 4), the drones (stage 7), the still crowd (stage 8) and the rooms (ADR-0063 stage 3).
 * The Kozioł GT's close-up, out of vehicle-props.glb into a file of its own (ADR-0131, 18.12), comes with them, in
 * parallel: at hand as before (the first car is a Kozioł).
 */
export const CITY_PROP_FILES = [
  "city-props.glb",
  "street-props.glb",
  "market-props.glb",
  "door-props.glb",
  "vehicle-props.glb",
  "vehicles/veh-koziol-hi.glb",
  "vehicles/veh-porsche.glb",
  "vehicles/veh-datsun.glb",
  "vehicles/veh-tessen.glb",
  "vehicles/veh-cyber.glb",
  "drone-props.glb",
  "crowd-props.glb",
  "room-props.glb",
  "extra-props.glb",
  "room-detail-props.glb",
  "room-detail-doki-props.glb",
  "room-detail-stare-props.glb",
  "room-detail-w3-props.glb",
  "room-detail-metro-props.glb",
  "room-detail-alchemia-props.glb",
  "room-detail-galeria-props.glb",
  "room-detail-kits-props.glb",
  "room-detail-myjnia-props.glb",
  "room-detail-sceny-props.glb",
  "room-detail-krakowskie-props.glb",
  "room-detail-brama-props.glb",
  "room-detail-t1-props.glb",
  "room-detail-t2-props.glb",
  "room-detail-rynek-props.glb",
  "room-detail-grodzka-props.glb",
  "room-detail-deptak-props.glb",
  "room-detail-w3-out-props.glb",
  "room-detail-trasa-props.glb",
  "room-detail-klinika-props.glb",
  "room-detail-zamkowy-props.glb",
  "room-detail-dworzec-props.glb",
  "room-detail-fara-props.glb",
  "room-detail-katedralny-props.glb",
  "room-detail-targ-props.glb",
  "loot-props.glb",
] as const;

/** The files' addresses next to the page at `base`. */
export const cityPropUrls = (base: string): string[] => CITY_PROP_FILES.map((f) => new URL(`city/${f}`, base).href);
