s=open('typy2.mjs').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]); s=s.replace(a,b)
R("linia(S,c-o,c+o,v-.15,w+o+.02,m);","linia(S,c-o,c+o,v-.15,w+o+.02,m,.28);")
R("LT=.62,y1=rise-1.25","LT=.5,y1=rise-1.1")
R("mix(m.akc,[1,1,1],d<0?.25:0),{k:1,g:d<0?.95:.8,licz:0}","mix(m.akc,[1,1,1],d<0?.2:0),{k:1,g:d<0?.8:.6,licz:0}")
R("[.85,1,.75][i]);}","[1,1.05,.95][i]);}")
R("[MIOD,KREM,BRUD][i],[1,","[MIOD,KREM,hex('#ffb35c')][i],[1,")
open('typy2.mjs','w').write(s)
