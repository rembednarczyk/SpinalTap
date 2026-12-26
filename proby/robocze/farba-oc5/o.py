exec(open('m.py').read().split("T={")[0])
from PIL import ImageDraw
def mk(pts):
    im=Image.new('L',(1280,720));ImageDraw.Draw(im).polygon(pts,fill=1);return np.asarray(im)>0
def s(p,pts):
    a=A(p);l=np.asarray(G(a@W,1.5));q=l[mk(pts)]/255;return 'L %.3f zm %.3f p2/med %.2f p95-p5 %.3f'%(q.mean(),q.std()/q.mean(),np.percentile(q,2)/np.median(q),np.percentile(q,95)-np.percentile(q,5))
print('Setka dzien sciana')
for n,pts in [('nad oknem P',[(1078,40),(1200,20),(1165,140),(1165,180),(1090,215)]),('gora srodek',[(890,10),(940,5),(945,60),(935,85),(900,90)])]:
    for d,p in D: print(' ',n,d,s(p+'pierzeja-dzien.png',pts))
for n,pts in [('Kow prawa',[(1120,360),(1235,345),(1235,480),(1120,470)]),('Kow gora',[(1105,190),(1210,170),(1210,270),(1105,285)])]:
    for d,p in D: print(' ',n,d,s(p+'kowalska-dzien.png',pts))
print('dachy: polacie i sciany')
for n,pts in {'polac srodek (dom)':[(505,622),(600,620),(620,650),(500,655)],'polac za nia':[(500,555),(615,552),(618,585),(500,588)],'polac P dolna':[(1140,690),(1270,700),(1270,712),(1140,712)],'polac P gorna':[(1140,595),(1270,592),(1270,614),(1140,616)],'polac L':[(210,640),(320,628),(320,655),(215,665)],'daleka L':[(20,560),(200,560),(200,572),(20,572)],'blok P':[(1155,535),(1200,535),(1200,580),(1155,580)],'dach wiezy':[(900,500),(1000,500),(1005,515),(880,515)],'sciana wiezy':[(1085,570),(1100,570),(1100,700),(1085,700)]}.items():
    for d,p in D: print(' ',n,d,s(p+'dachy.png',pts))
