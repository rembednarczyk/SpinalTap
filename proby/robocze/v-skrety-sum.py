S='/tmp/claude-0/s/999399459739/scratchpad/v-skrety-s-'
D={}
for n in('przed','po'):
    for l in open(S+n+'.txt'):
        f=l.rstrip('\n').split('\t'); D.setdefault((int(f[0]),int(f[1])),{})[n]=f
both={k:v for k,v in D.items() if len(v)==2}
g=lambda f,i:float(f[i].split()[-1])
import re
for n in('przed','po'):
    R=[v[n] for v in both.values()]; secs=sum(float(x) for f in R for x in re.findall(r'gł [\d.]+ ([\d.]+)s',f[10])); print(n,len(R),'zd',sum(g(f,3) for f in R),'sekund nałożenia',round(secs,1),'znika',sum(g(f,4) for f in R),'wchodzi',sum(g(f,5) for f in R),'skok',sum(g(f,6) for f in R),'piesi',sum(g(f,7) for f in R),'stoi>30',sum(g(f,8)>30 for f in R),'ms',round(sum(g(f,9) for f in R)/len(R),2))
for k,v in sorted(both.items()):
    if k[0]>16 and v['przed'][10:] != v['po'][10:]: print(k,v['po'][2],'| PRZED',v['przed'][8],v['przed'][10][:200],v['przed'][11][:90],'| PO',v['po'][8],v['po'][10][:260],v['po'][11][:90])
