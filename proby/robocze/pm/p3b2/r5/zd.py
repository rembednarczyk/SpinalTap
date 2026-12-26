# z.py <katalog po> <wynik>: runda 4 | po, zbliżenia robocze
import sys
from PIL import Image
S='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'; P=S+'pm/p3b2/'; R=P+'r5/'+sys.argv[1]+'/'
rows=[(P+'dz4/klin-13.png','klin-13',(420,0,860,330)),(S+'oc4/po/szczyt-22.png','szczyt-22',(330,90,980,480)),(S+'oc4/po/ulica-22.png','ulica-22',(440,220,900,500)),(S+'v4-p3b2/r4/gal0-22.png','gal-22',(200,120,1000,560)),(S+'oc4/po/jarzmo-22.png','jarzmo-22',(0,150,520,520)),(S+'oc4/po/wodociag-13.png','wodociag-13',(270,80,920,480))]
sel=sys.argv[3:] 
rows=[r for r in rows if not sel or r[1][:-3] in sel]
W=960
ims=[]
for a,n,c in rows:
    x=[Image.open(p).convert('RGB').crop(c) for p in (a,R+n+'.png')]; h=int(W*(c[3]-c[1])/(c[2]-c[0])); ims.append([i.resize((W,h),Image.LANCZOS) for i in x])
o=Image.new('RGB',(2*W+10,sum(i[0].height+10 for i in ims))); y=0
for a,b in ims: o.paste(a,(0,y)); o.paste(b,(W+10,y)); y+=a.height+10
o.save(P+'r5/'+sys.argv[2])
