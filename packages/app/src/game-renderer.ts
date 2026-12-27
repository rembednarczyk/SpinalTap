import { type BabylonRenderer, setBodyTrial } from "@seki/engine";
import { type BootParams, tryOuts } from "./boot-params";
import { cityPropUrls } from "./city-prop-files";

type RendererOptions = NonNullable<ConstructorParameters<typeof BabylonRenderer>[1]>;

type OptionBoot = Pick<BootParams, "city" | "cover" | "look" | "crowdTrial">;

const optionsOf = (boot: OptionBoot, base: string): RendererOptions => ({
  // Buildings and vehicles from the CC0 city kit (public/city/README.md, ADR-0022); ?city=off keeps
  // the plain blocks. The reference frame uses it too: the scene is ready only once it is in.
  cityKit: boot.city ? new URL("city/city-kit.glb", base).href : null,
  // The props' files (`city-prop-files.ts`), after the kit; ?city=off leaves them out too.
  cityProps: boot.city ? cityPropUrls(base) : null,
  // The looks' close-ups in files of their own, loaded when a car of that look comes near (4.12).
  vehicleCloseUps: boot.city ? new URL("city/vehicles/", base).href : null,
  // Lublin is drawn to the horizon from the map (ADR-0045): no far city of the old streets.
  farCity: false,
  // The grain of the city's plaster, brick, asphalt and roofs (ADR-0092).
  detailTextures: new URL("textures/", base).href,
  ...tryOuts(boot),
  ...(boot.crowdTrial?.people ? { crowdDistance: 0 } : {}),
});

/**
 * The renderer's options in the game, for the page at `base` opened with `boot`: the city's files and textures, and
 * what the address tries out. For every page that shows the game's picture (ADR-0144).
 * The trial of the torso and arms (`?tulow=`, G-2110) is set here, since the shaders are compiled with it.
 */
export const gameRendererOptions = (boot: OptionBoot & Partial<Pick<BootParams, "body">>, base: string): RendererOptions => {
  setBodyTrial(boot.body ?? null);
  return optionsOf(boot, base);
};
