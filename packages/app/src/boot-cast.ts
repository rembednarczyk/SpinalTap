import type { BabylonRenderer, CharacterModelManifest, PreviewStage } from "@seki/engine";
import type { CharacterTextures } from "@seki/ui";
import { loadModelManifest } from "./model-manifest";

/** The two scenes that show the cast: the game's and the character menu's preview (ADR-0015). */
export interface CastScenes {
  readonly renderer: { readonly loading: Pick<BabylonRenderer["loading"], "loadCharacterModels" | "setCharacterModels" | "setWeaponModels" | "retries"> };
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
  // Lost to the connection, the manifest is asked for by the files' clock; nobody waits for it: once
  // it comes, whoever is on screen is dressed as when it comes in time (G-2129).
  const again = async (): Promise<void> => {
    const { retries } = renderer.loading;
    retries.failed(models);
    const late = await retries.again(models, () => loadModelManifest(models));
    if (!late || Object.keys(late).length === 0) return;
    renderer.loading.setCharacterModels(late);
    preview.setModels(late, weaponModels);
  };
  // The loading screen waits for the manifest and loads its files (ADR-0057).
  const manifest = loadModelManifest(models).catch((err: unknown): CharacterModelManifest => {
    console.warn(`[models] ${models} failed to load, the cast stands as its rigs until it comes`, err);
    void again();
    return {};
  });
  renderer.loading.loadCharacterModels(manifest, textures === "light" ? { decoder: new URL("ktx2/", base).href } : null);
  // The menu's preview dresses Seki now, not when the menu first opens (decision 13.11).
  void manifest.then((m) => {
    preview.setModels(m, weaponModels);
    preview.warm();
  });
  renderer.loading.setWeaponModels(weaponModels);
  preview.setModels({}, weaponModels);
};
