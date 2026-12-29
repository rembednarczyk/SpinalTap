import json
def edit(p,rs):
    s=open(p).read()
    for a,b in rs:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
F='packages/engine/src/renderer/vehicle-fleet.ts'; B='packages/engine/src/renderer/vehicle-fleet-buffers.ts'
s=open(F).read()
i=s.index('  /** Whether a car is near enough to be drawn'); j=s.index('  private createMesh(kit: CityKit): Mesh {')
s=s[:i]+'''  /** Lays out the shared buffers for the vehicles near enough to be drawn now. */
  private rebuild(kit: CityKit, eye: Eye): void {
    this.dirty = false;
    this.arrived.clear();
    this.closeUps.releaseAll();
    const cars = [...this.members.values()];
    for (const m of cars) m.pair = this.templates.of(kit, m.view);
    this.buffers.lay(cars, eye, this.draws, () => this.mesh ?? this.createMesh(kit));
  }

  /** The cars that came into reach since the last frame take places among the others (G-2148); false when there is none for one. */
  private seat(kit: CityKit, eye: Eye): boolean {
    for (const m of this.arrived) m.pair = this.templates.of(kit, m.view);
    this.arrived.clear();
    return this.buffers.seat(this.members, eye, this.draws);
  }

'''+s[j:]
open(F,'w').write(s)
edit(F,[
("    if (this.dirty) this.rebuild(kit, eye);\n    else this.seat(kit, eye);\n","    if (this.dirty || !this.seat(kit, eye)) this.rebuild(kit, eye);\n"),
('import { FleetBuffers, type Laid, placeOf }','import { type Eye, FleetBuffers, type Laid, placeOf }'),
("    this.moving = pool === \"driving\";\n","    this.moving = pool === \"driving\";\n    this.draws = VEHICLE_LOD[deps.quality].draw;\n"),
("  private readonly buffers = new FleetBuffers();\n","  private readonly buffers = new FleetBuffers();\n  /** How far its vehicles are drawn (m): those further have no place in the buffers (G-2042). */\n  private readonly draws: number;\n"),
])
edit(B,[
('''const sizeOf = (p: Pair)''','''/** Where the camera is (ground plane). */
export interface Eye {
  readonly x: number;
  readonly z: number;
}

/** Whether a car is near enough to be drawn: only those have a place in the buffers (G-2042). */
const inReach = ({ transform: { position: p } }: Laid, eye: Eye, reach: number): boolean => Math.hypot(p.x - eye.x, p.z - eye.z) <= reach;

const sizeOf = (p: Pair)'''),
('''  /** Lays out the buffers for `cars` anew, on the mesh `meshOf` gives; not asked for with nothing to lay out. */
  lay(cars: readonly Laid[], meshOf: () => Mesh): void {''','''  /** Lays out the buffers anew for those of `cars` within `reach` of `eye`, on the mesh `meshOf` gives; not asked for with nothing to lay out. */
  lay(cars: readonly Laid[], eye: Eye, reach: number, meshOf: () => Mesh): void {'''),
('''      m.offset = m.pair ? used : null;
      m.shown = "none";
      if (!m.pair) continue;
''','''      m.offset = null;
      m.shown = "none";
      if (!m.pair || !inReach(m, eye, reach)) continue;
      m.offset = used;
'''),
('''  /** Gives a car that came a place among the others;''','''  /**
   * Gives the cars that came within `reach` of `eye` places among the others; false when there is none for one (then all are
   * to be laid out). A car that went out of it keeps its own till another needs it, so one on the edge is not written each time.
   */
  seat(cars: ReadonlyMap<unknown, Laid>, eye: Eye, reach: number): boolean {
    for (const m of cars.values()) {
      if (m.offset !== null || !inReach(m, eye, reach) || this.fit(m)) continue;
      for (const far of cars.values()) {
        if (inReach(far, eye, reach)) continue;
        this.leave(far);
        far.shown = "none";
      }
      if (!this.fit(m)) return false;
    }
    return true;
  }

  /** Gives a car that came a place among the others;'''),
("  fit(m: Laid): boolean {","  private fit(m: Laid): boolean {"),
])
p='docs/mutacje/pamiec-miasta.json'
d=json.load(open(p))
new={
 "bufory floty dla wszystkich aut miasta":(B,"if (!m.pair || !inReach(m, eye, reach)) continue;","if (!m.pair) continue;"),
 "auto spoza zasięgu dostaje miejsce":(B,"if (m.offset !== null || !inReach(m, eye, reach) ||","if (m.offset !== null ||"),
 "brak miejsca od razu układa flotę od nowa":(B,"        this.leave(far);\n        far.shown = \"none\";\n",""),
 "auto poza zasięgiem traci miejsce, ale dalej uchodzi za pokazane":(B,"        far.shown = \"none\";\n",""),
 "po ułożeniu od nowa auto poza zasięgiem trzyma stare miejsce":(B,"      m.offset = null;\n      m.shown = \"none\";\n      if","      m.shown = \"none\";\n      if"),
 "miejsce oddają też auta w zasięgu":(B,"        if (inReach(far, eye, reach)) continue;\n",""),
 "miejsca o pół zasięgu":(F,"this.draws = VEHICLE_LOD[deps.quality].draw;","this.draws = VEHICLE_LOD[deps.quality].draw * 0.5;"),
 "miejsca o trzy zasięgi":(F,"this.draws = VEHICLE_LOD[deps.quality].draw;","this.draws = VEHICLE_LOD[deps.quality].draw * 3;"),
 "nowe wyglądy nie układają floty od nowa":(F,"if (this.dirty || !this.seat(kit, eye))","if (!this.seat(kit, eye))"),
}
for m in d['mutacje']:
    if m['nazwa'] in new: m['plik'],m['tekst'],m['zamiana']=new.pop(m['nazwa'])
    assert open(m['plik']).read().count(m['tekst'])==1,m
assert not new,new
open(p,'w').write(json.dumps(d,ensure_ascii=False,indent=1)+"\n")
