/* A probe that never ends (tools/sonda/test): `pnpm sonda --timeout` exits 4. */
export default () => new Promise<never>(() => setInterval(() => {}, 1000));
