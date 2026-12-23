import type { BabylonRenderer, PreviewStage } from "@seki/engine";
import type { CharacterTextures } from "@seki/ui";
import { loadModelManifest } from "./model-manifest";

/** The two scenes that show the cast: the game's and the character menu's preview (ADR-0015). */
export interface CastScenes {
  readonly renderer: { readonly loading: Pick<BabylonRenderer["loading"], "loadCharacterModels" | "setWeaponModels"> };
  readonly preview: Pick<PreviewStage, "setModels" | "warm">;
}

const WEAPON_FILES = ["pistol", "revolver", "smg", "shotgun", "rifle", "baton", "blade"] as const;

/**
 * Hands the imported models of the manifest at `models` to both scenes. The textures (ADR-0076) are set on the downloads both share, before either
 * asks for a file, so the preview dresses Seki in the ones the game took. `base`: the page's address.
 */
export const loadCast = ({ renderer, preview }: CastScenes, models: string, textures: CharacterTextures, base: string): void => {
  // CC0 weapon models replace the box pistols (see public/weapons/README.md).
  const weaponModels = Object.fromEntries(WEAPON_FILES.map((k) => [k, new URL(`weapons/${k}.glb`, base).href]));
  // The loading screen waits for the manifest and loads its files (ADR-0057).
  const manifest = loadModelManifest(models);
  renderer.loading.loadCharacterModels(manifest, textures === "light" ? { decoder: new URL("ktx2/", base).href } : null);
  // The menu's preview dresses Seki now, not when the menu first opens (decision 13.11).
  void manifest.then((m) => {
    preview.setModels(m, weaponModels);
    preview.warm();
  });
  renderer.loading.setWeaponModels(weaponModels);
  preview.setModels({}, weaponModels);
};
