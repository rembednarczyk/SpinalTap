s=open('spodnie2.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]);s=s.replace(a,b)
r("YG=(.578,.640);YD=(.446,.398)","YG=(.578,.652);YD=(.446,.428)")
r("CI=hx('#2e2a28')","FAL=np.array([.80,.735,.66]);FAL2=np.array([.60,.535,.49]) # fałdy na spodniach: ciepły brąz zamiast granatu, drugi ton węższy i ciemniejszy\nCI=hx('#2e2a28')")
r("z_=lambda t:np.abs((t%1)*2-1)**1.5","""z_=lambda t:np.abs((t%1)*2-1)**1.5
def sciag(Y,ph,s):
    \"\"\"Pasek ściąga nogawkę (metry, dodatnie = w głąb): wcisk pod paskiem, nad nim wyższy wałek, pod nim niższy, nierówno dookoła i inaczej na każdej nodze.\"\"\"
    o=0;ty=ss(.95,1.35,np.abs(ph))
    for j,q in enumerate((YG,YD)):
        d=Y-ypas(q,ph);f=1.7*j+.9*s;nu=.55+.45*np.sin(3*ph+f)*np.cos(1.5*ph-1.1*f);nd_=.55+.45*np.sin(2.5*ph-f+1.3)
        o=o+(.0095*np.exp(-(d/.0125)**2)-.0088*np.exp(-((d-.0255)/.0115)**2)*nu-.0056*np.exp(-((d+.0245)/.0100)**2)*nd_)*ty
    return o""")
r("""        f=f+.0026*np.exp(-((Y-.815+.55*(np.abs(X)-.05))/.007)**2)*(Z<-.03)*np.exp(-((np.abs(X)-.060)/.026)**2)
""","""        f=f+.0120*np.exp(-((Y-.535)/np.where(Y<.535,.045,.055))**2)*ss(1.9,2.6,np.abs(ph)) # w dole podkolanowym materiał wisi od uda do łydki, nie wchodzi za nogą
""")
r("""            for q in(YG,YD): d=Y-ypas(q,ph);C=C+(.0050*np.exp(-(d/.011)**2)-.0040*(np.exp(-((d-.025)/.010)**2)+np.exp(-((d+.025)/.010)**2))*(.35+.65*z_((ph*1.3+s*.2)/.9+.3*np.sign(d))))*ty
""","""            C=C+sciag(Y,ph,s)
""")
r("""            d=y-ypas(YD,p);ty=ss(1.0,1.9,np.abs(p));o=o-.0055*np.exp(-(d/.011)**2)*ty+.0040*(np.exp(-((d-.025)/.010)**2)+np.exp(-((d+.025)/.010)**2))*ty*(.35+.65*z_((p*1.3+s*.2)/.9+.3*np.sign(d)))
""","""            o=o-sciag(y,p,s)
""")
r("o=.0045*np.exp(-((y-.262)/.024)**2)*z_((y+.012*np.cos(p-.6*s))/.030)","o=.0040*np.exp(-((y-.250)/.020)**2)*z_((y+.012*np.cos(p-.6*s))/.030)")
r("curve((.14,.0380),(.200,.0385),(.214,.0390),(.228,.0460),(.30,.0500),(.40,.0525),(.50,.0490),(.56,.047)),curve((.14,.0395),(.200,.0400),(.214,.0405),(.228,.048),(.30,.052),(.40,.054),(.50,.056),(.56,.055)),curve((.14,.041),(.200,.0455),(.214,.0465),(.228,.058),(.32,.0655),(.40,.0665),(.50,.0560),(.56,.055))",
  "curve((.14,.0380),(.200,.0385),(.214,.0390),(.223,.0455),(.238,.0470),(.262,.0452),(.30,.0470),(.38,.0495),(.50,.0490),(.56,.047)),curve((.14,.0395),(.200,.0400),(.214,.0405),(.223,.0470),(.238,.0490),(.262,.0470),(.30,.0485),(.38,.0510),(.50,.056),(.56,.055)),curve((.14,.041),(.200,.0455),(.214,.0465),(.223,.0560),(.238,.0590),(.262,.0570),(.30,.0590),(.38,.0615),(.50,.0600),(.56,.058))")
# pas: węższy obwód pod paskiem, wolny od pachwiny
r("D_=smax(D_,pod.astype(np.float32),.004)","D_=smax(D_+(.0032*ss(.884,.902,Y)).astype(np.float32),pod.astype(np.float32),.004)")
# front: jedna płaszczyzna, rozporek, trzy nierówne fałdy; płótno frontu w metrach (x,y)
r("    def tony(c,P,N,u,y,k):\n","""    fr=Plotna((-.20,.20,.70,1.00),2600)
    fr.fald([(-.022,.833),(-.040,.841),(-.062,.853)],.0062,(0,0));fr.fald([(-.026,.8205),(-.043,.826),(-.058,.833)],.0046,(0,0));fr.fald([(.021,.827),(.036,.8335),(.049,.842)],.0055,(0,0))
    for q_,w_ in((.0350,.0011),(.0292,.0011)): fr.c.dash([(q_,.900),(q_,.862),(q_-.004,.850),(q_-.014,.8415),(q_-.028,.8375)] if q_>.03 else [(q_,.900),(q_,.863),(q_-.004,.8535),(q_-.013,.8465),(q_-.0245,.8435)],w_,hx('#93866f'),.0045,.0022)
    fr.c.line([(.0012,.900),(.0012,.836)],.0018,CI,sm=False)
    def tony(c,P,N,u,y,k):
""")
r("        r=h=0","",0) if 0 else None
r("        t=(z>.012)&(y>.70);sz=hx(SP)*.62;st=hx('#887b6b')\n","        c=na_(fr,c,x,y,(z<-.02)&(y>.78))\n        t=(z>.012)&(y>.70);sz=hx(SP)*.62;st=hx('#887b6b')\n")
r("        n=p.n[k];n.los=None\n","        n=p.n[k];n.los=None;n.na=(lambda n:lambda col,u,w,m=None:na_(n,col,u,w,m))(n)\n")
i=s.index("        # pachwina: dwie krótkie");j=s.index("        # pod pośladkiem: łuk");s=s[:i]+s[j:]
i=s.index("        for q,s_ in((YG,1),(YD,1)):");j=s.index("        n.fald([(-.09,.318)");s=s[:i]+"""        # fałdy od pasków: zbiegają się przy klamrze (zewnątrz) i po wewnętrznej stronie, różnej długości, inne na każdej nodze
        for q,gora,F_ in faldy(k):
            for u0,du,L,w in F_:
                yy=lambda u:float(ypas(q,np.array(u/.06)));zn=1 if gora else -1;y0=yy(u0)+zn*.0085;P_=[(u0,y0),(u0+du*.38,y0+zn*L*.52),(u0+du,y0+zn*L)]
                n.fald(P_,w,(.55,0));
                if w>.0065: n.fald([(a_,b_) for a_,b_ in P_],w*.36,(.6,0),k=2)
"""+s[j:]
r("def normalne_nog(","""def na_(pl,col,u,w,m=None):
    \"\"\"Płótno spodni z ciepłymi tonami fałd.\"\"\"
    col=pl.c.over(col,u,w,m);z=np.zeros((len(col),3))
    for cv,t in((pl.s,FAL),(pl.t,FAL2)): a=1-cv.over(np.ones_like(z),u,w,m)[:,:1];col=col*(1-a+a*t)
    return col
def faldy(k):
    \"\"\"(pasek, nad nim?, [(kąt*0,06 na pasku, przesunięcie końca, długość, szerokość)]). Klamra: 0,092; tył nogi: +-0,188; wewnątrz: -0,094.\"\"\"
    if k>0: return [(YG,True,[(.112,.010,.030,.0055),(.124,.030,.052,.0090),(.137,.052,.066,.0085),(-.120,-.026,.050,.0085)]),(YG,False,[(.116,.018,.030,.0085),(-.128,-.022,.040,.0070),(-.112,-.004,.022,.0050)]),
                     (YD,True,[(.110,.014,.034,.0080),(.121,.040,.058,.0090),(-.122,-.034,.050,.0085)]),(YD,False,[(.114,.022,.044,.0085),(.126,.040,.028,.0055),(-.120,-.020,.056,.0080)])]
    return [(YG,True,[(.114,.022,.060,.0090),(.128,.046,.044,.0070),(-.116,-.012,.034,.0060),(-.130,-.040,.068,.0090)]),(YG,False,[(.110,.008,.024,.0055),(.124,.034,.040,.0085),(-.122,-.030,.032,.0070)]),
            (YD,True,[(.116,.028,.042,.0085),(-.114,-.012,.028,.0055),(-.126,-.036,.060,.0090)]),(YD,False,[(.112,.010,.030,.0060),(.122,.036,.060,.0090),(-.118,-.026,.036,.0080)])]
def normalne_nog(""")
# kieszeń na skaner: dłuższa ścianka
r("kie=panel(D_,.0095,[ks],420,'Bottoms',ksp,'kieszeń na skaner',.010,FN=DN_,px=1.3)","kie=panel(D_,.0100,[ks],420,'Bottoms',ksp,'kieszeń na skaner',.0165,FN=DN_,px=1.3)")
# pasek: górny brzeg pod kurtką, dolny z tyłu opada o 11 mm, brzegi zagłębione w spodnie
i=s.index("    def tp(P,N,main):");j=s.index("    kx=-.052;");s=s[:i]+"""    dolp=lambda P:.8950-.0110*np.exp(-(P[:,0]/.085)**2)*ss(-.01,.05,P[:,2])
    def tp(P,N,main):
        c=np.tile(TA,(len(P),1));y=P[:,1];d=y-dolp(P)
        for e in(np.abs(d-.0070),np.abs(y-.9270)): c[e<.0014]=hx('#44464f')
        c[y>.9305]=hx('#1f1f25');return c
    ta=Part('pas','Accessory',shell(D_-(.0034-.0016*ss(.925,.936,Y)).astype(np.float32),[lambda P:dolp(P)-P[:,1],lambda P:P[:,1]-.9385],1100,.0080,FN=DN_),tp);ta.N=grad(DN_,ta.P,.007)
"""+s[j:]
r("def og(P,N,main): c=tp(P,N,main);u=P[:,0]-tx","def og(P,N,main): c=np.tile(TA,(len(P),1));u=P[:,0]-tx")
# paski: brzegi w materiale, bez jasnych kresek; klamra 28 x 22 mm
r("'pasek '+nm+' kolanem',.0032,FN=nd.gaussian_filter(D_,1.2),px=1.2))","'pasek '+nm+' kolanem',.0075,FN=nd.gaussian_filter(D_,1.2),px=1.2));L[-1].N=grad(nd.gaussian_filter(D_,1.6),L[-1].P,.007)")
r("c[np.abs(np.abs(d)-.0062)<.0008]=hx('#45434c')","c[np.abs(np.abs(d)-.0058)<.0009]=hx('#3b3941')")
r("np.abs(t[0]-.0920)-.0085,0),np.maximum(np.abs(t[1]-ypas(q,t[0]/.06))-.0105,0))-.0030","np.abs(t[0]-.0920)-.0110,0),np.maximum(np.abs(t[1]-ypas(q,t[0]/.06))-.0080,0))-.0030")
r("c=np.tile(hx('#74767e'),(len(P),1));c[(np.abs(np.abs(u-.092)-.0050)<.0022)&(np.abs(d)<.0085)]=hx('#1a191e');c[~main]=hx('#4a4b52');return c","c=np.tile(hx('#6d6a70'),(len(P),1));c[(np.abs(np.abs(u-.092)-.0060)<.0040)&(np.abs(d)<.0065)]=hx('#1d1c21');c[~main]=hx('#45434a');return c")
open('spodnie2.py','w').write(s)
