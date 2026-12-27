s=open('/tmp/claude-0/s/999399459739/scratchpad/figury/ramy.mjs').read()
s=s.replace('figury/dist-ramy','figury-r2/dist-ramy')
i=s.index("for (const [k, on] of"); j=s.index("const n = await page.evaluate")
s=s[:i]+'''for (const k of ['po', 'przed', 'po2']) {
      await page.evaluate((k) => { const E = { body: [.05, .1, .75], head: [.05, .07, .15], hair: [.25, .2, .35] }, W = { body: [.45, .45, 1.15], head: [.25, .2, .35], hair: [.25, .2, .35] }; for (const x of ['body', 'head', 'hair']) { __zapas(x, 'easy', ...(k === 'przed' ? [0, 0, 0] : E[x])); __zapas(x, 'wide', ...(k === 'przed' ? [0, 0, 0] : W[x])); } }, k); await klatki(4);
      w[k] = await page.evaluate(() => { const p = window.__seki.perf(); return [p.activeMeshes, p.activeTriangles, p.drawCalls]; });
    }
    '''+s[j:].replace('[window.__seki.dressed(), globalThis.__ramy(1)]','[window.__seki.dressed()]')
open('/tmp/claude-0/s/999399459739/scratchpad/figury-r2/tabela.mjs','w').write(s)
