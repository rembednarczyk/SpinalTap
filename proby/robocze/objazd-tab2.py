import json,sys
for f in sys.argv[1:]:
    v=[json.loads(l) for l in open(f)]
    v=[d for d in v if not d.get('none')]
    t=[d['t'] for d in v]; a=[d['t'] for d in v if d['arrived']]
    print(f.split('/')[-1],'n',len(v),'dojechalo',len(a),'sr czas (150 = nie)',round(sum(t)/len(t),1),'postoj >60 s:',sum(1 for d in v if d['stood']>60),'postoje',[round(d['stood']) for d in v],'aside',[d['aside'] for d in v],'hits',[d['hits'] for d in v],'J',sum(d['J'] for d in v),'bodyless',[d['bodyless'] for d in v])
