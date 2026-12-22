import { CONTRACT_BONUS, type Contract, type DomainState, contractKind } from "@seki/core";
import { type ContractBonusVm, patchUi } from "@seki/ui";
import { bonusVm, debriefVm, questDebriefVm } from "../contract-hud";
import type { HudPart, HudPartContext, HudPatch } from "./hud-part";

/** The bonus of the running job as the domain has it: a load brings the job without `ContractBonusChanged` (G-1955). */
const savedBonus = ({ contracts: { active, tally } }: DomainState): ContractBonusVm | null =>
  active ? bonusVm({ contractId: active.id, condition: CONTRACT_BONUS[contractKind(active)], kept: tally?.bonusLost !== true }) : null;

/** Contract cards (ADR-0028): the condition bonus while a contract runs, the debrief after it (and after a story job paid with a card). */
export class ContractCards implements HudPart {
  readonly offs: readonly (() => void)[];
  private lastContract: Contract | null = null;

  constructor(private readonly ctx: HudPartContext) {
    const { bus, ui } = ctx;
    this.offs = [
      bus.on("ContractAccepted", () => patchUi(ui, { contractBonus: null })),
      bus.on("ContractCompleted", (e) => {
        this.lastContract = e.contract;
        patchUi(ui, { contractBonus: null });
      }),
      bus.on("ContractFailed", () => patchUi(ui, { contractBonus: null })),
      bus.on("ContractBonusChanged", (e) => patchUi(ui, { contractBonus: bonusVm(e) })),
      bus.on("ContractDebrief", (e) => {
        const contract = this.lastContract?.id === e.contractId ? this.lastContract : null;
        patchUi(ui, { debrief: debriefVm(e, contract, ui.getState().settings.locale) });
      }),
      // A story job paid with its card (the first job, less Kaito's pistol; ADR-0108).
      bus.on("QuestDebrief", (e) => patchUi(ui, { debrief: questDebriefVm(e, ui.getState().settings.locale) })),
    ];
  }

  reset(): HudPatch {
    return { contractBonus: savedBonus(this.ctx.hooks.domain()), debrief: null };
  }
}
