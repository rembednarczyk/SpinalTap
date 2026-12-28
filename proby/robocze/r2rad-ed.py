p='packages/sim/src/world/police-parked.ts'
s=open(p).read()
a=s.index('/**\n * How far aside of its way'); 
s=s[:a]+'''/** Does `car` leave each of the `parked` ones within its reach `PARKED_ROOM`, `over` m aside of its way: from its tail on, as far as it reads? */
export const clearOfThem = (car: CarState, path: LanePath, along: number, parked: readonly Obstacle[], over = 0): boolean => {
  const { x, z } = bodySpec(car.model).half;
  const v = forwardSpeed(car);
  const to = z + LOOK_ON + (v * v) / (2 * BRAKE);
  for (let d = -z; d <= to && parked.length > 0; d += 0.5) {
    const p = offWay(path, along + d, over);
    if (parked.some((o) => meets(o, p, 0, x + PARKED_ROOM))) return false;
  }
  return true;
};

/**
 * How far aside of its way (m, negative to its left) `car` keeps to be clear of the `parked` ones (`clearOfThem`): 0 with none that
 * near its line, or where moving over in its lane does not do (it stops short of that one, `gapAhead`). The one 1.08 m off its
 * line on Plac Zamkowy stands 4 cm into a unit's car there: it stopped behind it for as long as she was near.
 */
export const overForParked = (car: CarState, path: LanePath, along: number, parked: readonly Obstacle[]): number => {
  if (clearOfThem(car, path, along, parked)) return 0;
  for (let k = 1; k <= Math.round(OVER_MOST / OVER_STEP); k++) for (const over of [-k * OVER_STEP, k * OVER_STEP]) if (clearOfThem(car, path, along, parked, over)) return over;
  return 0;
};
'''
open(p,'w').write(s)
p='packages/sim/src/systems/police-unit-body.ts'
s=open(p).read()
s=s.replace('import { PATROL_RADIUS } from','import { clearOfThem, parkedAhead } from "../world/police-parked";\nimport { PATROL_RADIUS } from')
s=s.replace(''' * where one of the traffic's stands in its place or is about to drive into it (G-1803): it came on in one, up to 42 kJ.
''',''' * where one of the traffic's stands in its place or is about to drive into it (G-1803): it came on in one, up to 42 kJ. Nor
 * just short of a car parked a little into its way (G-2150): on its line there, it touched that one before it had moved over.
''')
s=s.replace('''  if (gap <= 0) return null;
  const at''','''  if (gap <= 0 || !clearOfThem(car, u.path, u.along, parkedAhead(ctx, car))) return null;
  const at''')
open(p,'w').write(s)
p='packages/sim/test/police-comes-on.test.ts'
s=open(p).read()
s=s.replace('''  it("behind one at the speed''','''  it("not short of one parked by the street a little into its way, till past it; beside a row by the kerb it does (G-2150)", () => {
    const y = 0.3;
    /** One whose side is `edge` m right of its way, its middle `on` m along from its place; at `v` m/s. */
    const by = (edge: number, on: number, v = 0): number | null =>
      comesOn((sim) => {
        const p = offWay(PATH, AT + on, edge + PARKED.width / 2);
        const at = { x: p.x, y: driveHeightAt(ctxOf(sim).streamer.ground, p.x, p.z) + y, z: p.z };
        sim.world.add(propEntity(990_000, parkedProp({ chunk: "test", ...at, yaw: Math.atan2(p.tx, p.tz), model: "sedan", tint: 0 }, at.y, true), "test"));
      }, v);
    expect([by(1.08, 8), by(1.08, -3), by(0.5, 8)]).toEqual([null, null, null]);
    expect([by(1.4, 8), by(1.08, -8), by(1.08, 14)]).toEqual([0, 0, 0]);
    expect(by(1.08, 14, 10)).toBeNull();
  });

  it("behind one at the speed''',1)
s=s.replace('import { describe, expect, it } from "vitest";','import { VEHICLE_SIZE } from "@seki/core";\nimport { describe, expect, it } from "vitest";',1)
s=s.replace('import { poseOn } from "../src/world/police-driver";','import { offWay, poseOn } from "../src/world/police-driver";\nimport { parkedProp } from "../src/content/parked-cars";\nimport { driveHeightAt } from "../src/world/drive-surface";\nimport { propEntity } from "../src/world/factory";',1)
s=s.replace('const PATH = way(S0);','const PATH = way(S0);\nconst PARKED = VEHICLE_SIZE.sedan;',1)
s=s.replace('''    const y = 0.3;
''','').replace(' + y, z: p.z }',', z: p.z }')
open(p,'w').write(s)
import json
f='docs/mutacje/radiowoz-zaparkowane.json'
d=json.load(open(f)); M=d['mutacje']
R={'for (let d = -z; d <= to; d += 0.5)':'for (let d = -z; d <= to && parked.length > 0; d += 0.5)'}
for m in M:
  if m['tekst'] in R:
    m['zamiana']=m['zamiana'].replace('d <= to;','d <= to && parked.length > 0;'); m['tekst']=R[m['tekst']]
for a,b,n in [('|| !clearOfThem(car, u.path, u.along, parkedAhead(ctx, car))','','pojawia się tuż przed zaparkowanym')]:
  M.append(dict(nazwa=n,plik='packages/sim/src/systems/police-unit-body.ts',tekst=a,zamiana=b,oczekiwanie='pada',testy=['packages/sim/test/police-comes-on.test.ts']))
json.dump(d,open(f,'w'),ensure_ascii=False,indent=2);open(f,'a').write('\n')
for m in M:
  c=open(m['plik']).read().count(m['tekst'])
  if c!=1: print(c,m['nazwa'],m['tekst'])
p='packages/sim/test/police-parked-cars.test.ts'
s=open(p).read()
s=s.replace('''    expect(Math.abs(by.steer - free.steer)).toBeGreaterThan(0.005);
  });
''','''    expect(Math.abs(by.steer - free.steer)).toBeGreaterThan(0.005);
    // Over already, by it at the same pace too.
    const pace = (put: (sim: Simulation) => void): number[] => [steps(put, -0.1)].flatMap((i) => [i.throttle, i.brake]);
    expect(pace((sim) => void parkBy(sim, 70, 1.08))).toEqual(pace(() => {}));
  });
''',1)
open(p,'w').write(s)
