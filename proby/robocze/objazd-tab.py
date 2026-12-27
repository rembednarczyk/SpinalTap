import json,sys,collections
for f in sys.argv[1:]:
    g=collections.OrderedDict()
    for l in open(f):
        d=json.loads(l)
        if d.get('none'): continue
        g.setdefault((d['kind'],d['at']),[]).append(d)
    for k,v in g.items():
        a=[d['t'] for d in v if d['arrived']]
        print(f.split('/')[-1],k,'n',len(v),'dojechalo',len(a),'sr',round(sum(a)/len(a),1) if a else '-','postoj',max(d['stood'] for d in v),'J',sum(d['J'] for d in v),'zderz_w_objezdzie',sum(1 for d in v for h in d['list'] if abs(h[3])>0.05),'left',max(d['left'] for d in v),'mid_aside',sum(1 for d in v for m in d['midAt'] if m[2]!=0),'aside',min(d['aside'] for d in v), 'through',sum(d['through'] for d in v),'bodyless',[d['bodyless'] for d in v if d['bodyless']])
