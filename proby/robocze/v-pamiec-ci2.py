import re,glob
S='/tmp/claude-0/s/999399459739/scratchpad/v-pamiec-cilog/'
def f(r):
    d={};fail=[]
    for p in glob.glob(S+r+'-*.log'):
        for l in open(p):
            m=re.search(r'^(\S+)\s+([✓❯↓×])\s+(?:\S+\s+)?((?:packages|tools|e2e)\S+\.test\.ts) \((\d+) test.*?\)\s*(\d+)?',l)
            if m:
                d[m[3]]=int(m[5] or 0)
                if m[2] in '❯×': fail.append(m[3])
    return d,fail
(a,fa),(b,fb)=f('52516620236'),f('52514626713')
print(len(a),len(b),'padły',fa,fb)
miss=[k for k in b if k not in a]; print('na main, a nie tu',len(miss),sorted([(b[k],k) for k in miss],reverse=True)[:25])
c=[k for k in a if k in b]; print('suma wspólnych',sum(a[k] for k in c)/1e3,sum(b[k] for k in c)/1e3)
print('arm-clip',a.get('packages/engine/test/arm-clip.test.ts'),b.get('packages/engine/test/arm-clip.test.ts'))
