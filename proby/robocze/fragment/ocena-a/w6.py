exec(open('fragment/ocena-a/w.py').read().split("crops('w1")[0])
crops('w6.png',[(G+'zdobienia.png',(380,520,700,720)),(G+'mega.png',(1060,300,1280,680)),(G+'ulica-zach.png',(1000,280,1280,560)),(G+'dachy.png',(0,180,460,540)),(G+'prog.png',(520,300,820,480)),(G+'dachy.png',(420,380,780,560)),(G+'zdobienia.png',(0,380,330,700)),(G+'dzien-ulica.png',(300,200,1000,460))],2,700)
def lum(f):
    p=np.asarray(Image.open(f).convert('RGB'))/255; return p,p@[.2126,.7152,.0722]
# widmo jasności: udział kadru wg stref górna/srodek/dol
for k in ['zdobienia','prog','dachy','mega']:
    for t,f in(('W',W),('G',G)):
        p,L=lum(f+k+'.png'); print(k,t,'pasy gora/srodek/dol mediana',[round(float(np.median(L[a:b])),2) for a,b in((0,240),(240,480),(480,720))],'cien<.12',[int((L[a:b]<.12).mean()*100) for a,b in((0,240),(240,480),(480,720))])
        # ciepłe okna: zolte piksele
        r,g,b=p[...,0],p[...,1],p[...,2]; print('   ciepłe %.1f%% różowe %.1f%% turkus %.1f%%'%(((r>.6)&(g>.4)&(b<.45)).mean()*100,((r>.7)&(b>.45)&(g<.6)).mean()*100,((b>.6)&(g>.6)&(r<.45)).mean()*100), 'czerń L<.05 %.0f%%'%((L<.05).mean()*100))
for n,b in [('drzewo koi',(880,0,1280,470)),('horyzont',(0,470,1280,520)),('wieza podst',(0,440,320,480)),('pod',(0,505,320,520))]:
    f=G+('koi.png' if 'drz' in n else 'dachy.png'); p,L=lum(f); x0,y0,x1,y1=b; print(n,'med',np.round(np.median(L[y0:y1,x0:x1]),3))
p,L=lum(G+'koi.png'); print('czerń drzewa udział kadru', (L[:470,880:]<.05).sum()/L.size)
