import { readSeconds } from "@seki/core";
import type { PhoneLineVm } from "@seki/ui";

/** A subtitle of the ride from `at` seconds after the departure until the next one (ADR-0117 §4). */
export interface TimedLine extends PhoneLineVm {
  readonly at: number;
}

const need = (lines: readonly PhoneLineVm[]): number => lines.reduce((s, l) => s + readSeconds(l.text), 0);

/**
 * The ride's lines in time: the call of the first stop, the scene, the calls of the rest, the
 * destination's last. The destination's call always plays; a call of a stop on the way drops out,
 * the last first, when there is no time to read it, and so do the scene's last lines (the rules
 * give a scene only a ride it fits, so this is a guard). The spare time goes to every line by its
 * share, so the last ends with the arrival.
 */
export const planRideLines = (calls: readonly (readonly PhoneLineVm[])[], scene: readonly PhoneLineVm[], seconds: number): TimedLine[] => {
  const dest = calls[calls.length - 1] ?? [];
  const way = calls.slice(0, -1).map((c) => [...c]);
  let body = [...scene];
  const total = () => need(dest) + need(body) + way.reduce((s, c) => s + need(c), 0);
  while (way.length > 0 && total() > seconds) way.pop();
  while (body.length > 0 && total() > seconds) body = body.slice(0, -1);
  const [first, ...rest] = way;
  const lines = calls.length === 1 ? [...dest, ...body] : [...(first ?? []), ...body, ...rest.flat(), ...dest];
  const sum = need(lines);
  const scale = sum > 0 ? Math.max(1, seconds / sum) : 1;
  let at = 0;
  return lines.map((l) => {
    const line = { speaker: l.speaker, text: l.text, at };
    at += readSeconds(l.text) * scale;
    return line;
  });
};

/** The line on screen `elapsed` seconds into the ride, or null before the first. */
export const lineAt = (lines: readonly TimedLine[], elapsed: number): TimedLine | null => {
  let on: TimedLine | null = null;
  for (const l of lines) if (l.at <= elapsed + 1e-9) on = l;
  return on;
};
