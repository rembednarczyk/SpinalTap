import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { type Obstacle, offWay, poseOn } from "../src/world/police-driver";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { oneWayBeside } from "../src/world/police-one-way";
import { mayRound } from "../src/world/police-round";

/*
 * Where a unit may go round what stands on its way by the map: only where nobody drives the other way beside its lane, from
 * where it stands behind it till it is back in its lane (G-1802, G-2135). Before, it went round wherever nobody came just
 * then, and met the next one nose to nose on Prusa and Biernackiego.
 */

/** `tessen-hover`'s and the sedan's half sizes (m). */
const HOVER = { x: 1.12, z: 2.3 };
const SEDAN = { w: 0.9, l: 2.2 };
const wayOf = (route: number): LanePath => {
  const { points, speed } = TRAFFIC_ROUTES[route]!;
  return lanePath(points, points.map(() => speed));
};
const standsAt = (path: LanePath, s: number, more: Partial<Obstacle> = {}): Obstacle => {
  const p = poseOn(path, s);
  return { x: p.x, z: p.z, vx: 0, vz: 0, ...SEDAN, yaw: Math.atan2(p.tx, p.tz), pass: true, ...more };
};
const read = (path: LanePath, s: number, more: Partial<Obstacle> = {}): Obstacle => mayRound(path, Math.max(0, s - 10), HOVER, [standsAt(path, s, more)])[0]!;
/** Where along a route, each 3 m of it, a unit may go round a sedan standing in its lane. */
const mayOn = (route: number): number[] => {
  const path = wayOf(route);
  return Array.from({ length: Math.floor(path.length / 3) }, (_, k) => 3 * k).filter((s) => read(path, s).pass);
};
/** The routes by the street the traffic knows them by. */
const routesOf = (street: string): number[] => TRAFFIC_ROUTES.flatMap((r, i) => (r.street === street ? [i] : []));

