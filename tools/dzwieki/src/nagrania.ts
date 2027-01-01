/** Recordings in and listening files out, through ffmpeg on this machine. */
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

export const ROOT = resolve(import.meta.dirname, "../../..");
export const AUDIO = join(ROOT, "packages/app/public/audio");

const ffmpeg = (args: readonly string[], input?: Uint8Array): Buffer => {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { input, maxBuffer: 1 << 30 });
  if (r.error) throw new Error(`ffmpeg: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr.toString().slice(0, 400)}`);
  return r.stdout;
};

const floats = (b: Buffer): Float32Array => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + Math.floor(b.length / 4) * 4));

/** A file's samples, mono. */
export const read = (path: string, sampleRate: number): Float32Array => floats(ffmpeg(["-i", path, "-ac", "1", "-ar", String(sampleRate), "-f", "f32le", "-"]));

/** A recording of the game. */
export const recording = (name: string, sampleRate: number): Float32Array => read(join(AUDIO, `${name}.ogg`), sampleRate);

export const writeMp3 = (path: string, x: Float32Array, sampleRate: number): void => {
  ffmpeg(["-f", "f32le", "-ar", String(sampleRate), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "2", path], new Uint8Array(x.buffer, x.byteOffset, x.byteLength));
};
