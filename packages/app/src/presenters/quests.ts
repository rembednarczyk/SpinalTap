import { CONTRACT_KINDS, type Contract, FACTIONS, type Locale, QUEST_DEFINITIONS, type QuestDefinition, contractClearedNote, contractFailureNote, contractKind } from "@seki/core";
import { type Translate, type TranslateText, money, translate, translateText } from "@seki/ui";
import { returnForPay } from "../journal";
import type { Presenter } from "./context";

/** Body of the "new contract" toast: what is at stake and what it pays. */
const acceptedText = (t: Translate, locale: Locale, c: Contract): string => t(`quest.accepted.${contractKind(c)}`, { targets: c.targets, pay: t("quest.pay", { reward: money(locale, c.reward) }) });

/**
 * The side quest a step reached has just started (ADR-0108, stage 1): its first step, of a quest
 * off the main thread. Its start comes as the first step's `QuestAdvanced`, so the event stays.
 */
const takenSideQuest = (questId: string, stepId: string): QuestDefinition | undefined => {
  const quest = QUEST_DEFINITIONS.find((q) => q.id === questId);
  return quest && !quest.main && quest.steps[0]?.id === stepId ? quest : undefined;
};

/** Quests, contracts and the story: objectives, contract steps, reputation, endings and memories. */
export const presentQuests: Presenter = ({ bus, render, audio, ui, toast }) => {
  // A toast is written in the language of the moment it appears (ADR-0056).
  const locale = () => ui.getState().settings.locale;
  const t: Translate = (key, params) => translate(locale(), key, params);
  // Events from the simulation carry catalog keys (ADR-0056, stage 3).
  const tx: TranslateText = (text) => translateText(locale(), text);
  return [
    bus.on("QuestAdvanced", (e) => {
      const side = takenSideQuest(e.questId, e.stepId);
      if (side) toast("side-quest", t("quest.sideNew", { title: tx(side.title) }), tx(e.objective));
      else toast("quest", t("quest.updated"), tx(e.objective));
      audio.play("quest-update");
    }),
    bus.on("QuestCompleted", (e) => {
      toast("quest", t("quest.completed"), tx(e.title));
      audio.play("quest-update");
    }),
    bus.on("ContractAccepted", (e) => {
      toast("quest", t("quest.contractNew", { kind: t(CONTRACT_KINDS[contractKind(e.contract)].title) }), acceptedText(t, locale(), e.contract));
      audio.play("quest-update");
    }),
    bus.on("ContractCleared", (e) => {
      toast("quest", tx(contractClearedNote(e.contract)), returnForPay(locale(), e.contract));
      audio.play("quest-update");
    }),
    bus.on("ContractAlarm", (e) => {
      const kind = contractKind(e.contract);
      const body = kind === "escort" ? t("quest.coverMika") : kind === "sabotage" ? t("quest.lockdown") : t("quest.holdTerminal");
      toast("quest", kind === "escort" ? t("quest.ambush") : t("quest.alarm"), body);
      audio.play("quest-update");
    }),
    // W-3's way chosen by deeds (ADR-0082 stage 3b): the alarm before the virus leaves the armoury.
    bus.on("SabotageRouteChosen", (e) => {
      if (e.route !== "loud") return;
      toast("quest", t("quest.sabotageLoud"), t("quest.sabotageLoudBody"));
      audio.play("quest-update");
    }),
    bus.on("ContractFailed", (e) => {
      toast("quest", t("quest.failed"), tx(contractFailureNote(e.reason, contractKind(e.contract))));
      audio.play("denied");
    }),
    bus.on("ReputationChanged", (e) => {
      if (e.delta !== 0) toast("reputation", `${t(FACTIONS[e.faction])} ${e.delta > 0 ? "+" : ""}${e.delta}`, t("world.reputation"));
    }),
    bus.on("EndingReached", (e) => {
      toast("quest", t(e.act === 3 ? "quest.endAct3" : e.act === 2 ? "quest.endAct2" : "quest.endAct1"), t("quest.ending", { title: tx(e.title) }));
      audio.play("quest-update");
    }),
    bus.on("MemoryUnlocked", (e) => {
      toast("memory", tx(e.title), tx(e.description));
      render.playEffect({ kind: "memory-glitch" });
      audio.play("memory");
    }),
  ];
};
