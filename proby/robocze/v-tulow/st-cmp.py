import json,math
V='/tmp/claude-0/s/999399459739/scratchpad/v-tulow/'
h=json.load(open(V+'stany-head.json')); b=json.load(open(V+'stany-base.json'))
rows={}
for k,a in h['out'].items():
    c=b['out'].get(k)
    if c is None or len(c)!=len(a): print('dlugosc',k,len(a),c and len(c)); continue
    m=max(math.dist(a[i:i+3],c[i:i+3]) for i in range(0,len(a),3))
    n=len(a)//12 if '|z biegu|' not in k else len(a)//15
    last=max(math.dist(a[i:i+3],c[i:i+3]) for i in range(len(a)-n,len(a),3))
    w,f,s=k.split('|'); rows.setdefault((f,s),[]).append((round(m*1000,2),round(last*1000,2),w))
for k,v in rows.items():
    v.sort(reverse=True); print(k,'max mm',v[0][0],v[0][2],'| koniec max',max(x[1] for x in v),'| ile >0.01:',sum(x[0]>0.01 for x in v),'/',len(v))
print(json.dumps(h['extra'],ensure_ascii=False,indent=0)[:6000])
