from pokaz import *
O=H+'ocena-postac/'
P={n:laduj(n) for n in 'ABC'}
sheet([cala(P[n],a,size=900,w=430,key=Ry(-a)@KEY if a>90 else KEY) for a in(90,215) for n in 'ABC'],6,O+'profil.png',[f'{n} {a}' for a in(90,215) for n in 'ABC'])
sheet([pas(P[n],a,size=640,key=Ry(-a)@KEY if a>90 else KEY) for n in 'ABC' for a in(0,90)],2,O+'tors.png',[f'{n} {a}' for n in 'ABC' for a in(0,90)])
