import { Simulation } from "../../src";

/**
 * Turns the escape down the safety map (ADR-0113 stage 1, `SimContext.fleeDescent`) on in every
 * simulation a test file makes, a Vitest setup file of `flee-descent-on.config.ts`: the tests of
 * the escapes run as they are, thresholds and all, with the new way chosen. Patched once a worker.
 */
const patched = Simulation as unknown as { fleeDescentOn?: true };
if (!patched.fleeDescentOn) {
  patched.fleeDescentOn = true;
  const create = Simulation.create.bind(Simulation);
  const fromSnapshot = Simulation.fromSnapshot.bind(Simulation);
  Simulation.create = (options) => create({ ...options, fleeDescent: true });
  Simulation.fromSnapshot = (...args) => {
    const sim = fromSnapshot(...args);
    sim.fleeDescent = true;
    return sim;
  };
}
