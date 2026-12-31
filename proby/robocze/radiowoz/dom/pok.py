import re,sys
D='/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/'
f,a,b,st=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]) if len(sys.argv)>4 else 1
k=0
for l in open(D+f+'.jsonl').read().splitlines():
    m=re.match(r'"t([\d.]+)',l)
    if not m or not a<=float(m[1])<=b: continue
    k+=1
    if (k-1)%st: continue
    l=re.sub(r'\[.*?\]','',l); l=re.sub(r' BLK.*','',l); l=re.sub(r' (st|un)[\d.]+','',l); print(l.replace('respond ','').strip('"')[:215])
