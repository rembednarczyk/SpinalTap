import sys
for w in ('main-wt','po-wt'):
    p=f'/tmp/claude-0/s/999399459739/scratchpad/reka2/{w}/tools/character-preview/src/page/main.ts'
    t=open(p).read()
    if 'stance as any' in t: continue
    a='    ...(stance.hurt ? { hurt: stance.hurt } : {}),\n'
    assert t.count(a)==1
    t=t.replace(a,a+'    ...((stance as any).more ?? {}),\n')
    a='    const { seki, ...cast } = files;\n'
    assert t.count(a)==1
    t=t.replace(a,a+'    if ((files as any).badany?.jako) (KEYS as any).badany = (files as any).badany.jako;\n')
    open(p,'w').write(t)
