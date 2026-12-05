import type { Rgba } from "./png-rgba";

/** The city kit's alpha code (ADR-0022): a texel tinted by its vertex colour (the vehicle's paint). */
const TINTED = 128;

/**
 * A skin's body grey: the median of its tinted texels' brightest channel (0..1). The street's cars keep it at the
 * light's headroom (`tools/city_vehicle_skin.py` `BODY`, 0.6), so a paint (`PAINTS`) shows as itself after the light.
 */
export const paintGrey = (skin: Rgba): number => {
  const counts = new Array<number>(256).fill(0);
  let n = 0;
  for (let i = 0; i < skin.width * skin.height; i++) {
    if (skin.data[4 * i + 3] !== TINTED) continue;
    counts[Math.max(skin.data[4 * i]!, skin.data[4 * i + 1]!, skin.data[4 * i + 2]!)]!++;
    n++;
  }
  let seen = 0;
  for (let v = 0; v < 256; v++) {
    seen += counts[v]!;
    if (seen * 2 >= n) return v / 255;
  }
  return 0;
};
