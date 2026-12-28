import json,math
V='/tmp/claude-0/s/999399459739/scratchpad/v-tulow3/'
h=json.load(open(V+'stany-v-tulow-wt.json')); b=json.load(open(V+'stany-v-tulow-main.json'))
rows={}
for k,a in h['out'].items():
    c=b['out'][k]
    if len(a)!=len(c): print('dl',k,len(a),len(c)); continue
    m=max(math.dist(a[i:i+3],c[i:i+3]) for i in range(0,len(a),3)); w,s=k.split('|'); rows.setdefault(s,[]).append((round(m*1000,2),w,round(h['klip'][k],2)))
for s,v in rows.items(): print(s,sorted(v,reverse=True)[:9])
