import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/radiowoz/'
for f in sys.argv[1:]:
    L=[json.loads(l) for l in open(S+f+'.jsonl')]
    for k in ('free','sedan','wreck'):
        R=[r for r in L if r['kind']==k and not r.get('none')]
        if not R: continue
        a=[r for r in R if r['arrived']]
        print(f,k,'n',len(R),'dojazd',len(a),'sr',round(sum(r['t'] for r in a)/max(1,len(a)),1),'postoj',max(r['stood'] for r in R),'zd',sum(r['hits'] for r in R),'J',sum(r['sumJ'] for r in R),'max',max(r['maxJ'] for r in R),'duch',sum(r['ghosts'] for r in R),[r['t'] for r in R])
