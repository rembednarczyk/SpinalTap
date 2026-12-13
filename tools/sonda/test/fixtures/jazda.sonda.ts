/* A sample probe (tools/sonda/test): a sedan on level ground, full throttle for 2 s; through the aliases a probe in the scratchpad uses. */
import { type VehicleModel } from "@seki/core";
import { autoNa, jedz, stanAuta, type Kontekst } from "@seki/sonda";

export default (k: Kontekst) => {
  const model: VehicleModel = "sedan";
  const car = autoNa(model);
  const start = stanAuta(car);
  let kroki = 0;
  jedz(car, { throttle: 1 }, 2, undefined, () => kroki++);
  return { nazwa: k.nazwa, model, kroki, start, koniec: stanAuta(car), brak: Number.NaN };
};
