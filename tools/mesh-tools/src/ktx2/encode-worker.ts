/** One thread of the bake: a PNG in, its KTX2 out, one at a time (the encoder has a single thread). */
import { parentPort } from "node:worker_threads";
import { type EncodeJob, encodeTexture } from "./encode.ts";

parentPort!.on("message", (job: EncodeJob) => {
  encodeTexture(job).then(
    (done) => parentPort!.postMessage(done),
    (err: unknown) => parentPort!.postMessage({ error: String(err) }),
  );
});
