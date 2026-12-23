import type { SettingsVm } from "@seki/ui";
import type { BootParams } from "./boot-params";

/** What the page starts with: the saved settings, where the address does not say otherwise. */
export const settingsInForce = (boot: Pick<BootParams, "quality" | "textures">, saved: SettingsVm): SettingsVm => ({
  ...saved,
  quality: boot.quality ?? saved.quality,
  characterTextures: boot.textures ?? saved.characterTextures,
});

/**
 * What a change of the settings writes down. The textures the address chose (a measurement, `?tlum=`) are the page's
 * own: until the player picks others, the saved ones stay.
 */
export const settingsToSave = (next: SettingsVm, inForce: SettingsVm, saved: SettingsVm): SettingsVm =>
  next.characterTextures === inForce.characterTextures ? { ...next, characterTextures: saved.characterTextures } : next;
