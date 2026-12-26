import sys
from pokaz import *
import pokaz;pokaz.PIERS=True;i=sys.argv[1];w=sys.argv[2:] or ['cala','pas'];ps=laduj(__import__('os').environ.get('MOD','ok'));RK=lambda a:Ry(-a)@KEY if abs(a)>90 else KEY
if 'cala' in w: sheet([cala(ps,a,key=RK(a)) for a in(0,35,90,180)],4,H+f'obiegi/{i}_cala.png',['przód','3/4','bok','tył'])
if 'pas' in w: sheet([pas(ps,a,key=RK(a)) for a in(0,35,-60,180)],2,H+f'obiegi/{i}_pas.png',['przód','3/4','lewy bok','tył'])
Q={'ntyl':(180,(0,.62,0),.95),'nbok':(-90,(0,.62,0),.95),'n34':(145,(0,.62,0),.95),'nprz':(0,(0,.62,0),.95),'k1':(25,(0,.52,0),.34),'k2':(90,(0,.52,0),.34),'k3':(180,(0,.52,0),.34),'k4':(140,(0,.52,0),.34),'przod':(0,(0,1.13,0),.36),'kark':(180,(0,1.30,0),.24),'nogi':(20,(0,.40,0),.85),'buty':(35,(0,.12,0),.30),'pbok':(75,(0,1.12,0),.50),'plecy':(180,(0,1.14,0),.34),'szyja':(20,(0,1.30,0),.22),'pp':(-35,(0,1.18,0),.42),'udo':(60,(.05,.62,0),.36)}
L=[k for k in w if k in Q]
if L: sheet([render(ps,Q[k][0],size=700,ss=2,target=Q[k][1],dist=2.,h=Q[k][2],sbox=1.1,bias0=.005,inkw=.8,key=RK(Q[k][0])) for k in L],2,H+f'obiegi/{i}_det.png',L)
