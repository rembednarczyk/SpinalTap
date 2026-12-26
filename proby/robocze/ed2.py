def sub(p,a,b,n=1):
    s=open(p).read(); assert s.count(a)==n,(p,a,s.count(a)); open(p,'w').write(s.replace(a,b))
f='packages/app/src/city-cost-verdict.ts'
sub(f,'"refused" | "count">','"refused" | "count" | "p95">')
sub(f,'''  readonly lateNoise: number;
''','''  readonly lateNoise: number;
  /** Of all the frames, of the bases and with half of the pixels. */
  readonly p95: number;
  readonly halfP95: number;
''')
sub(f,'''  /** The refreshes the pacer refused, their time a drawn frame: more than that it cannot cost. */
''','''  /** The refreshes the pacer refused, a drawn frame's share of them: it does not hold a frame it let through. */
''')
sub(f,'''  const half''','''  const half''',0) if False else None
sub(f,'''  if (!read || !first || at("resolution") < 0 || at("three") < 0) return null;
''','''  const fewer = windows[at("resolution")];
  if (!read || !first || !fewer || at("three") < 0) return null;
''')
sub(f,'''    card: [wait,''','''    p95: meanOf(bases.map((w) => w.p95)),
    halfP95: fewer.p95,
    card: [wait,''')
