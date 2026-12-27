import re
def sub(p,a,b,n=1):
  s=open(p).read(); assert s.count(a)==n,(p,s.count(a),a[:60]); open(p,'w').write(s.replace(a,b))
T='packages/sim/test/'
# one minute in two tests, shared by the three files of bodies
sub(T+'traffic-drive.ts','''/**
 * One minute of the morning rush with the player 25 m south''','''/**
 * A seed's minute of the morning rush at (x, z), in two tests of 30 s (G-1816: the minute went past 75% of the 20 s limit
 * on slow CI runners): the second goes on with the first's run, kept in memory, or plays the first 30 s itself when it runs
 * alone. Its steps and its count of the vehicles meeting are the minute's as one test. `halvesOf` gives the tests' cases.
 */
export const minutes = (x: number, z: number) => {
  const runs = new Map<number, ReturnType<typeof driving>>();
  return (seed: number, seconds: number) => {
    const run = runs.get(seed) ?? runs.set(seed, driving(seed, x, z)).get(seed)!;
    if (seconds >= 60) runs.delete(seed);
    return run.to(seconds);
  };
};

export const halvesOf = (seeds: readonly number[]) =>
  seeds.flatMap((seed) => [[seed, "its first 30 s", 30] as const, [seed, "the whole minute", 60] as const]);

/**
 * One minute of the morning rush with the player 25 m south''')
f=T+'traffic-bodies-shifted.test.ts'
s=open(f).read()
i=s.index("  /**\n   * A seed's minute of the morning rush by the bend, in two tests"); j=s.index("  // The seeds that met there, and a few")
s=s[:i]+"  // Each seed's minute in two tests (`minutes`).\n  const minute = minutes(-108, -150);\n\n"+s[j:]
s=s.replace('''[10, 13, 20, 28, 1, 7, 26].flatMap((seed) => [[seed, "its first 30 s", 30] as const, [seed, "the whole minute", 60] as const])''','halvesOf([10, 13, 20, 28, 1, 7, 26])')
open(f,'w').write(s)
f=T+'traffic-bodies-bend.test.ts'
sub(f,'''  it.each([12, 1, 3])("by Karłowicza's bend, seed %i: no two vehicles meet", (seed) => {
    expect(drive(seed, -298, -195).collisions).toBe(0);
  });''','''  // Each seed's minute in two tests (`minutes`, G-2053).
  const minute = minutes(-298, -195);
  it.each(halvesOf([12, 1, 3]))("by Karłowicza's bend, seed %i, %s: no two vehicles meet", (seed, _, seconds) => {
    expect(minute(seed, seconds).collisions).toBe(0);
  });''')
f=T+'traffic-bodies-beside.test.ts'
sub(f,'const { drive } = await','const { drive, halvesOf, minutes } = await')
sub(f,'''  it.each([2, 3, 6, 1, 4, 5, 7, 8, 9, 10, 11, 12])("by 3 Maja at Żołnierzy Niepodległej, seed %i: no two vehicles meet", (seed) => {
    expect(drive(seed, -105, 90).collisions).toBe(0);
  });''','''  // Each seed's minute in two tests (`minutes`, G-2053: the first seeds took up to 84% of the limit on slow CI runners).
  const minute = minutes(-105, 90);
  it.each(halvesOf([2, 3, 6, 1, 4, 5, 7, 8, 9, 10, 11, 12]))("by 3 Maja at Żołnierzy Niepodległej, seed %i, %s: no two vehicles meet", (seed, _, seconds) => {
    expect(minute(seed, seconds).collisions).toBe(0);
  });''')
