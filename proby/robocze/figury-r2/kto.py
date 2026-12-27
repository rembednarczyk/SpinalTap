s=open('/tmp/claude-0/s/999399459739/scratchpad/figury-r2/tabela.mjs').read()
s=s.replace(", ['Krakowskie, ulica', 17, 330, -81]]","]")
i=s.index("for (const k of ['po', 'przed', 'po2'])"); j=s.index("for (const k of ['przed', 'po']) w[k].forEach")
s=s[:i]+'''const E = { body: [.05, .1, .75], head: [.05, .07, .15], hair: [.25, .2, .35] }, W = { body: [.45, .45, 1.15], head: [.25, .2, .35], hair: [.25, .2, .35] };
    if (i === 0) for (const [n, f] of await page.evaluate(() => __figury())) console.log(n, JSON.stringify(f));
    const ust = async (e, w) => { await page.evaluate(([e, w]) => { for (const x of ['body', 'head', 'hair']) { __zapas(x, 'easy', ...(e[x] ?? [0, 0, 0])); __zapas(x, 'wide', ...(w[x] ?? [0, 0, 0])); } }, [e, w]); await klatki(3); return page.evaluate(() => [__czynne().filter((x) => /^e\\d+-/.test(x)), __seki.perf().activeMeshes]); };
    const [bez, n0] = await ust({}, {});
    for (const [n, e, w2] of [['całość', E, W], ['łatwe', E, {}], ['duże', {}, W], ['ł ciało', { body: E.body }, {}], ['ł głowa', { head: E.head }, {}], ['ł włosy', { hair: E.hair }, {}], ['ł włosy małe', { hair: [.2, .1, .25] }, {}], ['ł ciało wąskie', { body: [-.1, .1, .75] }, {}], ['ł ciało .6', { body: [0, .1, .6] }, {}]]) {
      const [a, m] = await ust(e, w2); const g = {}; for (const x of a.filter((x) => !bez.includes(x))) { const k = x.match(/^e\\d+/)[0] + ' ' + x.replace(/^e\\d+-(m-|v-)?/, '').replace(/_primitive\\d+/, ''); g[k] = (g[k] ?? 0) + 1; }
      if (m !== n0) console.log(i, n0, '->', m, n, JSON.stringify(g));
    }
  }
}
await b.close(); s.stop();
'''
open('/tmp/claude-0/s/999399459739/scratchpad/figury-r2/kto.mjs','w').write(s)
