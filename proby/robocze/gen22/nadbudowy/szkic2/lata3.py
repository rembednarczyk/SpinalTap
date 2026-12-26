import re
s=open('typy2.mjs').read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1,('BRAK',a[:90]); s=s.replace(a,b,n)
R("wp=(v)=>F(0)-.17+","wp=(v)=>F(0)-.235+")
R("S.warstwa(g0,g1,KD[j],w1-1.7,v+H*j,v+H*(j+1)-.16);","S.warstwa(g0,g1,KD[j],w1-1.7,v+H*j,v+H*(j+1));")
R("for(const [a,y,z] of klima){","for(const [a,y,z] of klima){if(a<.45||a>S.Lf-.45)continue;")
R("if(S.L<2)return;S.cz('schody');const l=v*1.15;","if(S.L<2)return;u=Math.max(.3,Math.min(S.Lf-.3,u));S.cz('schody');const l=v*1.15;")
# Lf ustawiane przed typem
R("TYPY[d.typ](S,d.m,d.o);return S;};","S.Lf=d.o.L;TYPY[d.typ](S,d.m,d.o);return S;};")
open('typy2.mjs','w').write(s)
l=open('licz2.mjs').read();l=l.replace("S.rama([0,0],[1,0],[0,1],0);","S.rama([0,0],[1,0],[0,1],0);S.Lf=k.W;")
l=l.replace("if(w<=0&&e>.02||w>.952)poza=Math.max(poza,e);","if(w<=0&&e>.02||w>.952){if(e>poza)S.zle=[u,v,w].map(x=>x.toFixed(2));poza=Math.max(poza,e);}").replace("poza=Math.max(poza,1);}","{poza=Math.max(poza,1);S.zle=[u,v,w].map(x=>x.toFixed(2));}}").replace("` POZA ${poza.toFixed(2)}`","` POZA ${poza.toFixed(2)} [${S.zle}]`")
open('licz2.mjs','w').write(l)
