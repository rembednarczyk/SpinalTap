p='packages/engine/test/whole-figure.test.ts'
s=open(p).read()
a=s.index('const stage = fingerStage'); b=s.index('/** How high the lowest point')
s=s[:a]+'''const URLS = { url: "whole-figure.glb" };
const stage = fingerStage(() => 999 as EntityId, { civilian: URLS, ganger: URLS } as unknown as Parameters<typeof fingerStage>[1], 12);
type Id = Parameters<typeof stage.views.move>[0];
/** One of the figure as the game has him in the street, and one who fights with bare fists. */
const [HE, BRAWLER] = [1 as Id, 2 as Id];
const FISTS: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "melee" }, garments: {}, implants: [] };
const meshesOf = (id: Id): AbstractMesh[] => stage.scene.meshes.filter((m) => m.name.startsWith(`e${id}-m-`) && m.getTotalVertices() > 0 && m.isEnabled());
let meshes: AbstractMesh[] = [];
const arms = new Map<Id, ArmClearance>();
const rig = (id: Id) => stage.views.rigOf(id)!;
const bone = (name: string, id: Id = HE): TransformNode => stage.scene.getTransformNodeByName(`e${id}-m-${name}`)!;
const part = (name: string): AbstractMesh => meshes.find((m) => m.name.endsWith(name))!;

beforeAll(async () => {
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array(FILE).buffer) }));
  const spawn = (id: Id, view: unknown): void => stage.views.spawn(id, view as Parameters<typeof stage.views.spawn>[1], STAND);
  spawn(HE, { kind: "npc", preset: "civilian" });
  spawn(BRAWLER, { kind: "enemy", preset: "ganger" });
  stage.views.setAppearance(BRAWLER, FISTS);
  await stage.ready();
  meshes = meshesOf(HE);
  for (const id of [HE, BRAWLER]) arms.set(id, ArmClearance.of(meshesOf(id), `e${id}-m-`));
});
afterAll(() => {
  vi.unstubAllGlobals();
  stage.scene.getEngine().dispose();
});

const at = new Map<Id, number>();
const play = (id: Id, doing: Partial<Transform>, frames: number, each?: (i: number) => void): void => {
  for (let i = 0; i < frames; i++) {
    const z = (at.get(id) ?? 0) + (doing.speed ?? 0) / 30;
    at.set(id, z);
    stage.cam.set(0, 1.6, z - 4);
    stage.views.move(id, { ...STAND, position: { x: 0, y: 0, z }, ...doing } as Transform);
    stage.views.update(1 / 30);
    each?.(i);
  }
};
/** The deepest a hand or a forearm was in anything, looked at every `every` frames, and where. */
const deepest = (id: Id, doing: Partial<Transform>, frames: number, every: number): { depth: number; where: string } => {
  const seen = { depth: 0, where: "" };
  play(id, doing, frames, (i) => {
    if (i % every > 0) return;
    const now = arms.get(id)!.read();
    for (const k of ["hand", "fore"] as ArmPart[]) for (const r of now[k]) if (r.depth > seen.depth) Object.assign(seen, { depth: r.depth, where: `${r.of} in ${r.into}, frame ${i}` });
  });
  return seen;
};
'''+s[b:]
s=s.replace('const ID = 1 as EntityId;\nconst PREFIX = `e${ID}-m-`;\n','')
s=s.replace('import type { EntityId, Transform }','import type { AppearanceDescriptor, EntityId, Transform }')
s=s.replace(', PREFIX)',', `e${HE}-m-`)')
c=s.index('describe("a whole figure of the generator in the game\'s clips"')
s=s[:c]+'''describe("a whole figure of the generator in the game's clips", () => {
  it.each([["standing", 0], ["walking", 1.4], ["running", 5.5]] as const)("%s: the hands out of the body and the clothes, the soles on the floor", (_, speed) => {
    play(HE, { speed }, 30);
    const seen = deepest(HE, { speed }, 30, 3);
    const soles: number[] = [];
    play(HE, { speed }, 30, () => soles.push(sole()));
    console.info(speed, seen, Math.min(...soles), Math.max(...soles), soles.map((v) => (v * 1000).toFixed(0)).join(" "));
    expect(seen.depth, seen.where).toBeLessThan(DEEP);
    expect(Math.min(...soles)).toBeGreaterThan(-FLOOR);
    expect(speed > 5 ? Math.min(...soles) : Math.max(...soles)).toBeLessThan(FLOOR);
  });

  it("his fingers bend: at ease a little, a brawler's in his fists far more", () => {
    const bent = (id: Id): number =>
      ["Index", "Middle", "Ring", "Little"].flatMap((f) => [1, 2, 3].map((k) => 2 * Math.acos(Math.min(1, Math.abs(bone(`J_Bip_R_${f}${k}`, id).rotationQuaternion!.w))))).reduce((a, b) => a + b, 0) * (180 / Math.PI);
    play(HE, {}, 30);
    play(BRAWLER, {}, 30);
    console.info(bent(HE), bent(BRAWLER));
    expect(bent(HE)).toBeGreaterThan(100);
    expect(bent(BRAWLER)).toBeGreaterThan(1.8 * bent(HE));
  });

  it("a straight: the hands out of the body and the clothes", () => {
    play(BRAWLER, {}, 30);
    startSwing(rig(BRAWLER), 0, 0.45, 0.22, { own: false });
    const seen = deepest(BRAWLER, {}, 30, 2);
    console.info(seen, rig(BRAWLER).swing);
    expect(rig(BRAWLER).swing).toBeNull();
    expect(seen.depth, seen.where).toBeLessThan(DEEP);
  });

  it("falls and lies dead with a hand no deeper in the apron than on the donor's body", () => {
    const seen = deepest(HE, { unconscious: true, dead: true } as Partial<Transform>, 90, 5);
    console.info(seen);
    expect(seen.depth, seen.where).toBeLessThan(DEAD);
  });
});
'''
open(p,'w').write(s)
