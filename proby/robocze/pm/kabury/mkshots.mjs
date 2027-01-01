import { writeFileSync } from "node:fs";
const H = { kind: "heroine" };
const J = (tint, mesh) => ({ torso: { tint, attachments: [{ point: "chest", mesh }] } });
const A = (primary, secondary, melee, active, garments = {}) => ({ weapons: { primary, secondary, melee, active }, garments, implants: [] });
const hebi = { ...J("jacket-hebi", "jacket-techwear"), legs: { tint: "cargo" } };
const tess = { ...J("jacket-tessen", "vest-plate"), head: { attachments: [{ point: "head", mesh: "helmet" }] }, legs: { tint: "kevlar" } };
const kag = { ...J("vest", "vest-plate"), head: { attachments: [{ point: "eyes", mesh: "visor" }] }, legs: { tint: "kevlar" } };
const row = (figs, dx = 0.95, h = 640, w = 320, ty = 0.86, dist = 6.2) => ({ figs: figs.map((f, i) => ({ ...f, at: [((figs.length - 1) / 2 - i) * dx, 0, 0] })), from: [0, 1.15, dist], to: [0, ty, 0], fov: 2 * Math.atan(0.98 / dist), w: Math.round(w * figs.length * dx / 0.95), h });
const views = [0, -0.75, -Math.PI / 2, Math.PI, Math.PI / 2];
const all = (look, extra = {}) => row(views.map((yaw) => ({ view: H, look, yaw, ...extra })), 0.9, 640, 300);
const pair = (view, look) => [0, Math.PI * 0.92].map((yaw) => ({ view, look, yaw }));
const g = { kind: "enemy", preset: "ganger", look: 3 }, c = { kind: "enemy", preset: "corpo", look: 1 };
const sekiA = A("rifle", "pistol", "blade", "secondary"), sekiB = A("shotgun", "pistol", "baton", "secondary");
writeFileSync(new URL("shots.json", import.meta.url), JSON.stringify({
  sekiA: all(sekiA), sekiB: all(sekiB),
  ludzie: row([...pair(c, A("rifle", null, null, "primary", tess)), ...pair(c, A("smg", null, null, "primary", kag)), ...pair(g, A("smg", null, null, "primary", hebi))], 1, 640, 300),
  gang: row([...pair(g, A(null, "pistol", null, "secondary", hebi)), ...pair(g, A(null, null, "baton", "melee", hebi)), { view: g, look: A(null, "pistol", null, "secondary", hebi), yaw: -1.57 }, { view: g, look: A(null, null, "baton", "melee", hebi), yaw: 1.57 }], 1, 640, 300),
  ruch: row([{ view: H, look: sekiA, yaw: -1.57, speed: 4.5 }, { view: H, look: sekiA, yaw: 2.5, speed: 4.5 }, { view: H, look: sekiA, yaw: -1.2, crouch: 1 }, { view: H, look: sekiB, yaw: 1.9, crouch: 1 }], 1.35, 640, 420),
  auto: row([{ view: H, look: sekiA, yaw: -1.2 }, { view: H, look: sekiA, yaw: 1.2 }, { view: H, look: sekiB, yaw: 2.4 }].map((f, i) => ({ ...f, car: { act: "drive", t: 0, yaw: f.yaw, seat: { x: (1 - i) * 1.3, y: 0.55, z: 0 }, floor: 0.2 } })), 1.3, 640, 420),
  zbl: { figs: [{ view: H, look: sekiA, yaw: -1.57, crouch: 1, at: [0.75, 0, 0] }, { view: H, look: sekiB, yaw: 1.57, crouch: 1, at: [-0.15, 0, 0] }, { view: g, look: A(null, "pistol", null, "secondary", hebi), yaw: -1.2, crouch: 1, at: [-1.0, 0, 0] }], from: [-0.1, 1.1, 3.2], to: [-0.1, 0.75, 0], fov: 0.42, w: 1280, h: 640 },
  blisko: { figs: [{ view: H, look: sekiA, yaw: -1.57, at: [1.3, 0, 0] }, { view: H, look: sekiA, yaw: 3.14, at: [0.65, 0, 0] }, { view: H, look: sekiA, yaw: 1.57, at: [0, 0, 0] }, { view: H, look: A(null, "pistol", null, "secondary"), yaw: -1.2, drawn: true, at: [-0.65, 0, 0] }, { view: g, look: A(null, null, "baton", "melee", hebi), yaw: 1.57, at: [-1.3, 0, 0] }], from: [0, 1.2, 6], to: [0, 1.12, 0], fov: 0.2, w: 1560, h: 560 },
  hebi: { figs: [0, 0.6, 1.57, 3.14, -1.57, -0.8].map((yaw, i) => ({ view: g, look: i > 2 ? A(null, "pistol", "baton", "secondary", hebi) : A(null, "pistol", "baton", "secondary", hebi), yaw, at: [(2.5 - i) * 0.75, 0, 0] })), from: [0, 1.3, 6.2], to: [0, 1.15, 0], fov: 0.19, w: 1800, h: 560 },
  lupa: { figs: [1.57, -1.57, 0.5, -0.5].map((yaw, i) => ({ view: g, look: A(null, "pistol", "baton", "secondary", hebi), yaw, at: [(1.5 - i) * 0.55, 0, 0] })), from: [0, 1.25, 6.2], to: [0, 1.1, 0], fov: 0.1, w: 1560, h: 460 },
  lupa2: { figs: [-1.57, 1.57, 3.14].map((yaw, i) => ({ view: H, look: i > 1 ? sekiA : A(null, "pistol", null, "secondary"), yaw, drawn: true, at: [(1 - i) * 0.6, 0, 0] })), from: [0, 1.15, 6.2], to: [0, 1.0, 0], fov: 0.11, w: 1560, h: 560 },
  wauto: { figs: [{ view: H, look: sekiA, yaw: 1.2, inCar: "hatchback", at: [2.4, 0, 0] }, { view: H, look: sekiB, yaw: 2.3, inCar: "hatchback", at: [-2.4, 0, 0] }], from: [0, 1.9, 7], to: [0, 0.75, 0], fov: 0.5, w: 1560, h: 560 },
  wauto2: { figs: [{ view: H, look: sekiA, yaw: 1.57, inCar: "hatchback", at: [0, 0, 0] }], from: [0.1, 1.5, 3.6], to: [0.1, 0.9, 0], fov: 0.45, w: 1560, h: 700 },
  lupa3: { figs: [1.57, -1.57, 2.6].map((yaw, i) => ({ view: H, look: i > 1 ? sekiB : A(null, "pistol", null, "secondary"), yaw, crouch: 1, at: [(1 - i) * 0.9, 0, 0] })), from: [0, 0.9, 6.2], to: [0, 0.75, 0], fov: 0.17, w: 1560, h: 560 },
  pm: { figs: [2.2, 1.57, 3.14, -2.2, -1.57, 0.4].map((yaw, i) => ({ view: g, look: A("smg", null, null, "primary", hebi), yaw, drawn: true, at: [(2.5 - i) * 0.8, 0, 0] })), from: [0, 1.35, 6.2], to: [0, 1.15, 0], fov: 0.17, w: 1800, h: 480 },
  reka: row([{ view: H, look: A("rifle", "pistol", "blade", "secondary"), yaw: -0.5, drawn: true }, { view: H, look: A("rifle", "pistol", "blade", "primary"), yaw: -0.5, drawn: true }, { view: H, look: A("rifle", "pistol", "blade", "melee"), yaw: -0.5, drawn: true }], 1.2, 640, 400),
}));
