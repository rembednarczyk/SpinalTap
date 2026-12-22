import sys,os;H=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[H]
import lib;from arkusze import NM,W
from gbr import sheet
from PIL import Image
G=H+'podglad/arkusze/';D=H+'podglad/arkusze_discard6/';o=lambda p:Image.open(p).convert('RGB')
I=[];L=[]
for n in W:
    t=o(G+n+'/twarz.png');k=o(G+n+'/noc.png')
    for i,l in enumerate(('dzień, przód','dzień, 3/4','dzień, bok')): I.append(t.crop((480*i,0,480*i+480,480)));L.append(f'{NM[n]}: gra, {l}')
    for i,l in enumerate(('noc, przód','noc, 3/4')): I.append(k.crop((480*i,0,480*i+480,480)));L.append(f'{NM[n]}: gra, {l}')
sheet(I,5,H+'arkusz_gra.png',L)
I=[];L=[]
for d,m in((1,'3 m'),(2,'10 m')):
    for n in W: I.append(o(G+f'{n}/odleglosci-{d}.png'));L.append(f'{NM[n]}: gra, {m}')
sheet(I,4,H+'arkusz_odleglosci.png',L)
I=[];L=[]
for n in('dzis','v1'):
    for K,l in((G,'shader gry bez zmian'),(D,'próba z discard, NIE w grze')): I.append(o(K+n+'/twarz.png').crop((0,0,480,480)));L.append(f'{NM[n]}: {l}')
sheet(I,2,H+'arkusz_magenta.png',L)
