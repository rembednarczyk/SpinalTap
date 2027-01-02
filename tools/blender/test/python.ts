import { spawnSync } from "node:child_process";

/**
 * Whether a test that runs Python scripts with these libraries is to run (G-2397). Where they are missing it is left out, with a sentence in the log; in the
 * CI job "Models in Python" (`SEKI_MODELS_REQUIRED=1`) it runs all the same and is red, so a job without its libraries never passes as one with them.
 */
export const hasPython = (libraries: string): boolean => {
  if (spawnSync("python3", ["-I", "-c", `import ${libraries}`]).status === 0) return true;
  if (process.env.SEKI_MODELS_REQUIRED === "1") return true;
  console.info(`Pominięte: python3 na tej maszynie nie ma wszystkich bibliotek z listy ${libraries} (tools/blender/python-requirements.txt); w CI te testy uruchamia praca „Models in Python”.`);
  return false;
};
