import type { BootParams } from "./boot-params";
import { startCityCost } from "./city-cost";
import { type CrowdTrialHost, startCrowdTrial } from "./crowd-trial";

/** The developer's measurement the address asks for (`?koszt=`, `?tlum=`), loaded only then. */
export const startTrial = async ({ crowdTrial, cost }: Pick<BootParams, "crowdTrial" | "cost">, host: Omit<CrowdTrialHost, "params">): Promise<void> => {
  if (cost) await startCityCost({ ...host, params: cost });
  else if (crowdTrial) await startCrowdTrial({ ...host, params: crowdTrial });
};
