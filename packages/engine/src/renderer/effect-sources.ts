import { Effect } from "../babylon";

let guarded = false;

/**
 * An effect given up while its shader's file is still on its way is not compiled when the file comes (G-2126).
 * Babylon 9 compiles it all the same and keeps the program under the effect's name. The next effect of that name
 * takes the program over without ever reading the shader's source, so it draws until the WebGL context is lost
 * and has nothing to compile again from after: the figures' outline and the lights' glow were gone for good.
 */
export const dropLateCompiles = (): void => {
  if (guarded) return;
  guarded = true;
  const prepare = Effect.prototype._prepareEffect;
  Effect.prototype._prepareEffect = function (this: Effect, ...of) {
    if (!this.isDisposed) prepare.apply(this, of);
  };
};
