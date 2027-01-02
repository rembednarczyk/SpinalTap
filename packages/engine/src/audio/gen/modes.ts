import type { Material, Part, Plate } from "./cards";
import { PI, clamp, exp, ln, pow, sinTurn } from "./math";
import type { Random } from "./signal";

/** Speed of sound in air, m/s. */
export const AIR = 343;
/** Damping of a part's mounts at any pitch, 1/s. */
export const MOUNT_DECAY = 8;
/** The lowest tone worth a voice: under it neither a phone nor a headphone plays it. */
const LOWEST = 35;
/** A free beam's first numbers βL; the rest run (2k+1)π/2. */
const FREE = [4.730040745, 7.853204624, 10.995607838];

/** Bending stiffness over mass of a sheet, sqrt(D/ρh), m²/s: twice the thickness, twice every tone. */
export const sheetSpeed = (m: Material, thickness: number): number => thickness * Math.sqrt(m.young / (12 * m.density * (1 - m.poisson * m.poisson)));

/** Tone (Hz) of a sheet held at its edges with `m` and `n` half waves along its sides. */
export const plateTone = (p: Plate, m: number, n: number): number => (PI / 2) * sheetSpeed(p.material, p.thickness) * ((m * m) / (p.a * p.a) + (n * n) / (p.b * p.b));

/** One tone of a part: pitch, damping (1/s), how loud a push of 1 N·s makes it, and its shape (half waves along the sides). */
export interface Mode {
  readonly f: number;
  readonly decay: number;
  readonly gain: number;
  readonly m: number;
  readonly n: number;
}

/** Share of a part's motion that leaves as sound: little under the pitch its size carries, less than all under its critical one. */
const radiated = (f: number, size: number, critical: number): number => {
  const low = (f * size) / AIR;
  return ((low * low) / (1 + low * low)) * Math.min(1, f / critical);
};

/** Mass (kg) and the sounding area (m²) of a part. */
export const massOf = (p: Part): { mass: number; area: number } =>
  p.shape === "plate"
    ? { mass: p.material.density * p.a * p.b * p.thickness, area: p.a * p.b }
    : { mass: p.material.density * p.length * 4 * p.side * p.wall, area: p.length * p.side };

const tonesOf = (p: Part, top: number): { f: number; m: number; n: number }[] => {
  const tones: { f: number; m: number; n: number }[] = [];
  if (p.shape === "beam") {
    // A closed thin square's radius of gyration is side/√6.
    const c = (Math.sqrt(p.material.young / p.material.density) * p.side) / Math.sqrt(6) / (2 * PI * p.length * p.length);
    for (let k = 0; ; k++) {
      const beta = FREE[k] ?? (k + 1.5) * PI;
      const f = beta * beta * c;
      if (f > top) return tones;
      tones.push({ f, m: k + 1, n: 0 });
    }
  }
  for (let m = 1; plateTone(p, m, 1) <= top; m++) for (let n = 1; ; n++) {
    const f = plateTone(p, m, n);
    if (f > top) break;
    if (f >= LOWEST) tones.push({ f, m, n });
  }
  return tones;
};

/**
 * Up to `voices` tones of a part up to `top` Hz. A car's sheet has thousands: the range is cut into even steps of
 * pitch and one tone drawn in each stands for all of its step, as loud as they are together.
 */
export const modesOf = (p: Part, voices: number, top: number, random: Random): Mode[] => {
  const tones = tonesOf(p, top);
  const { mass, area } = massOf(p);
  const critical = p.shape === "plate" ? (AIR * AIR) / (2 * PI * sheetSpeed(p.material, p.thickness)) : LOWEST;
  const size = p.shape === "plate" ? 2 * (p.a + p.b) : 2 * p.side;
  const steps: { f: number; m: number; n: number }[][] = Array.from({ length: voices }, () => []);
  const span = ln(top / LOWEST);
  for (const t of tones) steps[clamp(Math.floor((ln(t.f / LOWEST) / span) * voices), 0, voices - 1)]!.push(t);
  return steps.flatMap((step) => {
    if (step.length === 0) return [];
    const t = step[Math.floor(random() * step.length)]!;
    return [{ ...t, decay: MOUNT_DECAY + PI * p.material.loss * t.f, gain: (4 / mass) * Math.sqrt(area * radiated(t.f, size, critical) * step.length) }];
  });
};

/** How loud a push of 1 N·s makes all of a sheet's tones in the half octave around `f`, as the mean of any place it lands. */
export const bandGain = (p: Plate, f: number): number => {
  const { mass, area } = massOf(p);
  const speed = sheetSpeed(p.material, p.thickness);
  const count = ((area / 2) * 0.35 * f) / speed;
  // Half the peak for the place, 1/√2 for a sine.
  return ((4 / mass) * Math.sqrt(area * radiated(f, 2 * (p.a + p.b), (AIR * AIR) / (2 * PI * speed)) * count)) / (2 * Math.sqrt(2));
};

/** How much a push at (x, y), shares of the sides, moves a tone. */
export const shapeAt = (mode: Mode, x: number, y: number): number => sinTurn((mode.m * x) / 2) * (mode.n === 0 ? 1 : sinTurn((mode.n * y) / 2));

/** Length (s) of a push between two bodies by Hertz: shorter for a lighter, harder or faster one. */
export const contactTime = (mass: number, radius: number, a: Material, b: Material, speed: number): number => {
  const give = (1 - a.poisson * a.poisson) / a.young + (1 - b.poisson * b.poisson) / b.young;
  return 2.87 * pow((mass * mass * give * give) / (radius * Math.max(speed, 0.01)), 0.2);
};

/** Half-octave bands from `low` to `top` Hz. */
export const bandsOf = (low: number, top: number): number[] => {
  const bands: number[] = [];
  for (let f = low; f < top; f *= exp(ln(2) / 2)) bands.push(f);
  return bands;
};
