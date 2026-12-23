s=open('typy2.mjs').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]); s=s.replace(a,b)
i=s.index("const R=s?.76:.6,");j=s.index("\n for(let j=0;j<rz;j++){S.warstwa(g0,g1,KD[j]");b=s[i:j]
import re
b=re.sub(r'\bH\b','HS',b).replace('HS=h/2+.05','HS=h/2+.05');s=s[:i]+b+s[j:]
R("plyta(S,u0-.1,u1+.1,-W,-.5,V+.16,m,.16)","plyta(S,u0,u1,-W,-.5,V+.16,m,.16)")
R("const q=u1+.45;","const q=u1+.28;")
R("lampaPod(S,c-(b-a)*.22,yB-.37,wf-1.3,LAMPA,1.4,.42,.2);","lampaPod(S,c-(b-a)*.22,yB-.37,wf-1.3,LAMPA,1.4,.42);aureola(S,(x,y)=>[c-(b-a)*.22+x,.04,-3.2+y],2.8,2.6,LAMPA,.2);")
R("if(dach)aureola(S,(x,y)=>[u+x,.04,w+y],r*2.2,r*1.7,col,dach);","if(dach)aureola(S,(x,y)=>[u+x,.04,-3+y],r*2.6,r*2,col,dach);")
R("N=S.L>1?20:S.L?8:6,wL","N=S.L>1?16:S.L?7:6,wL")
R("const kk=14,","const kk=12,")
R("[E,y,w],[x+R*.6,y+H*.8,w],[x-R*.6,y+H*.8,w],[A,y,w]]","[E,y,w],[x,y+H*.92,w],[A,y,w]]")
R("for(let i=0;i<4;i++)S.tri(P[i],P[(i+1)%4],[u,yM+2.5,w],m.stal);","for(let i=0;i<4;i++)if(S.L>1||i===0||i===(u<c?3:1))S.tri(P[i],P[(i+1)%4],[u,yM+2.5,w],m.stal);")
open('typy2.mjs','w').write(s)
