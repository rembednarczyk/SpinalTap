/**
 * The map's colours and materials of walls and roofs (G-1675), read as the scan's check
 * `osm-colour-drawn` compares them with what the renderer draws: a colour tag (`building:colour`,
 * `roof:colour`) as a CSS name or a hex, a material tag (`building:material`, `roof:material`) as
 * a family of colours, and the distance of two colours in CIELAB. Pure functions.
 */

/** CSS's colour names (CSS Color 4, both spellings of grey) as `#rrggbb`. */
const CSS: Readonly<Record<string, string>> = Object.fromEntries(
  (
    "aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 " +
    "blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 " +
    "chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b " +
    "darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b " +
    "darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f " +
    "darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 " +
    "deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 " +
    "fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f " +
    "grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa " +
    "lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff " +
    "lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a " +
    "lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 " +
    "lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd " +
    "mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a " +
    "mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 " +
    "navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 " +
    "palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 " +
    "peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f " +
    "royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d " +
    "silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f " +
    "steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 " +
    "white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32"
  )
    .split(" ")
    .flatMap((w, i, all) => (i % 2 === 0 ? [[w, `#${all[i + 1]!}`]] : [])),
);

/**
 * A colour tag of the map as `#rrggbb`: `#rgb`, `#rrggbb` or a CSS name (spaces, `_` and `-`
 * dropped, `light grey` is `lightgrey`), the first of a list (`;` or `,`); null when absent or
 * unreadable (`ciemny`, `#12345`).
 */
export const parseColour = (v: string | undefined): string | null => {
  const s = v?.trim().toLowerCase().split(/[;,]/)[0]!.trim() ?? "";
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join("")}`;
  return CSS[s.replace(/[\s_-]/g, "")] ?? null;
};

/** A `#rrggbb` colour in CIELAB (D65, sRGB): [L, a, b]. */
export const lab = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1, 7), 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};

const RAD = Math.PI / 180;

/**
 * The distance of two colours, CIEDE2000 (CIE 142-2001, kL = kC = kH = 1): CIELAB's distance
 * with chroma weighed less the more saturated the colours are. A colour name of the map is a
 * category and its CSS value a saturated point of it (`green` #008000, `yellow` #ffff00): plain
 * CIELAB (ΔE76) puts the kit's copper patina 51 from `green` and Nowy Ratusz's sand 71 from
 * `yellow`, past a `grey` roof drawn in clay (39); CIEDE2000 puts them 21 and 23 off, the clay 29.
 */
export const deltaE = (hex1: string, hex2: string): number => deltaELab(lab(hex1), lab(hex2));

/** CIEDE2000 of two colours in CIELAB. */
export const deltaELab = ([L1, a1, b1]: readonly [number, number, number], [L2, a2, b2]: readonly [number, number, number]): number => {
  const cBar = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 0.5 * (1 - Math.sqrt(cBar ** 7 / (cBar ** 7 + 25 ** 7)));
  const [p1, p2] = [a1 * (1 + g), a2 * (1 + g)];
  const [c1, c2] = [Math.hypot(p1, b1), Math.hypot(p2, b2)];
  const hue = (b: number, a: number) => (b === 0 && a === 0 ? 0 : (Math.atan2(b, a) / RAD + 360) % 360);
  const [h1, h2] = [hue(b1, p1), hue(b2, p2)];
  const dh = c1 * c2 === 0 ? 0 : Math.abs(h2 - h1) <= 180 ? h2 - h1 : h2 - h1 > 180 ? h2 - h1 - 360 : h2 - h1 + 360;
  const dL = L2 - L1;
  const dC = c2 - c1;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * RAD);
  const lBar = (L1 + L2) / 2;
  const cpBar = (c1 + c2) / 2;
  const hBar = c1 * c2 === 0 ? h1 + h2 : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2;
  const t = 1 - 0.17 * Math.cos((hBar - 30) * RAD) + 0.24 * Math.cos(2 * hBar * RAD) + 0.32 * Math.cos((3 * hBar + 6) * RAD) - 0.2 * Math.cos((4 * hBar - 63) * RAD);
  const sL = 1 + (0.015 * (lBar - 50) ** 2) / Math.sqrt(20 + (lBar - 50) ** 2);
  const sC = 1 + 0.045 * cpBar;
  const sH = 1 + 0.015 * cpBar * t;
  const rT = -2 * Math.sqrt(cpBar ** 7 / (cpBar ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hBar - 275) / 25) ** 2)) * RAD);
  return Math.sqrt((dL / sL) ** 2 + (dC / sC) ** 2 + (dH / sH) ** 2 + rT * (dC / sC) * (dH / sH));
};

/** The families of colour a material of the map gives a wall or a roof. */
export type Family = "brick" | "tiles" | "metal" | "stone";

/**
 * Each family's colours, the shades a surface of it may show: brick red-brown (Lublin's Gothic
 * brick, the clinker, sienna); roof tiles red or brown (clay, glazed brown); metal grey (zinc, steel,
 * dark sheet) or green (copper under patina); stone the greys and buffs of limestone and sandstone.
 */
export const FAMILIES: Readonly<Record<Family, readonly string[]>> = {
  brick: ["#8b4632", "#7e4030", "#6a3323", "#a0522d", "#b5583c", "#9c4a3a", "#5e3226"],
  tiles: ["#7a3b2e", "#a0402a", "#b5523b", "#c0603e", "#8b4513", "#6e3a2c", "#5b3a33"],
  metal: ["#808080", "#a9a9a9", "#c0c0c0", "#5a5f66", "#454b52", "#2b2f36", "#5a9a80", "#4f7f6f", "#46705f"],
  stone: ["#a09a8c", "#c8c0b0", "#d8d0bc", "#8a8478", "#b8ad94"],
};

/** The materials of the map's walls and roofs by family (`roof:material`, `building:material`). */
const MATERIALS: Readonly<Record<string, Family | "plaster">> = {
  brick: "brick",
  clinker: "brick",
  stone: "stone",
  sandstone: "stone",
  limestone: "stone",
  granite: "stone",
  roof_tiles: "tiles",
  tiles: "tiles",
  tile: "tiles",
  clay_tiles: "tiles",
  metal: "metal",
  metal_sheet: "metal",
  tin: "metal",
  zinc: "metal",
  copper: "metal",
  steel: "metal",
  plaster: "plaster",
  render: "plaster",
};

/**
 * A material tag of the map as its family, `plaster` (no family: its colour is the colour tag's),
 * or null when absent or unreadable. `metal sheet` is `metal_sheet`.
 */
export const parseMaterial = (v: string | undefined): Family | "plaster" | null => MATERIALS[v?.trim().toLowerCase().replace(/[\s-]+/g, "_") ?? ""] ?? null;

/** The distance of a colour from a family: from its nearest shade. */
export const familyDistance = (hex: string, family: Family): number => Math.min(...FAMILIES[family].map((f) => deltaE(hex, f)));
