import type { Graph } from "./audio-graph";

/**
 * Thunder after a strike of lightning (ADR-0112 §4), synthesized like the rain: low-passed noise that
 * swells and rolls off, longer and duller the farther the strike, with a crack of band-passed noise on
 * top only when it struck near (under 2.5 km). Pattern: the classic procedural thunder of game audio
 * (filtered noise with an amplitude envelope; Farnell, "Designing Sound", ch. 40). Played into `out`
 * (the street's bus), so a roof lowers it with the rain.
 */
export const playThunder = (g: Graph, out: AudioNode, at: number, strength: number, distance: number): void => {
  const { ctx } = g;
  const near = Math.max(0, 1 - distance / 2.5);
  const length = 2.5 + distance * 0.8;
  const peak = 0.9 * Math.max(0, Math.min(1, strength));
  const rumble = ctx.createBufferSource();
  rumble.buffer = g.noise;
  rumble.loop = true;
  rumble.playbackRate.value = 0.5;
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 140 + 260 * near;
  low.Q.value = 0.9;
  const env = ctx.createGain();
  env.gain.value = 0;
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + 0.08 + distance * 0.05);
  // The roll: a fall, a second swell, the long tail.
  env.gain.setTargetAtTime(peak * 0.35, at + 0.4, 0.4);
  env.gain.setTargetAtTime(peak * 0.6, at + length * 0.35, 0.3);
  env.gain.setTargetAtTime(0, at + length * 0.5, length * 0.2);
  rumble.connect(low).connect(env).connect(out);
  rumble.start(at);
  rumble.stop(at + length + 1);
  if (near <= 0) return;
  const crack = ctx.createBufferSource();
  crack.buffer = g.noise;
  crack.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 600;
  band.Q.value = 0.6;
  const hit = ctx.createGain();
  hit.gain.value = 0;
  hit.gain.setValueAtTime(0, at);
  hit.gain.linearRampToValueAtTime(0.7 * near * peak, at + 0.01);
  hit.gain.setTargetAtTime(0, at + 0.02, 0.12);
  crack.connect(band).connect(hit).connect(out);
  crack.start(at);
  crack.stop(at + 1);
};
