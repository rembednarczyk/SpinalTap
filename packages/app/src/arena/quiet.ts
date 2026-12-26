/** Waiting for the files of the figures just put on the arena (ADR-0144): a garment or a weapon coming in half way through a strip would show in some of its pictures. */

/** Frames in a row with nothing on its way: between a file's bytes and its mesh there is a moment with neither. */
const CALM_FRAMES = 3;

/** Counts the requests of `on.fetch` from now on whose answer has not been read to its end. */
export const countFetches = (on: { fetch: typeof fetch }): (() => number) => {
  let open = 0;
  const ask = on.fetch.bind(on);
  on.fetch = async (...args) => {
    open++;
    try {
      const answer = await ask(...args);
      void answer
        .clone()
        .arrayBuffer()
        .catch(() => undefined)
        .finally(() => open--);
      return answer;
    } catch (e) {
      open--;
      throw e;
    }
  };
  return () => open;
};

/** Draws frames (`frame`) until `busy` has said no `CALM_FRAMES` times in a row. */
export const untilQuiet = async (busy: () => boolean, frame: () => Promise<unknown>): Promise<void> => {
  for (let calm = 0; calm < CALM_FRAMES; ) {
    await frame();
    calm = busy() ? 0 : calm + 1;
  }
};
