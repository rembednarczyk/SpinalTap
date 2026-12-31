/** Written by `tools/graffiti/graffiti.py`; do not edit. The designs in the order of their number in a graffiti's variant. */
export type GraffitiKind = "tag" | "throwup" | "piece" | "wild" | "roller" | "stencil" | "poster" | "mural" | "buff" | "hebi";

/** A design: its name, its kind, how wide it is to its height, and how wide it may be painted (m). */
export interface GraffitiDesign {
  readonly name: string;
  readonly kind: GraffitiKind;
  readonly aspect: number;
  readonly from: number;
  readonly to: number;
}

export const GRAFFITI_TABLE: readonly GraffitiDesign[] = [
  { name: "remur", kind: "piece", aspect: 3.1396, from: 4.6, to: 6.2 },
  { name: "nana", kind: "piece", aspect: 2.3704, from: 4.4, to: 6.0 },
  { name: "akira", kind: "piece", aspect: 2.2588, from: 4.2, to: 5.8 },
  { name: "mzyk", kind: "piece", aspect: 1.7187, from: 3.6, to: 5.0 },
  { name: "kabel", kind: "piece", aspect: 3.0968, from: 4.4, to: 6.0 },
  { name: "zgrzyt", kind: "wild", aspect: 2.2857, from: 4.8, to: 6.6 },
  { name: "kleks", kind: "throwup", aspect: 2.2642, from: 2.2, to: 3.6 },
  { name: "bzik", kind: "throwup", aspect: 1.7165, from: 2.0, to: 3.2 },
  { name: "pyk", kind: "throwup", aspect: 1.2414, from: 1.8, to: 2.8 },
  { name: "mgla", kind: "throwup", aspect: 2.0779, from: 2.2, to: 3.6 },
  { name: "neko", kind: "throwup", aspect: 1.338, from: 1.6, to: 2.6 },
  { name: "gzyms", kind: "roller", aspect: 2.8194, from: 4.5, to: 8.0 },
  { name: "jutro", kind: "roller", aspect: 5.0196, from: 5.0, to: 8.5 },
  { name: "tag-remur", kind: "tag", aspect: 2.178, from: 1.3, to: 2.0 },
  { name: "tag-nana", kind: "tag", aspect: 2.0984, from: 1.2, to: 1.8 },
  { name: "tag-akira", kind: "tag", aspect: 1.4979, from: 1.1, to: 1.6 },
  { name: "tag-mzyk", kind: "tag", aspect: 1.734, from: 0.9, to: 1.5 },
  { name: "tag-kleks", kind: "tag", aspect: 2.0828, from: 0.9, to: 1.5 },
  { name: "hebi", kind: "hebi", aspect: 1.5934, from: 1.2, to: 2.0 },
  { name: "tag-ameonna", kind: "tag", aspect: 1.8079, from: 0.9, to: 1.4 },
  { name: "tag-oko", kind: "tag", aspect: 1.7391, from: 0.8, to: 1.4 },
  { name: "koziolek", kind: "stencil", aspect: 0.944, from: 0.7, to: 1.2 },
  { name: "porty", kind: "stencil", aspect: 0.6387, from: 0.7, to: 1.1 },
  { name: "cebularz", kind: "stencil", aspect: 0.8736, from: 0.7, to: 1.1 },
  { name: "kod", kind: "stencil", aspect: 0.7735, from: 0.7, to: 1.1 },
  { name: "hebi-szablon", kind: "hebi", aspect: 1.1755, from: 0.8, to: 1.3 },
  { name: "plakat-oko", kind: "poster", aspect: 0.7021, from: 0.7, to: 0.9 },
  { name: "plakat-deszcz", kind: "poster", aspect: 0.6989, from: 0.7, to: 0.9 },
  { name: "vlepki", kind: "poster", aspect: 1.3569, from: 0.8, to: 1.1 },
  { name: "zamal-nie", kind: "buff", aspect: 1.7124, from: 2.4, to: 3.6 },
  { name: "zamal", kind: "buff", aspect: 1.9768, from: 2.4, to: 3.6 },
  { name: "karp", kind: "mural", aspect: 0.6253, from: 3.6, to: 6.2 },
  { name: "zuraw", kind: "mural", aspect: 0.6018, from: 3.6, to: 6.2 },
];