describe("where a unit may go round what stands on its way, by the map (G-1802, G-2135)", () => {
  it("nowhere along a two-way street, whoever comes: Prusa, Chmielna, 3 Maja (its carriageways side by side), Krakowskie, Biernackiego till Ruska", () => {
    for (const street of ["Bolesława Prusa", "Chmielna", "3 Maja", "Zesłańców Sybiru", "Krakowskie Przedmieście"]) {
      expect(routesOf(street).length, street).toBeGreaterThan(0);
      for (const i of routesOf(street)) expect(mayOn(i), `${street}, route ${i}`).toEqual([]);
    }
    const [biernackiego] = routesOf("Mieczysława Biernackiego");
    // From 750 m on the route runs along Ruska's own carriageway.
    expect(Math.min(...mayOn(biernackiego!))).toBeGreaterThan(780);
  });

  it("along one-way Grafa, Aleja Tysiąclecia and Aleja Solidarności, a divided road's carriageway each", () => {
    for (const [street, least] of [["Emanuela Grafa", 0.85], ["Aleja Tysiąclecia", 0.9], ["Aleja Solidarności", 0.9]] as const)
      for (const i of routesOf(street).filter((k) => TRAFFIC_ROUTES[k]!.use === "cars")) expect((3 * mayOn(i).length) / TRAFFIC_ROUTES[i]!.length, `${street}, route ${i}`).toBeGreaterThan(least);
  });

  it("wherever it may, no route of the traffic runs the other way through its way round, from where it stands behind it till it is back in its lane", () => {
    const [cells, key] = [new Map<string, { route: number; x: number; z: number; tx: number; tz: number }[]>(), (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`];
    TRAFFIC_ROUTES.forEach((r, route) => {
      const path = wayOf(route);
      for (let s = 0; s < r.length; s += 2) {
        const p = { route, ...poseOn(path, s) };
        const k = key(p.x, p.z);
        cells.set(k, [...(cells.get(k) ?? []), p]);
      }
    });
    const met: string[] = [];
    let may = 0;
    TRAFFIC_ROUTES.forEach((r, route) => {
      const path = wayOf(route);
      const read = new Set<number>();
      for (const s of mayOn(route)) {
        may++;
        // Its tail past the sedan's nose, back from 2.92 m aside (12.7 m), its nose and the 2.5 m it stops short: 22 m past the sedan's middle.
        for (let k = Math.ceil((s - 12) / 2); k <= (s + 22) / 2; k++) read.add(2 * k);
      }
      for (const s of read) {
        // 2.92 m left of its lane its middle goes round a sedan; another car's middle within both half widths and 0.4 m of it is in its way.
        const p = offWay(path, s, -2.92);
        for (const dx of [-8, 0, 8])
          for (const dz of [-8, 0, 8])
            for (const o of cells.get(key(p.x + dx, p.z + dz)) ?? [])
              if (o.tx * p.tx + o.tz * p.tz < -0.7 && Math.hypot(o.x - p.x, o.z - p.z) < HOVER.x + SEDAN.w + 0.4) met.push(`${r.street} ${route} at ${s} m: ${o.route}`);
      }
    });
    expect(may).toBeGreaterThan(3000);
    expect(met).toEqual([]);
  });

  it("the other carriageway's line within 7 m of the lane beside it holds it, farther off it does not", () => {
    // 3 Maja's 126–162 m: 6–7 m off; Turystyczna's draw apart along its way, its 85–109 m 5–8 m off; Aleja Tysiąclecia's 8–10 m.
    const [maja, turystyczna] = [routesOf("3 Maja")[0]!, routesOf("Turystyczna")[0]!];
    expect(oneWayBeside(wayOf(maja), 126, 162)).toBe(false);
    const free = mayOn(turystyczna);
    expect(free[0]).toBeGreaterThan(105);
    expect(free[0]).toBeLessThan(115);
    expect(mayOn(58).filter((s) => s < 340).length).toBeGreaterThan(100);
  });

  it("till 30 m past it, its tail past its nose: by Lubartowska's junction with Aleja Tysiąclecia, two-way from 230 m on, up to 195 m", () => {
    const last = Math.max(...mayOn(34));
    expect(TRAFFIC_ROUTES[34]!.street).toBe("Lubartowska");
    expect(last).toBeGreaterThan(190);
    expect(last).toBeLessThan(199);
  });

  it("a street that crosses the way at over 45° does not hold it, one that runs into it at less does", () => {
    const [solidarnosci, andersa] = [52, 98];
    expect(TRAFFIC_ROUTES[solidarnosci]!.street).toBe("Aleja Solidarności");
    expect(TRAFFIC_ROUTES[andersa]!.street).toBe("Aleja Władysława Andersa");
    expect(mayOn(solidarnosci).filter((s) => s > 697 && s < 747).length).toBeGreaterThan(14);
    expect(mayOn(andersa).filter((s) => s > 21 && s < 67)).toEqual([]);
  });
});

describe("what a unit reads of a car standing on its way (G-1802, G-2135)", () => {
  const [grafa, prusa] = [wayOf(routesOf("Emanuela Grafa")[0]!), wayOf(routesOf("Bolesława Prusa")[0]!)];

  it("where it may go round it, one to stop 5 m short of, room to turn out; another unit 6 m, as ever", () => {
    expect(read(grafa, 290)).toMatchObject({ pass: true, room: 2.5 });
    expect(read(grafa, 290, { room: 3.5 })).toMatchObject({ pass: true, room: 3.5 });
  });

  it("where it may not, one it waits behind, read as one of the traffic's waiting there", () => {
    const { pass, ...still } = standsAt(prusa, 122);
    expect(pass).toBe(true);
    expect(read(prusa, 122)).toEqual({ ...still, pass: false });
    expect(read(prusa, 122, { room: 3.5 })).toEqual({ ...still, room: 3.5, pass: false });
  });

  it("farther aside than `ROUND_MAX` (3.5 m) it waits as before: half both widths and 0.9 m left of the car's middle", () => {
    const beside = (lat: number): boolean | undefined => {
      const [p, at] = [offWay(grafa, 400, lat), standsAt(grafa, 400)];
      return mayRound(grafa, 390, HOVER, [{ ...at, x: p.x, z: p.z }])[0]!.pass;
    };
    // 1.12 + 0.9 + 0.9 = 2.92 m.
    expect(beside(-0.5)).toBe(true);
    expect(beside(-0.65)).toBe(false);
  });

  it("one farther on than it reads its way, and so the streets there, as it is", () => {
    const far = (ahead: number): Obstacle => standsAt(prusa, 122 + ahead);
    for (const [ahead, as] of [[55, false], [95, true]] as const) expect(mayRound(prusa, 122, HOVER, [far(ahead)])[0]!.pass, `${ahead} m`).toBe(as);
  });

  it("where there is no street by the lane, not one way", () => {
    // Grafa's lane moved 60 m to its right, off the streets.
    const aside = lanePath(Array.from({ length: 20 }, (_, k) => offWay(grafa, 380 + k, 60)).map((p) => [p.x, p.z] as const), Array.from({ length: 20 }, () => 9));
    expect(oneWayBeside(grafa, 380, 400)).toBe(true);
    expect(oneWayBeside(aside, 0, 10)).toBe(false);
  });

  it("a body, and one not standing there for good, it reads as they are", () => {
    const body: Obstacle = { ...standsAt(prusa, 122), yaw: undefined };
    const waiting = standsAt(grafa, 290, { pass: false });
    expect(mayRound(prusa, 112, HOVER, [body])[0]).toBe(body);
    expect(mayRound(grafa, 280, HOVER, [waiting])[0]).toBe(waiting);
  });
});
