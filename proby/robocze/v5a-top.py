import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
who,key,fl,n=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4])
a=[q for q in json.load(open(S+f'v5a-wt-{who}.json')) if q['name'].startswith(fl)]
try: b={(q['name'],q['fps']):q for q in json.load(open(S+f'v5a-base-{who}.json'))}
except: b={}
fpss=[int(x) for x in sys.argv[5].split(',')] if len(sys.argv)>5 else [60,30]
for q in sorted([q for q in a if q['fps'] in fpss],key=lambda q:-q.get(key,-9))[:n]:
    m=b.get((q['name'],q['fps']),{})
    print(q['name'],q['fps'],key,round(q[key],1),'t',round(q[key+'_t'],3),'| main',round(m.get(key,-9),1))
