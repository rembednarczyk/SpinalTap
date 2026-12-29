import { useEffect, useRef } from "react";
import { toNotice } from "../menus/use-screen-nav";
import type { DialogueVm } from "../store/ui-vm";
import { useDialogueIntents, useUi } from "../use-ui";
import { DialogueLog } from "./dialogue-log";
import { DialogueWheel } from "./dialogue-wheel";
import { useDialogueWheel } from "./use-dialogue-wheel";
import { useLineSkip } from "./use-line-skip";
import "./dialogue.css";

const NO_LINES: readonly never[] = [];

/** Up and down go round the answers, so left and right are the way to a notice over the talk (G-2191). */
const useSideArrows = (held: boolean) => {
  useEffect(() => {
    if (held) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === "ArrowLeft" || e.code === "ArrowRight") && toNotice()) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [held]);
};

const Conversation = ({ dialogue }: { dialogue: DialogueVm }) => {
  // The job's card paid in this talk lies over it and has the input till it is closed (G-1116).
  const held = useUi((s) => s.debrief !== null);
  const intents = useDialogueIntents();
  const layer = useRef<HTMLDivElement>(null);
  // The options wait till the step's lines are said or skipped (ADR-0124).
  const speaking = dialogue.speaking === true;
  const skip = useLineSkip(speaking, intents, held, layer);
  useSideArrows(held);
  const wheel = useDialogueWheel(dialogue, intents, held || speaking);
  return (
    <div ref={layer} className="dialogue ui-layer" data-testid="dialogue" inert={held}>
      {!speaking && <DialogueWheel slots={wheel.slots} hot={wheel.hot} onPoint={wheel.point} onPick={wheel.pick} />}
      <DialogueLog history={dialogue.history ?? NO_LINES} lines={dialogue.lines} spoken={dialogue.spoken} speaking={speaking} skip={skip} />
    </div>
  );
};

/** The conversation on screen: the choice wheel by the speaker, subtitles at the bottom (ADR-0039). */
export const DialoguePanel = () => {
  const dialogue = useUi((s) => s.dialogue);
  return dialogue ? <Conversation dialogue={dialogue} /> : null;
};
