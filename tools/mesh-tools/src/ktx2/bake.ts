/** `pnpm wypiek:ktx2`: the character files with their textures compressed for the graphics card (ADR-0076, before 5b). */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { Worker } from "node:worker_threads";
import { DECODER_DIR, buildDecoder } from "./decoder.ts";
import type { EncodeJob, Encoded } from "./encode.ts";
import { type Glb, imageOf, keptImages, mipmapped, readGlb, viewOf, withKtx2, writeGlb } from "./glb.ts";
import { type Format, encodingSha } from "./options.ts";

const HELP = `Wypiek tekstur postaci do KTX2 (UASTC) obok plików gry: siatki, morphy, materiały i rozszerzenia VRM bez zmian (ADR-0076).
Użycie: pnpm wypiek:ktx2 [plik.vrm…] [--out <katalog>] [--etc1s-ubrania] [--watki N]
        pnpm wypiek:ktx2 --dekoder
Wejście: bez plików wszystkie packages/app/public/models/*.vrm; plecak osobno: packages/app/public/garments/backpack.glb
  --out packages/app/public/garments/ktx2; --etc1s-ubrania koduje ubrania w ETC1S (tylko do porównania:
  gra nie ma jego transkodera).
Wyjście: <katalog>/<plik>.vrm (domyślnie packages/app/public/models/ktx2, w repozytorium) i raport.json: skrót pliku źródłowego
  oraz opcji i wersji kodera (test w CI pada, gdy plik albo kodowanie zmieni się bez wypieku), bajty, MiB w karcie, PSNR;
  --dekoder odtwarza dekoder gry w packages/app/public/ktx2 z przypiętego @babylonjs/ktx2decoder.
Kody: 0 w porządku, 2 zły argument albo plik.`;

const MODELS = resolve(import.meta.dirname, "../../../../packages/app/public/models");
const CLOTH = /_CLOTH\b/;
/** A block of 4 × 4 texels is 16 bytes in ASTC 4 × 4 and in BC7 alike. */
export const blockBytes = (width: number, height: number): number => Math.ceil(width / 4) * Math.ceil(height / 4) * 16;

/** The fingerprint of a source file in the report: a test compares it with the file, so none changes without a new bake. */
export const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

interface Task {
  readonly file: string;
  readonly image: number;
  readonly job: EncodeJob;
}

const clothImages = ({ gltf }: Glb): Set<number> =>
  new Set((gltf.materials ?? []).filter((m) => CLOTH.test(m.name ?? "")).map((m) => imageOf(gltf.textures![m.pbrMetallicRoughness!.baseColorTexture!.index])!));

/** The generator's pictures are WebP, which nothing here reads but the Pillow it wrote them with (`tools/blender/garments/atlas.py`). */
const TO_PNG = "import io,sys;from PIL import Image;o=io.BytesIO();Image.open(sys.stdin.buffer).convert('RGBA').save(o,'PNG');sys.stdout.buffer.write(o.getvalue())";
export const pngOf = (bytes: Uint8Array, mimeType: string | undefined): Uint8Array =>
  mimeType === "image/webp" ? new Uint8Array(execFileSync(process.env.SEKI_PYTHON ?? "python3", ["-I", "-c", TO_PNG], { input: bytes, maxBuffer: 2 ** 28 })) : new Uint8Array(bytes);

const encodeAll = async (tasks: readonly Task[], threads: number): Promise<Map<Task, Encoded>> => {
  const queue = [...tasks];
  const out = new Map<Task, Encoded>();
  const thread = async (): Promise<void> => {
    // The encoder prints its progress; the report says what matters.
    const worker = new Worker(new URL("./encode-worker.ts", import.meta.url), { stdout: true });
    worker.stdout.resume();
    try {
      for (let task = queue.shift(); task; task = queue.shift()) {
        const done = await new Promise<Encoded | { error: string }>((answer, fail) => {
          worker.once("message", answer).once("error", fail);
          worker.postMessage(task.job);
        });
        worker.removeAllListeners("error");
        if ("error" in done) throw new Error(`${task.file}, obraz ${task.image}: ${done.error}`);
        out.set(task, done);
      }
    } finally {
      await worker.terminate();
    }
  };
  await Promise.all(Array.from({ length: Math.min(threads, tasks.length) }, thread));
  return out;
};

