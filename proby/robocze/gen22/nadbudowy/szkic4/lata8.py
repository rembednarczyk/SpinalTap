def plik(f):
    s=[open(f).read()]
    def R(a,b,n=1):
        assert n is None or s[0].count(a)==n,(f,s[0].count(a),a[:110]); s[0]=s[0].replace(a,b)
    return s,R,lambda:open(f,'w').write(s[0])
s,R,Z=plik('typy2.mjs')
R("W0-z*s],3.2,2.2,hex('#b46cff'),.22)","W0-z*s],2.9,2.2,hex('#b46cff'),.22)")
s[0]=s[0].replace(",1.8,PORECZ)",",2.1,PORECZ)").replace(",1.8,CHLOD)",",2.1,CHLOD)")
R("[Math.min(4,(P1-P0)/2-.2),.5],1.5)","[Math.min(4,(P1-P0)/2-.2),.5],1.5,Math.min(3.2,-WYSIEG*0+3.2))")
R("dach=0,ry=r*1.35)=>","dach=0,ry=r*1.35,rd=r*2)=>");R("dach[0],r*2,col,dach[1]","dach[0],rd,col,dach[1]")
R("1.5,Math.min(3.2,-WYSIEG*0+3.2))","1.5,Math.min(3.2,e*1.9))")
Z()
s,R,Z=plik('zestaw.mjs');R("krok=1.8","krok=2.1");Z()
s,R,Z=plik('mierz.py')
R("or ['A','B']","or ['P','D']");R("../kadry3/","../kadry4/",2);R("'../kadry4/m{w}-{k}.png'","'../kadry4/m{w}-{k}.png'")
Z()
