/* A probe that throws (tools/sonda/test): `pnpm sonda` exits 1 with its stack. */
const glebiej = (): never => {
  throw new Error("sonda-rzuca: celowy błąd");
};

export const sonda = () => glebiej();
