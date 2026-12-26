import sys; sys.argv=['x','%s'%sys.argv[1],'%s'%sys.argv[2]]
import io,contextlib
src=open('/tmp/claude-0/s/999399459739/scratchpad/v-rece-tab.py').read().split('last=None')[0]
exec(src)
for k in b:
    if k not in a: continue
    x,y=a[k],b[k]; out=[]
    for f_,t in(('hand',5),('fore',5),('jump',15)):
        for s in(0,1):
            if (y[f_][s]-x[f_][s])*1000>t and (f_!='jump' or y[f_][s]>.03): out.append(f"{f_}{'LP'[s]} {x[f_][s]*1000:.0f}->{y[f_][s]*1000:.0f}")
    if out: print(k,out)
