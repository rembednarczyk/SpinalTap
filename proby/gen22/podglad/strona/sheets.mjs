const O = { x: 0, y: 0, z: 0 };
const v = (x, y, z) => ({ x, y, z });
const deg = Math.PI / 180;
// Postac patrzy na +Z przy yaw 0; kamera z przodu stoi na +Z.
const around = (a, d, y = 1.1, ty = 0.92) => ({ pos: v(Math.sin(a * deg) * d, y, Math.cos(a * deg) * d), target: v(0, ty, 0) });
const M = (o = {}) => ({ mori: { at: O, ...o } });
const body = (label, a, o, steps = 30, d = 3.1) => ({ label, ...around(a, d), fov: 0.72, who: M(o), steps });
const faceC = (label, face, a = 0) => ({ label, pos: v(0, 1.6, 1), target: v(0, 1.6, 0), head: { d: 0.8, a }, fov: 0.42, who: M({ activity: 'talk' }), steps: 20, face });
export const sheets = {
  szybki: { w: 320, h: 480, cols: 6, day: 1, cells: [body('przod', 0, { activity: 'talk' }, 20), body('bok', 90, { activity: 'talk' }, 20), body('chod', 90, { speed: 1.2 }, 25), body('siedzi', 60, { activity: 'sit' }, 40), body('siedzi + 1,2 m/s', 60, { activity: 'sit', speed: 1.2 }, 40), body('siedzi + 0,5 m/s', 60, { activity: 'sit', speed: 0.5 }, 40)] },
  obrot: { w: 400, h: 600, cols: 4, day: 1, cells: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({ ...body(`obrot ${a}`, a, { activity: 'talk' }, a === 0 ? 30 : 1), same: a > 0 })) },
  pozy: { w: 400, h: 600, cols: 5, cells: [
    body("stoi (losowany klip)", 30, {}), body("chod 1", 90, { speed: 1.4 }, 25), body("chod 2", 90, { speed: 1.4 }, 8), body("bieg", 60, { speed: 5.5 }, 25), body("kuca", 30, { crouch: 1 }, 30),
    body("siedzi", 40, { activity: "sit" }, 40), body("telefon", 20, { activity: "phone" }, 40), body("rozmowa", 0, { activity: "talk" }, 50), body("ranny chod", 40, { speed: 1.2, hurt: 1 }, 40), body("siedzi i jedzie 1,2 m/s", 40, { activity: "sit", speed: 1.2 }, 40)] },
  miny: { w: 360, h: 360, cols: 4, day: 1, cells: [faceC("neutralna", {}), faceC("blink", { blink: 1 }), faceC("a", { a: 1 }), faceC("i", { i: 1 }), faceC("u", { u: 1 }), faceC("e", { e: 1 }), faceC("o", { o: 1 }), faceC("3/4", {}, 40)] },
  rozmowa: { seki: true, w: 960, h: 540, cols: 2, cells: [
    { label: "FPP Seki, 1,6 m, noc", pos: v(0, 1.5, 1.6), target: v(0, 1.42, 0), who: M({ activity: "talk" }), steps: 40, face: { a: 0.6 } },
    { label: "TPP zza ramienia Seki", pos: v(-0.55, 1.75, 3.8), target: v(-0.1, 1.35, 0), who: { mori: { at: O, activity: "talk" }, heroine: { at: v(0, 0, 1.6), yaw: Math.PI } }, steps: 40, face: { a: 0.6 } }] },
  odleglosci: { seki: true, w: 480, h: 540, cols: 3, rw: 1280, rh: 720, crop: 0, cells: [] },
  szereg: { seki: true, cast: true, w: 1500, h: 620, cols: 1, day: 1, cells: [{ label: "szereg: Seki, BADANY, Kaito, Genzo, Ume, Kurosawa", pos: v(-1.75, 1.1, 5.2), target: v(-1.75, 0.95, 0), fov: 0.42, steps: 20,
    who: { heroine: { at: v(0, 0, 0) }, mori: { at: v(-0.7, 0, 0), activity: 'talk' }, kaito: { at: v(-1.4, 0, 0), activity: 'talk' }, genzo: { at: v(-2.1, 0, 0) }, ume: { at: v(-2.8, 0, 0) }, kurosawa: { at: v(-3.5, 0, 0) } } }] },
};

// Kazda odleglosc w rozdzielczosci gry 1280x720 i jej polu widzenia; wycinek srodka powiekszony bez wygladzania.
export const far = [3, 10, 25].map((d) => ({ w: 480, h: 540, cols: 1, rw: 1280, rh: 720, crop: Math.round(1900 / d), cells: [{ label: `${d} m, powiekszenie x${(480 / Math.round(1900 / d)).toFixed(1)}`, pos: v(0.2, 1.5, d), target: v(0.2, 0.9, 0), who: { mori: { at: O, activity: "talk" }, heroine: { at: v(0.75, 0, 0) } }, steps: 20 }] }));
