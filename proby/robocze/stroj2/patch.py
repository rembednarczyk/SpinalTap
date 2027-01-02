import re
p='tools/character-preview/src/sheets.ts'; s=open(p).read()
s=s.replace('  kolnierz: [collar],','  kolnierz: TMP,')
s=s.replace('export const SHEETS = {','''const A = (label: string, stance: any, steps: number, angle: number, first = true) => ({ label, camera: { from: [Math.sin(angle * Math.PI / 180) * 0.95, 1.5, Math.cos(angle * Math.PI / 180) * 0.95] as const, to: [0, 1.27, 0] as const, fov: 0.42 }, who: { seki: stance }, steps, keep: !first });
const H = { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: { id: "hebi_jacket", tint: "jacket-hebi", attachments: [{ point: "chest", mesh: "jacket-techwear" }] } }, implants: [] };
const TMP: Sheet[] = [
  { width: 400, height: 320, columns: 4, daylight: 1, cells: [-1.2, -0.8, 0.8, 1.2].flatMap((p) => [20, 340].map((a, i) => A(`pitch ${p} kat ${a}`, { aim: 1, pitch: p }, i ? 0 : 34, a, i === 0))) },
  { width: 400, height: 320, columns: 4, daylight: 1, cells: ([["stoi", { look: H }, 20], ["celuje", { look: H, aim: 1 }, 34], ["bieg", { look: H, speed: 3.5 }, 42]] as const).flatMap(([l, st, n]) => [180, 130, 230, 0].map((a, i) => A(`hebi ${l} ${a}`, st, i ? 0 : n, a, i === 0))) },
];
export const SHEETS = {''')
open(p,'w').write(s)
p='tools/character-preview/src/page/main.ts'; s=open(p).read()
s=s.replace("    pitch: 0,\n    speed: stance.speed","    pitch: (stance as any).pitch ?? 0,\n    speed: stance.speed")
s=s.replace('''  renderer.setActivity(id, stance.activity ?? null);
};''','''  if ((stance as any).look) renderer.setAppearance(id, (stance as any).look);
  renderer.setActivity(id, stance.activity ?? null);
};''')
s=s.replace('''  await patiently("modele", () => renderer.stats.modelsLoading === 0);
};''','''  await patiently("modele", () => renderer.stats.modelsLoading === 0);
  await nap(600);
};''')
open(p,'w').write(s)
