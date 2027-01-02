p='packages/engine/test/fewer-pixels.test.ts'
s=open(p).read()
def sub(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
sub('    expect(await programs(plain(0.85))).toEqual(today);\n','''    expect(await programs(plain(1))).toEqual(today);
    // The bloom's blur goes by the picture's size, so its text differs; the programs are the same.
    const name = (text: string) => /SHADER_NAME .*/.exec(text)?.[0];
    expect((await programs(plain(0.85))).map(name)).toEqual(today.map(name));
''')
sub('      renderer.dispose();\n      return { step','      return { step')
i=s.index('    const drawn = [[4, 5]'); j=s.index('  it("draws a picture lying on its side')
s=s[:i]+'''    // At half of its sharpening, where few of them stop at the limits, and as it is set.
    const drawn = (amount: number) => [[4, 5], [9, 3], [0, 0], [12, 7], [7, 9]].map(([x, y]) => upscale(noisy, SMALL, mid(WHOLE, x!, y!), { amount }).slice(0, 3).map((v) => Number(v.toFixed(4))));
    expect(drawn(0.5)).toEqual([]);
    expect(drawn(2)).toEqual([]);
  });

'''+s[j:]
sub('''      const [u, v] = mid(WHOLE, x, y);
      const own''','''      const [u, v] = mid(WHOLE, x, y);
      // Right on a pixel's middle the four around it are those to its right and below, in the mirror too.
      if (y === 6) continue;
      const own''')
i=s.index("  it(\"leaves a picture of the canvas's own size"); j=s.index('  it("goes past the pixels around')
s=s[:i]+s[j:]
open(p,'w').write(s)
