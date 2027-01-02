import json
B='/home/user/SpinalTap/.claude/worktrees/obejscie/packages/sim/'
def ed(p,prs):
    s=open(B+p).read()
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    open(B+p,'w').write(s)
ed('src/world/vehicle/beside-car.ts',[
('that stand on the floor `y`, without `self`. */\nexport const standingCars = (ctx: SimContext, y: number, self: EntityId | null = null)','that stand on the floor `y`. */\nexport const standingCars = (ctx: SimContext, y: number)'),
('if (v.id !== self && Math.abs(v.vehicle.v)','if (Math.abs(v.vehicle.v)'),
('if (e.id !== self && Math.hypot(e.car.vel.x','if (Math.hypot(e.car.vel.x'),
])
ed('src/world/police-doors.ts',[
('''/** The door of the man of seat `seat` of the car `car` where it stands. */
export const doorNow = (ctx: SimContext, car: Car, seat: number): CrewDoor => crewDoor(ctx, standingAs(car), car.position.y, seat);''','''/** The door of the man of seat `seat` of the car `car` where it stands, as `crewDoor`. */
export const doorNow = (ctx: SimContext, car: Car, seat: number, clear?: (d: CrewDoor) => boolean): CrewDoor => crewDoor(ctx, standingAs(car), car.position.y, seat, clear);'''),
(''' * got out before it came, and walked at that place for good.
''',''' * got out before it came, and walked at that place for good. Their own car, over a body's radius off it, is no matter.
'''),
('standingCars(ctx, floorOf(car), car.id)','standingCars(ctx, floorOf(car))'),
('return crewDoor(ctx, standingAs(car), car.position.y, seat, (d)','return doorNow(ctx, car, seat, (d)'),
])
ed('test/round-cars.test.ts',[
('''    const walled = [wall(-2.4, 2.4, 3.6, 3.8), wall(-2.4, -1.7, 1.5, 3.8), wall(1.7, 2.4, 1.5, 3.8)];
''','''    const walled = [wall(-2.4, 2.4, 3.6, 3.8), ...[-1, 1].flatMap((k) => [wall(Math.min(1.9 * k, 2.4 * k), Math.max(1.9 * k, 2.4 * k), 0.5, 3.8), wall(Math.min(1.6 * k, 2.4 * k), Math.max(1.6 * k, 2.4 * k), -0.5, 0.5)])];
'''),
])
ed('test/police-crew-blocked.test.ts',[
('''  it("goes round to the other door when''','''  it("gets in each by his own door with no car there, his last steps to it one walk", () => {
    const sim = calledOut(1);
    const acts = new Map<string, Set<object>>();
    for (let i = 0; i < 20 * 60 && stage(sim) !== "return"; i++) {
      sim.step();
      for (const a of unitOf(sim)?.acts ?? []) if (a.act.kind === "enter") acts.set(`${a.key} ${a.right}`, (acts.get(`${a.key} ${a.right}`) ?? new Set()).add(a));
    }
    expect([...acts.keys()].map((k) => k.endsWith("true")).sort()).toEqual([false, true]);
    expect([...acts.values()].map((s) => s.size)).toEqual([1, 1]);
  });

  it("goes round to the other door when'''),
('''    const clip = () => unitOf(late)!.acts.some((a) => a.act.kind === "enter" && !onTheWay(a.act));
    expect(until(late, clip, 30)).toBe(true);
    const { key } = unitOf(late)!.acts[0]!;
''','''    const clip = () => unitOf(late)!.acts.find((a) => a.act.kind === "enter" && !onTheWay(a.act));
    expect(until(late, () => clip() !== undefined && walkingIn(late) !== undefined, 30)).toBe(true);
    const { key } = clip()!;
'''),
('''    expect(unitOf(late)!.acts.map((a) => a.key)).toContain(key);
''','''    expect(unitOf(late)!.acts.map((a) => a.key)).toEqual([key]);
'''),
('''    expect(seats(late)).toContain("in");
''','''    expect(seats(late)).toMatch(/in/);
'''),
])
p='/home/user/SpinalTap/.claude/worktrees/obejscie/docs/mutacje/g-2365.json'; d=json.load(open(p))
d['mutacje']=[m for m in d['mutacje'] if 'własny wóz' not in m['nazwa']]
d['testy']=d['testy']+['packages/sim/test/police-crew-fence.test.ts']
open(p,'w').write(json.dumps(d,ensure_ascii=False,indent=1)+'\n')
