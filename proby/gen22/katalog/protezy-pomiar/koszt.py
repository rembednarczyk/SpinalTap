# Szacunek trójkątów z rozpisu brył. Wzory przepisane z modyfikacje/v2/bryly.py; kontrola: 15 członów palców = 1560, tyle co pomiar p2.glb i p3.glb.
L=lambda n,s:2*n*s+2*(n-2)          # bryła obrotowa: n boków, s odcinków, dwa dekle
B=60; S=lambda k:5*k-2              # klocek ze ściętymi krawędziami; płyta o k bokach
SH=lambda r,n:4*(r-1)*n+4*(r-1)+4*n # skorupa z grubością: r przekrojów, n podziałów
T=lambda n,k:2*n*(k-1)              # rura: n boków, k punktów
W=lambda k:8*k+4                    # wstęga o przekroju prostokąta, k odcinków
PAL=3*(L(7,1)+B)+B; assert 5*PAL==1560
PALg=3*(28+L(6,1)); SIL=172+2*B     # palec goły; siłownik z dźwignią (116+56 z p2.glb)
KB,KS,KU,KH=288,160,200,320         # kołnierz: bark (pomiar p3.glb), przedramię lub łydka, udo, biodro
DL=320                              # nadgarstek i dłoń z płyt (pomiar)
R={
'Żebro':dict(bark=KB+L(12,5)+T(12,5),ramie=2*T(6,5)+3*B+S(6),lokiec=L(12,3)+2*B+2*L(10,2)+SIL,przedr=2*T(6,6)+3*B+S(8),dlon=L(10,3)+5*B+S(4),palce=5*PALg,
  biodro=KH+L(14,5),udo=2*T(6,6)+3*B+S(6),kolano=L(14,3)+2*B+2*L(12,2)+SIL,podudzie=2*T(6,8)+3*B+S(8),stopa=6*B+2*S(6)),
'Blok':dict(bark=KB+SH(6,10)+T(12,5),ramie=2*SH(4,8)+L(8,2),lokiec=L(14,3)+L(8,4),przedr=SH(5,10)+S(8)+S(6)+L(8,2),dlon=DL,palce=5*PAL,
  biodro=KH+SH(5,10)+T(12,5),udo=SH(5,10)+S(8)+L(8,2),kolano=L(14,3)+SH(4,8),podudzie=SH(6,10)+SH(4,6)+L(8,2),stopa=3*S(10)+3*B),
'Resor':dict(ramie=L(10,3)+W(10)+2*B,lokiec=L(12,3)+2*B+2*L(8,2),przedr=L(10,3)+2*W(10)+4*B,dlon=L(10,3)+2*S(8)+B,palce=4*PALg,
  udo=L(10,4)+W(8)+2*B,kolano=L(14,3)+2*B+2*L(10,2),podudzie=16*14+3*B+S(8),stopa=S(8)),
'Imadło':dict(bark=KB+SH(4,10)+T(12,5),ramie=SH(4,12)+L(8,2)+SIL,lokiec=L(14,3)+2*B,przedr=SH(4,14)+L(14,3)+L(8,2),dlon=4*B+4*S(6)+L(10,3)+172,palce=0,
  udo=SH(4,10)+L(8,2),kolano=L(14,3)+2*B+SIL,podudzie=2*172+L(10,4)+S(8)+2*B,stopa=S(12)+4*B+L(10,3)),
'Rewolwer':dict(bark=KB+SH(5,10)+T(12,5),ramie=SH(4,8)+L(12,3)+L(8,2),lokiec=L(14,3)+2*L(10,2),przedr=L(12,4)+SH(4,8)+2*L(16,2)+5*L(6,3)+SH(3,8),dlon=DL,palce=4*PAL,
  udo=SH(4,10)+L(8,2),kolano=L(14,3)+SH(3,8),podudzie=SH(5,10)+3*B+2*S(4)+L(8,2),stopa=S(8)*2+3*B),
'Powłoka':dict(bark=287,ramie=367,lokiec=0,przedr=743,dlon=168,palce=910, biodro=300,udo=581,kolano=L(14,3),podudzie=410+150,stopa=356),
'Cięgno':dict(ramie=SH(4,12)+3*64,lokiec=4*L(8,1)+4*B,przedr=SH(4,12)+T(5,12)+2*64,dlon=2*T(6,10)+2*L(8,2)+L(8,2),palce=0,
  udo=SH(4,12)+64,kolano=4*L(8,1)+4*B,podudzie=SH(3,12)+L(10,3)+2*L(10,2),stopa=L(8,2)),
'Harmonia':dict(bark=KB+3*112+T(12,5),ramie=4*112+T(10,6),lokiec=3*112+T(10,6),przedr=5*112+T(10,6),dlon=DL,palce=5*PAL,
  biodro=KH+3*112,udo=5*112+T(10,6),kolano=3*112+T(10,6),podudzie=6*112+T(10,6),stopa=2*S(8)+3*B),
}
M=[('dłoń',KS,('dlon','palce')),('przedramię',KS,('przedr','dlon','palce')),('ręka od łokcia',KS,('lokiec','przedr','dlon','palce')),('ręka od barku',0,('bark','ramie','lokiec','przedr','dlon','palce')),
('stopa',KS,('stopa',)),('podudzie',KS,('podudzie','stopa')),('noga od kolana',KU,('kolano','podudzie','stopa')),('noga od biodra',0,('biodro','udo','kolano','podudzie','stopa'))]
print('miejsce',*R,sep=' | ')
for m,k,cz in M: print(m,*[ '-' if any(c not in r for c in cz) else round((k+sum(r[c] for c in cz))/10)*10 for r in R.values()],sep=' | ')
print('części',{f:{k:v for k,v in r.items()} for f,r in R.items()})
print('palec pełny',PAL,'goły',PALg,'moduł łokcia Blok',2*KS+R['Blok']['lokiec']+L(8,2),'moduł kolana Blok',2*KU+R['Blok']['kolano']+L(8,2),'bark Blok sam',R['Blok']['bark'],'gniazdo bez ręki',KB+S(10)+3*T(6,8)+3*L(8,2))
import math
print('dopuszczalny promień po stronie zgięcia, mm, dla odległości od osi 40..260 co 20')
for n,t in (('łokieć 150',150),('kolano 140',140),('kolano 151',151),('biodro 118',118),('biodro 98',98),('nadgarstek 80',80)): print(n,round(math.tan(math.radians((180-t)/2)),3),[(d,round(d*math.tan(math.radians((180-t)/2)))) for d in range(40,261,20)])