a=open(f).read()
i=a.index('/**\n * What holds the frame. Nothing'); j=a.index('/** Whether our pacer blocks')
a=a[:i]+'''/**
 * What holds the frame. Nothing: it is drawn on every refresh. The pacer: it holds frames back, and easing it takes off no
 * less than half of the pixels do, and at least half of what the processor and the screen do not explain. The card: it may
 * take as long as the frame, which lasts longer than explained, and fewer pixels shorten it or the pacer waits for the card.
 * The screen: the processor misses a refresh and the frame waits for the next one. Both: so it does, and fewer pixels
 * shorten it still.
 */
export const holderOf = (e: CardEvidence): Holder => {
  const everyRefresh = (1 + NEAR) * e.period;
  if (e.mean <= everyRefresh) return "nothing";
  const excess = e.mean - e.floor;
  const gain = pacerGain(e);
  if (gain > e.noise && gain >= -e.half && gain >= PACER_SHARE * excess) return "pacer";
  const fits = e.card[1] > e.mean - e.noise;
  const fewer = -e.half > e.noise;
  if (excess > e.noise) return fits && (fewer || e.held > e.noise) ? "card" : "unknown";
  if (e.floor <= everyRefresh) return "unknown";
  return fits && (fewer || e.late > e.lateNoise) ? "both" : "screen";
};

'''+a[j:]
open(f,'w').write(a)
s=open(f).read(); i=s.index('  const gain = pacerGain(e);\n  const values'); 
s=s[:i]+'''  const gain = pacerGain(e);
  const next = nextOf(e);
  const holder = holderOf(e);
  const ms = (value: number) => value.toFixed(1);
  const values = {
    mean: ms(e.mean),
    cpu: ms(e.cpu),
    period: ms(e.period),
    floor: ms(e.floor),
    next: ms(next),
    noise: ms(e.noise),
    half: signed(e.half),
    three: signed(e.three),
    first: signed(e.first),
    gain: ms(gain),
    refused: Math.round((e.held / e.period) * 100),
    name: t(e.three <= e.first ? "cityCost.part.three" : "cityCost.part.first"),
    least: ms(e.card[0]),
    most: ms(e.card[1]),
    p95: ms(e.p95),
    halfP95: ms(e.halfP95),
    idle: ms(e.idle),
    idleFirst: ms(e.idleFirst),
  };
  // A card that may miss that refresh too: a faster processor would only wait for it instead.
  const held = holder === "screen" && e.card[1] > next ? "screenThenCard" : holder;
  return [`${t(gain > e.noise ? "cityCost.pacer.blocks" : "cityCost.pacer.free", values)}; ${t("cityCost.pacer.idle", values)}`, t(`cityCost.holds.${held}`, values)];
};
'''
open(f,'w').write(s)
import re
P={'pl':{
 'pacer.blocks':"Ogranicznik blokuje klatkę o {gain} ms: wstrzymał rysunek {refused} razy na 100 klatek (3 klatki w locie {three}, pytanie na początku {first}, szum {noise})",
 'pacer.free':"Ogranicznik nie blokuje klatki: wstrzymał rysunek {refused} razy na 100 klatek (3 klatki w locie {three} ms, pytanie na początku {first} ms, szum {noise})",
 'holds.screen':"Klatkę trzyma ekran: procesor zajmuje średnio {cpu} ms, klatka czeka na pełne odświeżenie (co {period} ms) i trwa {mean} ms; skrócą się tylko te klatki, w których procesor zmieści się w {next} ms.",
 'holds.screenThenCard':"Klatkę trzyma ekran: procesor zajmuje średnio {cpu} ms, klatka czeka na pełne odświeżenie (co {period} ms) i trwa {mean} ms; skrócą się tylko te klatki, w których procesor zmieści się w {next} ms, i najwyżej do czasu karty, a ta zajmuje od {least} do {most} ms.",
 'holds.both':"Klatkę trzymają razem ekran i karta: trwa {mean} ms, procesorowi i ekranowi wystarczy {floor}, a karta zajmuje od {least} do {most} ms; połowa pikseli zmienia średnią o {half} ms, a co dwudziestą klatkę z {p95} na {halfP95} ms. Sam szybszy procesor nie zejdzie poniżej czasu karty.",
 'holds.card':"Klatkę trzyma karta: trwa {mean} ms, procesorowi i ekranowi wystarczy {floor}, połowa pikseli zmienia ją o {half} ms, a karta zajmuje od {least} do {most} ms.",
 'holds.unknown':"Pomiar nie rozstrzyga, co trzyma klatkę: trwa {mean} ms, procesorowi i ekranowi wystarczy {floor}, karta zajmuje od {least} do {most} ms, a różnice poniżej {noise} ms to szum.",
},'en':{
 'pacer.blocks':"The pacer blocks the frame by {gain} ms: it held the picture back {refused} times in 100 frames (3 frames in flight {three}, asked first {first}, noise {noise})",
 'pacer.free':"The pacer does not block the frame: it held the picture back {refused} times in 100 frames (3 frames in flight {three} ms, asked first {first} ms, noise {noise})",
 'holds.screen':"The screen holds the frame: the CPU takes {cpu} ms on average, the frame waits for a whole refresh (every {period} ms) and lasts {mean} ms; only the frames whose CPU work fits in {next} ms will get shorter.",
 'holds.screenThenCard':"The screen holds the frame: the CPU takes {cpu} ms on average, the frame waits for a whole refresh (every {period} ms) and lasts {mean} ms; only the frames whose CPU work fits in {next} ms will get shorter, and no shorter than the graphics card's {least} to {most} ms.",
 'holds.both':"The screen and the graphics card hold the frame together: it lasts {mean} ms, {floor} would do for the CPU and the screen, and the card takes {least} to {most} ms; half of the pixels change the mean by {half} ms, and one frame in twenty from {p95} to {halfP95} ms. A faster CPU alone will not get below the card's time.",
 'holds.card':"The graphics card holds the frame: it lasts {mean} ms, {floor} would do for the CPU and the screen, half of the pixels change it by {half} ms, and the card takes {least} to {most} ms.",
 'holds.unknown':"The measurement does not tell what holds the frame: it lasts {mean} ms, {floor} would do for the CPU and the screen, the card takes {least} to {most} ms, and differences under {noise} ms are noise.",
}}
for l,m in P.items():
    f=f'packages/ui/src/i18n/{l}/city-cost.ts'; s=open(f).read()
    for k,v in m.items():
        line=f'  "cityCost.{k}": "{v}",'
        if k in('holds.screenThenCard','holds.both'):
            s=s.replace('  "cityCost.holds.card":',line+'\n  "cityCost.holds.card":')
        else:
            s,n=re.subn(r'  "cityCost\.'+re.escape(k)+r'": ".*",',lambda _:line,s); assert n==1,k
    open(f,'w').write(s)
