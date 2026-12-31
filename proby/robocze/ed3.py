p='tools/osm-import/src/props-decals.ts'; s=open(p).read()
def r(a,b):
    global s
    assert a in s,a[:70]
    s=s.replace(a,b,1)
r("GRAFFITI_DESIGNS, GRAFFITI_MAX_LIFT, HOUSE_PLATE, PLATE_MAX_LIFT, graffitiVariant, parse","HOUSE_PLATE, PLATE_MAX_LIFT, parse")
r('import { LISTED_BUILDINGS }','import { type DecalSpot, paintCity } from "./graffiti-plan.ts";\nimport { LISTED_BUILDINGS }')
r('import { fnv, unit, yawOf } from "./props-place.ts";','import { yawOf } from "./props-place.ts";')
r('import type { Site } from "./props-site.ts";','import type { Site } from "./props-site.ts";\nimport { loadRegister } from "./register.ts";\nimport { TERRITORY_GROUPS } from "../../../packages/sim/src/content/territory-groups.ts";')
r('"shinsekai-7": 0.5','"shinsekai-7": 0.4')
r(' || LISTED_BUILDINGS.has(w.osm.split("/")[0]!);',' || LISTED_BUILDINGS.has(w.osm.split("/")[0]!) || REGISTERED.has(w.osm.split("/")[0]!);')
r('export const isProtected =','/** The houses of the register of monuments (`data/nid/register.json`), the doubtful ones too. */\nconst REGISTERED: ReadonlySet<string> = new Set([...loadRegister().houses, ...loadRegister().doubtful].map((h) => h.id));\nexport const isProtected =')
a=s.index("/**\n * The graffiti of a glazed wall at street level (`pier`)"); b=s.index("/** The zones a wall offers graffiti. */")
s=s[:a]+'''/** The free stretches a wall has for graffiti in a zone, one per `WALL_STEP` of its length; what goes on them is `paintCity`'s. */
const graffitiStretches = (w: DecalWall, zone: DecalZone, ctx: DecalContext): Pick<DecalSpot, "u0" | "u1" | "bottom" | "cap">[] => {
  // A bare wall is one stretch for a big piece as far as it goes.
  const count = zone === "mural" || zone === "street" ? Math.max(1, Math.floor(w.length / (WALL_STEP * 1.6))) : Math.max(1, Math.floor(w.length / WALL_STEP));
  const slot = w.length / count;
  const overBand = (w.band?.top ?? -Infinity) + BAND_ROOM;
  return Array.from({ length: count }, (_, k) => [k * slot + END_ROOM, (k + 1) * slot - END_ROOM] as const).flatMap(([s0, s1]) => {
    if (s1 - s0 < 0.7) return [];
    const paving = pavingUnder(ctx, w, s0, s1);
    const street = Math.max(paving + STREET_LIFT, overBand);
    if (zone === "mural") return [{ u0: s0, u1: s1, bottom: Math.max(w.from + MURAL_LIFT, overBand), cap: w.top - TOP_ROOM }];
    if (zone === "street") return [{ u0: s0, u1: s1, bottom: street, cap: w.top - TOP_ROOM }];
    if (zone === "plinth") return w.band && w.base - paving >= PLINTH_MIN ? [{ u0: s0, u1: s1, bottom: Math.max(paving + PLINTH_FOOT, w.band.bottom), cap: w.band.top - PLINTH_HEAD }] : [];
    const [u0, u1] = clearOfPanes(w.ground?.panes ?? [], street + 1.6 + PANE_ROOM - w.base, s0, s1).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [0, 0];
    return u1 - u0 < 0.7 ? [] : [{ u0, u1, bottom: street, cap: Math.min(w.top - TOP_ROOM, paneCap(w, u0, u1)) }];
  });
};

'''+s[b:]
r("  for (const [building, list] of byBuilding) {","  const spots: DecalSpot[] = [];\n  for (const [building, list] of byBuilding) {")
a=s.index("        for (const s of graffitiSpots("); b=s.index("  for (const s of street) put(s.item);")
s=s[:a]+'''        graffitiStretches(w, zone, ctx).forEach((s, i) => {
          spots.push({
            ...s, building, zone, key: `${building}:${k}:${zone}:${i}`,
            at: (u) => pointOn(w, u),
            share: (PAINT[w.district] ?? 0) * ZONE_SHARE[zone],
            put: (p) => {
              // A building over a district's edge: the piece goes by the district it is in.
              const got = (PAINT[site.chunkAt(pointOn(w, p.u))?.district ?? ""] ?? 0) <= 0 ? "district" : settle(site, w, { kind: "graffiti", ...p }, ctx, zone !== "mural", taken[k]!);
              if (typeof got === "string") rejected[`graffiti ${got}`] = (rejected[`graffiti ${got}`] ?? 0) + 1;
              else put(got);
              return typeof got !== "string";
            },
          });
        });
      }
    });
  }
  paintCity(spots, TERRITORY_GROUPS.map((g) => ({ territory: g.territory, at: g.core })));
'''+s[b:]
open(p,'w').write(s)
p='packages/core/test/decals.test.ts'; s=open(p).read()
import re
print(re.findall(r".*graffitiVariant\(.*",s)[:3]); print(s[s.index("packs and reads back"):][:900])
