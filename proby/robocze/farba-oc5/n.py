exec(open('m.py').read().split("T={")[0])
def L(a): return np.asarray(G(a@W,.8))
def z(a,b):
    x,y,X,Y=b;l=L(a)[y:Y,x:X];return '%.3f/%.2f'%(l.mean()/255,l.std()/l.mean())
print('opaski sr/zm')
for k,bs in {'opaska':[('L okno lewa',(541,235,556,410)),('L okno prawa',(705,235,720,410)),('balkon prawa',(352,235,366,310)),('fiolet lewa opaska',(1200,270,1280,312)),('mur obok',(470,300,530,410)),('mur obok2',(728,270,780,400)),('mur fiolet',(1060,130,1180,210))],
 'pierzeja-dzien':[('opaska prawa',(1058,115,1072,215)),('opaska lewa',(948,140,962,240)),('mur',(1090,90,1150,200))],
 'pierzeja':[('opaska prawa',(1060,115,1074,215)),('mur',(1090,90,1150,200))],
 'zdobienia-dzien':[('opaska',(913,345,920,424)),('mur',(925,250,945,400))]}.items():
    for n,b in bs: print(' ',k,n,*[d+' '+z(A(p+k+'.png'),b) for d,p in D if __import__('os').path.exists(p+k+'.png')])
print('wizja: mury RG/zm/p5')
for k,b in [('zdobienia',(620,215,650,300)),('zdobienia',(735,350,760,430)),('zdobienia',(1050,240,1150,300)),('zdobienia',(1215,170,1250,330)),('mega',(180,370,205,560)),('mega',(255,360,300,480)),('mega',(1115,300,1140,430)),('dachy',(230,620,320,680)),('dachy',(500,540,620,580)),('dachy',(1040,675,1200,710)),('dachy',(400,565,490,590))]:
    print(' ',k,b,st(A(S+f'wizja/shots/pelna-moc-{k}.png'),b))
print('zmiana a781 -> teraz oraz przed->teraz, mediana barwy')
for k in ['zdobienia','zdobienia-dzien','prog','mega','mega-dzien']:
    a,b=A(D[1][1]+k+'.png'),A(D[2][1]+k+'.png');d=np.abs(np.stack([G(a[...,i]-b[...,i],3) for i in range(3)],2)).max(2);print(' ',k,'sr %.1f >8 %.1f%%'%(d.mean(),100*(d>8).mean()))
def tri(k,b,zz,g,out,extra=None):
    P=[p+k+'.png' for _,p in D if __import__('os').path.exists(p+k+'.png')]
    ims=[Image.open(p).convert('RGB').crop(b).resize((int((b[2]-b[0])*zz),int((b[3]-b[1])*zz)),3).point(lambda v:min(255,int(v*g))) for p in P]
    w,h=ims[0].size;q=Image.new('RGB',(w,h*len(ims)+8*len(ims)),(255,255,255))
    for i,m in enumerate(ims):q.paste(m,(0,i*(h+8)))
    q.save(out)
tri('dachy',(480,480,1280,720),1.8,1.6,'z7.png')
tri('zdobienia',(560,60,1280,460),1.7,1.2,'z8.png')
tri('prog',(0,0,1280,720),.9,1.2,'z9.png')
Image.open(S+'wizja/shots/pelna-moc-dachy.png').convert('RGB').crop((0,480,1280,720)).resize((1600,300)).save('w1.png')
# postacie: a781 vs teraz
for k,b in [('zdobienia',(1115,605,1160,640)),('mega-dzien',(60,605,100,650)),('zdobienia-dzien',(1115,605,1160,640))]:
    x,y,X,Y=b; print(k,[tuple(np.median(A(p+k+'.png')[y:Y,x:X].reshape(-1,3),0)) for _,p in D])
