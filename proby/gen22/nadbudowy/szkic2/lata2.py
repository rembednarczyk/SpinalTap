s=open('typy2.mjs').read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1,('BRAK',a[:90]); s=s.replace(a,b,n)
R(" for(const w of pw)S.nbox('poprzecznica'"," const pw=S.L?r(wf-.35,wb+.5,Math.ceil((wf-wb-.85)/3.15)):[];\n for(const w of pw)S.nbox('poprzecznica'")
R("cokol(S,c-hu0+.35,c+hu0-.35,v0,W+.4,F(0)-.35)","cokol(S,c-hu0,c+hu0,v0,W,F(0))")
R("wp=(v)=>F(0)-.27+(v-v0)*dF","wp=(v)=>F(0)-.17+(v-v0)*dF")
R("cokol(S,u0+.3,u1-.3,v-.05,-W+.3,f-.3,S.L?'flr':'f')","cokol(S,u0,u1,v-.05,-W,f,S.L?'flr':'f')")
R("cokol(S,u0+.3,u1-.3,v-.18,-W+.4,z-.4,S.L?'flr':'f')","cokol(S,u0,u1,v-.18,-W+.4,z-.4,S.L?'flr':'f')")
R("cokol(S,g0+.2,g1-.2,v,KD[0]+.3,w1-.3,'f')","cokol(S,g0+.1,g1-.1,v,KD[0]+.3,w1-.3,'f')")
R("cokol(S,g0+.2,g1-.2,v-.16,KD[0]+.0,w1-.3)","cokol(S,g0,g1,v-.0,KD[0]+.0,w1-.3)")
open('typy2.mjs','w').write(s)