export const bakeModels = async (files: readonly string[], out: string, clothFormat: Format, threads: number): Promise<void> => {
  const glbs = new Map(files.map((f) => [f, readGlb(readFileSync(f))]));
  const tasks = [...glbs].flatMap(([file, glb]) => {
    const cloth = clothImages(glb);
    return keptImages(glb.gltf).map((image): Task => ({ file, image, job: { png: pngOf(viewOf(glb, glb.gltf.images![image]!.bufferView!), glb.gltf.images![image]!.mimeType), format: cloth.has(image) ? clothFormat : "uastc", mipmaps: mipmapped(glb.gltf, image) } }));
  });
  const encoded = await encodeAll(tasks, threads);
  mkdirSync(out, { recursive: true });
  const report = [];
  for (const [file, glb] of glbs) {
    const mine = tasks.filter((t) => t.file === file);
    const baked = writeGlb(withKtx2(glb, new Map(mine.map((t) => [t.image, encoded.get(t)!.ktx2]))));
    writeFileSync(join(out, basename(file)), baked);
    const textures = mine.map((t) => {
      const { ktx2, width, height, psnr } = encoded.get(t)!;
      return { name: glb.gltf.images![t.image]!.name, format: t.job.format, width, height, png: t.job.png.length, ktx2: ktx2.length, psnr: psnr === null ? null : Number(psnr.toFixed(1)) };
    });
    const mib = (bytes: (t: (typeof textures)[number]) => number): number => Number((textures.reduce((s, t) => s + bytes(t), 0) / 2 ** 20).toFixed(2));
    const source = readFileSync(file);
    const row = { file: basename(file), sha256: sha256(source), encoding: encodingSha(textures.map((t) => t.format)), before: source.length, after: baked.length, rgbaMiB: mib((t) => t.width * t.height * 4), blockMiB: mib((t) => blockBytes(t.width, t.height)), textures };
    report.push(row);
    const worst = textures.filter((t) => t.psnr !== null).sort((a, b) => a.psnr! - b.psnr!)[0];
    console.log(`${row.file}: ${(row.before / 1e6).toFixed(2)} -> ${(row.after / 1e6).toFixed(2)} MB, w karcie ${row.rgbaMiB} -> ${row.blockMiB} MiB, najniższy PSNR ${worst?.psnr ?? "-"} dB (${worst?.name ?? "-"})`);
  }
  writeFileSync(join(out, "raport.json"), `${JSON.stringify(report, null, 1)}\n`);
};

const main = async (argv: string[]): Promise<number> => {
  if (argv.includes("--help")) return console.log(HELP), 0;
  if (argv.includes("--dekoder")) return await buildDecoder(DECODER_DIR), 0;
  const take = (name: string): string | undefined => {
    const at = argv.indexOf(name);
    return at < 0 ? undefined : argv.splice(at, 2)[1];
  };
  const [out, threads] = [take("--out") ?? join(MODELS, "ktx2"), Number(take("--watki") ?? 3)];
  const etc1s = argv.includes("--etc1s-ubrania");
  const files = argv.filter((a) => a !== "--etc1s-ubrania");
  const unknown = files.find((f) => f.startsWith("--"));
  if (unknown || !(threads >= 1)) return console.error(`${unknown ? `nieznana opcja ${unknown}` : "zła liczba wątków"}\n${HELP}`), 2;
  const given = files.length > 0 ? files.map((f) => resolve(f)) : readdirSync(MODELS).filter((f) => f.endsWith(".vrm")).map((f) => join(MODELS, f));
  await bakeModels(given, out, etc1s ? "etc1s" : "uastc", threads);
  return 0;
};

if (process.argv[1] === import.meta.filename) {
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (err: unknown) => {
      console.error(err instanceof Error ? err.message : err);
      process.exitCode = 2;
    },
  );
}
