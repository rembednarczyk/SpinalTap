import { describe, expect, it } from "vitest";
import { facesAt, seatCabins } from "./seat-cabins";

/**
 * The seat's cushion seen from over it (G-1558): in every cabin of `tools/city_vehicle_cabin.py` the cushion's top was
 * turned down (`_seat` wound it to -y), so the renderer, culling back faces, drew the floor's carpet through it and left
 * the bolsters' sides alone in the seat's leather (the taxi through its open door, verifier of ADR-0131 E1c).
 */
describe("the driver's seat's cushion in every cabin she drives (G-1558)", () => {
  const cabins = seatCabins();

  it.each(cabins.map((c) => [c.name, c] as const))("turns the cushion's top up to her in %s: the leather over the floor, not the carpet through it", (_, { template, seat, rise }) => {
    const wrong: string[] = [];
    // Under her hips and round them on the cushion (its front 0.2 m ahead of her hips, its rear 0.155 m behind).
    for (const [dx, dz] of [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.12], [0, -0.1]] as const) {
      // The first face a ray down from her chest meets: the cushion's top, turned up, over the floor (`seatFaults`'s
      // cushion: 0.15 m over a car's road, `rise` higher in a hovercar).
      const top = facesAt(template, seat.x + dx, seat.z + dz)
        .filter((f) => f.y < seat.y + 0.3)
        .at(-1);
      if (!top || !top.up || top.y <= rise + 0.15) wrong.push(`${dx},${dz}: ${top ? `${top.y.toFixed(3)} ${top.up ? "up" : "down"}` : "none"}`);
    }
    expect(wrong).toEqual([]);
  });
});
