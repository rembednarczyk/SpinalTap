import { type Material, MaterialPluginBase } from "../babylon";

const glsl = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** How wide a tube is drawn at the least, by its depth in the picture: over 3 pixels at 720 lines; and at the most (m), so the arms of an E stay apart. */
export const FAR_TUBE = { least: 0.0063, most: 0.17 } as const;

/**
 * Draws a sign's tubes wider from afar, as the rods of the neon curtains are (ADR-0143 F3): across a street a tube 10 cm
 * thick has two pixels, and its core not one. A corner goes by `uv2` for each half width more; where that is 0 nothing does.
 * What the sign lights is told by its plan, so the wall round it stays as it was.
 */
export class FarTube extends MaterialPluginBase {
  /** `half`: half the width the tubes are built with (m). */
  constructor(material: Material, private readonly half: number) {
    super(material, "FarTube", 201, undefined, true, true);
  }

  override getClassName(): string {
    return "FarTube";
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType !== "vertex") return null;
    return {
      CUSTOM_VERTEX_UPDATE_POSITION: `#ifdef UV2
  float deep = (viewProjection * (world * vec4(positionUpdated, 1.0))).w;
  positionUpdated.xy += uv2 * max(0.0, 0.5 * min(${glsl(FAR_TUBE.most)}, ${glsl(FAR_TUBE.least)} * deep) - ${glsl(this.half)});
#endif`,
    };
  }
}
