import { drawGlyph } from "../signage";

/** The lettering of the map's sign atlases (`map-signs.ts`): its font, and Japanese as pseudo-kanji where the browser has none. */
export const FONT = `"Rajdhani", "Arial Narrow", "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif`;

/** A Japanese character. */
export const isCjk = (ch: string): boolean => /[\u3000-\u9fff\uff00-\uffef]/.test(ch);

/**
 * Whether the browser has a Japanese font: a kana drawn the same as an unassigned code point
 * means it falls back to the missing-glyph box. Without one the Japanese becomes pseudo-kanji.
 */
export const canDrawJapanese = (ctx: CanvasRenderingContext2D): boolean => {
  const draw = (ch: string) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#fff";
    ctx.font = `28px ${FONT}`;
    ctx.textBaseline = "top";
    ctx.fillText(ch, 2, 2);
    return Array.from(ctx.getImageData(0, 0, 32, 32).data).join(",");
  };
  return draw("ラ") !== draw("\u{10fffd}");
};

/** Draws a label centred at (cx, cy): Latin as text, Japanese as text or pseudo-kanji. */
export const drawLabel = (ctx: CanvasRenderingContext2D, label: string, cx: number, cy: number, size: number, maxWidth: number, japanese: boolean, rand: () => number): void => {
  ctx.font = `bold ${size}px ${FONT}`;
  if (japanese || ![...label].some(isCjk)) {
    ctx.fillText(label, cx, cy, maxWidth);
    return;
  }
  const latin = [...label].filter((c) => !isCjk(c)).join("").trim();
  const glyphs = [...label].filter(isCjk).length;
  const gs = size * 0.8;
  const width = Math.min(ctx.measureText(latin).width, maxWidth - glyphs * gs);
  const start = cx - (width + glyphs * gs) / 2;
  if (latin) ctx.fillText(latin, start + width / 2, cy, width);
  for (let k = 0; k < glyphs; k++) drawGlyph(ctx, start + width + k * gs + gs * 0.08, cy - gs / 2, gs * 0.84, rand);
};
