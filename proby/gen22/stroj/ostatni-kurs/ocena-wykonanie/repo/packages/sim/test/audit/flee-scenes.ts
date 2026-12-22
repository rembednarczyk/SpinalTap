/**
 * The scenes of one walker of the deptak's crowd running from the player, for ADR-0113 stage 1's
 * measurement (`flee-descent.audit.ts`): those of `flee-wall.test.ts` and `flee-facade.test.ts` as
 * their tests run them, and the ones the ADR lists as left over from G-1070's patches.
 */
export interface Scene {
  readonly group: string;
  readonly name: string;
  readonly seed: number;
  /** The walker's id; none: the test's pick (`passerbyOnDeptak`'s first at a stop). */
  readonly id?: number;
  /** Where it is set down (if the crowd put it elsewhere), and the walk of its route there. */
  readonly at: readonly [number, number];
  readonly walk?: { readonly speed: number; readonly heading: number };
  /** The player this far off it. */
  readonly dx: number;
  readonly dz: number;
  readonly chase?: { readonly speed: number; readonly stop: number };
  readonly steps?: number;
  /** Narutowicza's row of posts without its two chains (G-1056). */
  readonly posts?: boolean;
}

/** `flee-wall.test.ts`'s `SCENES`: where each walker set off and how it walked. */
const AT: Readonly<Record<string, Pick<Scene, "at" | "walk">>> = {
  "3:1002001": { at: [425, -29.86] },
  "3:1002002": { at: [338.99829068355734, -106.33622015033131], walk: { speed: 1.2710543111432344, heading: -2.9070202309434245 } },
  "3:1002003": { at: [425.52, -29.33] },
  "3:1002004": { at: [339.1737328197229, -46.04243604409879], walk: { speed: 1.2157225218135863, heading: 1.768437165030821 } },
  "3:1002009": { at: [396.56962067276055, -98.83277925811167], walk: { speed: 1.1587881255196408, heading: -1.4819721419837466 } },
  "7:1002001": { at: [310.9, -99.89] },
  "11:1002001": { at: [312.8, -99.89] },
  "17:1002004": { at: [297.32890726131046, -34.039079819391], walk: { speed: 1.247004289040342, heading: -1.0739588842004129 } },
  "17:1002005": { at: [269.62444087781273, -148.2461684885348], walk: { speed: 1.255298160435632, heading: 0.2179987046873962 } },
  "17:1002008": { at: [242.82, -107.18] },
  "23:1002006": { at: [253.25, -151.68] },
  "29:1002002": { at: [337.74852663993227, -100.56881248805628], walk: { speed: 1.2055629728827626, heading: 0.23475252681056222 } },
  "29:1002006": { at: [427.06, -90.52] },
  "43:1002008": { at: [362.35, -89.37] },
};

const wall = (group: string, name: string, seed: number, id: number, dx: number, dz: number, more: Partial<Scene> = {}): Scene => ({ group, name, seed, id, ...AT[`${seed}:${id}`]!, dx, dz, ...more });

const SW = 1.5 / Math.SQRT2;

export const WALL_SCENES: readonly Scene[] = [
  wall("flee-wall G-317", "3:1002004 gracz 2 m", 3, 1002004, 2, 0),
  wall("flee-wall G-317", "3:1002004 gracz 1 m", 3, 1002004, 1, 0),
  wall("flee-wall G-317", "17:1002004 gracz -2 m", 17, 1002004, -2, 0),
  wall("flee-wall G-317", "3:1002003 gracz 2 m", 3, 1002003, 2, 0),
  wall("flee-wall G-317", "3:1002009 start", 3, 1002009, -2, 0),
  wall("flee-wall G-317", "zaułek 11:1002001 gracz 2 m", 11, 1002001, 0, 2),
  wall("flee-wall G-317 / ADR", "zaułek 11:1002001 gracz 1 m", 11, 1002001, 0, 1),
  wall("flee-wall G-328", "zaułek 11:1002001 osaczony 8 s", 11, 1002001, 0, 2, { steps: 480 }),
  wall("flee-wall G-317", "zaułek 11 pościg 4/1,5", 11, 1002001, 0, -1, { chase: { speed: 4, stop: 1.5 } }),
  wall("flee-wall G-317", "zaułek 11 pościg 6/1", 11, 1002001, 0, -2, { chase: { speed: 6, stop: 1 } }),
  wall("flee-wall G-326", "17:1002005 gracz 2 m", 17, 1002005, 2, 0),
  wall("flee-wall G-326", "17:1002005 gracz 1 m", 17, 1002005, 1, 0),
  wall("flee-wall G-326", "23:1002006", 23, 1002006, 0, 1),
  wall("flee-wall G-326", "29:1002006", 29, 1002006, 0, 2),
  wall("flee-wall G-326", "43:1002008 droga obok gracza", 43, 1002008, 2, 0),
  ...[1, 1.25, 1.5].map((dx) => wall("flee-wall G-1069 / ADR", `Narutowicza 17:1002005 gracz ${dx} m`, 17, 1002005, dx, 0, { posts: true })),
  ...[
    [3.5, 1.5],
    [4, 2],
    [4.5, 2.5],
  ].map(([speed, stop]) => wall("flee-wall G-338", `17:1002008 pościg ${speed}/${stop}`, 17, 1002008, 0, -2, { chase: { speed: speed!, stop: stop! } })),
  ...[
    [43, 1002008, 3, 0],
    [11, 1002001, 2, 0],
    [7, 1002001, 2, 0],
    [3, 1002002, 0, -2],
    [29, 1002002, 0, -2],
    [3, 1002001, 1, 0],
  ].map(([seed, id, dx, dz]) => wall("flee-wall G-343", `${seed}:${id} gracz ${dx}; ${dz} (8 s)`, seed!, id!, dx!, dz!, { steps: 480 })),
  ...[3, 17, 29].map((seed): Scene => ({ group: "flee-facade G-980", name: `fasada ziarno ${seed}`, seed, at: [275.4, -123.9], walk: { speed: 1.25, heading: 0.22 }, dx: 2, dz: 0 })),
  ...[1.5, 2, 2.5].map((stop) => wall("ADR wnęka", `17:1002008 pościg 3/${stop}`, 17, 1002008, 0, -2, { chase: { speed: 3, stop } })),
  ...[3.5, 4, 4.5, 5].map((speed) => wall("ADR wnęka", `17:1002008 pościg ${speed}/3`, 17, 1002008, 0, -2, { chase: { speed, stop: 3 } })),
  ...[3.5, 4, 4.5].map((speed) => wall("ADR fasada SW", `17:1002008 gracz 1,5 m SW, pościg ${speed}/2,5`, 17, 1002008, -SW, -SW, { chase: { speed, stop: 2.5 } })),
];
