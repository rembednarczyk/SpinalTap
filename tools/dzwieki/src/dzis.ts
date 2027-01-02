/** The engine much as the game plays it today (`engine-loop.ts`): one recorded loop pitched with the revs, and the same over the whole range of them. Unlike the game, the throttle it gets is shut during a change of gear (`jazda.ts`). */
import { KOZIOL_SPEC } from "../../../packages/core/src/world/vehicle-spec";
import { engineVoice } from "../../../packages/engine/src/audio/engine-loop";
import type { Drive } from "./jazda";

/** Time constant of the loop's `setTargetAtTime` (`FOLLOW`), and how often the game sets it. */
const FOLLOW = 0.05;
const FRAMES = 60;
/** WebAudio's low-pass has its Q in dB, 1 by default. */
const Q = 10 ** (1 / 20);
/** The loop's rate at idle in the version over the whole range: today's, so that only the climb differs. */
const IDLE_RATE = 0.7;

export type LoopKind = "dzis" | "pelny-zakres";

/** Rate of the loop at revs: today's line 0.7..2.2, or as many times faster as the engine turns. */
export const loopRate = (kind: LoopKind, rpm: number): number => {
  const { idle, limiter } = KOZIOL_SPEC.engine;
  return kind === "dzis" ? engineVoice({ rpm: (rpm - idle) / (limiter - idle), throttle: 0, skid: 0, speed: 0, scrape: 0 }).rate : (IDLE_RATE * rpm) / idle;
};

export const engineToday = (loop: Float32Array, d: Drive, kind: LoopKind, sampleRate: number): Float32Array => {
  const { idle, limiter } = KOZIOL_SPEC.engine;
  const out = new Float32Array(Math.floor((d.rpm.length / d.rate) * sampleRate));
  const keep = Math.exp(-1 / (FOLLOW * sampleRate));
  let [rate, level, tone] = [IDLE_RATE, 0, 700];
  let want = { rate, level, tone };
  let at = 0;
  const z = [0, 0, 0, 0];
  for (let i = 0; i < out.length; i++) {
    if (i % Math.floor(sampleRate / FRAMES) === 0) {
      const k = Math.min(d.rpm.length - 1, Math.floor((i / sampleRate) * d.rate));
      want = { ...engineVoice({ rpm: (d.rpm[k]! - idle) / (limiter - idle), throttle: d.throttle[k]!, skid: 0, speed: d.speed[k]!, scrape: 0 }), rate: loopRate(kind, d.rpm[k]!) };
    }
    rate = want.rate + (rate - want.rate) * keep;
    level = want.level + (level - want.level) * keep;
    tone = want.tone + (tone - want.tone) * keep;
    const j = Math.floor(at);
    const a = loop[j]!;
    const x = a + (loop[(j + 1) % loop.length]! - a) * (at - j);
    at = (at + rate) % loop.length;
    const w = (2 * Math.PI * tone) / sampleRate;
    const alpha = Math.sin(w) / (2 * Q);
    const c = Math.cos(w);
    const y = (((1 - c) / 2) * (x + 2 * z[0]! + z[1]!) + 2 * c * z[2]! - (1 - alpha) * z[3]!) / (1 + alpha);
    [z[1], z[0], z[3], z[2]] = [z[0]!, x, z[2]!, y];
    out[i] = y * level;
  }
  return out;
};
