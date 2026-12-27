p='/tmp/claude-0/s/999399459739/scratchpad/v-sceny2/packages/sim/test/v-sceny2-a.test.ts'
s=open(p).read()
s=s.replace('const pos = (d','''const inMap = (t: T, a: number, r: number) => t.sim.streamer.chunkIdAt(pos(t.def, a, r)) !== "";
/** An angle whose whole ray (r = 0..max) lies in the map. */
const angle = (t: T, rs: number[]) => { for (let i = 0; i < 48; i++) { const a = (i * Math.PI) / 24 + 0.05; if (rs.every((r) => inMap(t, a, r))) return a; } return null; };
const pos = (d''',1)
i=s.index('describe("return"'); j=s.index('const reload')
s=s[:i]+'''describe("return", () => {
  for (const id of ["s7_neko", "targ_fortune", "doki_laidoff", "doki_gull"]) it(id, () => {
    const def = ENCOUNTERS.find((d) => d.id === id)!; const R = def.radius;
    for (const d of [60, 90, 130, 300, 500]) {
      const t = start(def); const a = angle(t, [R + 8, d]); if (a === null) { out(["noangle", id, d]); continue; }
      teleportPlayer(t.sim, pos(def, a, R + 8)); step(t, 3); const n = [here(t).length];
      for (let r = 0; r < 2; r++) { teleportPlayer(t.sim, pos(def, a, d)); step(t, 200); teleportPlayer(t.sim, pos(def, a, R + 8)); step(t, 5); n.push(here(t).length); }
      teleportPlayer(t.sim, pos(def, a, R - 1)); step(t, 3);
      out(["tele", id, d, n, t.max, t.log, here(t).map((e) => e.id), t.sim.session.gameOver]);
    }
    const w = start(def); const rs = Array.from({ length: 60 }, (_, i) => 3 + i * 5).filter((r) => r <= 130); const a = angle(w, rs) ; if (a === null) { out(["noangle-walk", id]); return; }
    const n: number[] = []; glide(w, a, R + 14, R + 6); n.push(here(w).length);
    for (let r = 0; r < 2; r++) { glide(w, a, R + 6, 130, 12); glide(w, a, 130, R + 6, 12); n.push(here(w).length); }
    glide(w, a, R + 6, R - 1, 5); step(w, 3); out(["walk", id, 130, n, w.max, w.log, here(w).map((e) => e.id), w.sim.session.gameOver]);
  }, 600_000);
  it("saved between, out cold, hidden, the Targ three at once", () => {
    for (const def of NPC) {
      let t = start(def); const a = angle(t, [def.radius + 8, 300])!;
      const n: number[] = [];
      for (const c of "RSRLSRLR") { t = OPS[c]!(t, a); if (c === "R") n.push(here(t).length); }
      teleportPlayer(t.sim, pos(def, a, 1.5)); step(t, 3);
      out(["saved", def.id, n, t.max, t.log]);
      // Out cold: she leaves and comes back.
      const u = start(def); teleportPlayer(u.sim, pos(def, a, def.radius + 8)); step(u, 3);
      const e = here(u)[0]!; (u.sim.world as any).addComponent(e, "unconscious", true); step(u, 3); const cold = here(u).length;
      OPS.L!(u, a); OPS.R!(u, a); out(["cold", def.id, cold, here(u).length, u.max, u.sim.domain.flags.filter((f) => f.startsWith("dead:"))]);
    }
    const t = start(ENCOUNTERS.find((d) => d.id === "targ_debt")!); const s = (t.sim as any); void s;
    const three = street(19.5); for (const g of [...three.world.with("ai")]) three.world.remove(g);
    const at = ground(768, 382); const seen: number[] = [];
    for (let i = 0; i < 600; i++) { teleportPlayer(three, at); three.step(); if (i % 60 === 0) seen.push([...three.world].filter((e) => !e.key && !(e as any).passerby && !e.player && e.view?.kind === "npc" && ["targ_fortune", "targ_debt", "targ_idol"].some((id) => { const d = ENCOUNTERS.find((x) => x.id === id)!; return Math.hypot(e.position.x - d.at.x, e.position.z - d.at.z) < 1; })).length); }
    out(["targ", seen, three.session.street2.npcs]);
  }, 600_000);
});
'''+s[j:]
s=s.replace('for (const [k, def] of NPC.entries()) it(def.id, () => {\n    for (const seq','for (const [k, def] of NPC.entries()) if (def.id.startsWith("doki")) it(def.id, () => {\n    for (const seq')
s=s.replace('const a = 0.5; let t = start(def, 9);','let t = start(def, 9); const a = angle(t, [def.radius + 8, 300])!;')
open(p,'w').write(s)
