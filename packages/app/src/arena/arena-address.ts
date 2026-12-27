import { SITUATION_IDS, type SituationId, isSituation } from "./situations";

/** Broad day, whatever the hour the game starts at. */
const NOON = 13;

export const situationNamed = (name: string): SituationId => {
  if (!isSituation(name)) throw new Error(`arena: ${name}? (${SITUATION_IDS.join(", ")})`);
  return name;
};

/** What the page's address asks for besides the game's own parameters: `?arena=<situation>&godzina=<hour>`. */
export const arenaAddress = (search: string): { readonly situation: SituationId; readonly hour: number } => {
  const params = new URLSearchParams(search);
  return { situation: situationNamed(params.get("arena") || SITUATION_IDS[0]!), hour: Number(params.get("godzina") ?? NOON) };
};

/** `search` with the situation and the hour of the moment in it, the rest of it as it was. */
export const arenaSearch = (search: string, on: { readonly situation: SituationId; readonly hour: number }): string => {
  const params = new URLSearchParams(search);
  params.set("arena", on.situation);
  params.set("godzina", String(on.hour));
  return `?${params}`;
};
