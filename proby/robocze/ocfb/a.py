from PIL import Image
import os
S='/tmp/claude-0/s/999399459739/scratchpad/';O=os.path.dirname(os.path.abspath(__file__))+'/'
F=S+'pm/fbruk/'
def sheet(rows,out,w=800):
    ims=[[Image.open(p).convert('RGB') for p in r] for r in rows]
    h=w*9//16
    c=Image.new('RGB',(w*len(rows[0]),h*len(rows)))
    for i,r in enumerate(ims):
        for j,m in enumerate(r): c.paste(m.resize((w,h),Image.LANCZOS),(j*w,i*h))
    c.save(O+out)
W=S+'wizja/shots/pelna-moc-'
P=F+'zdj8/po/'; B=F+'zdj1/przed/'
sheet([[W+k+'.png',P+k+'.png'] for k in('zdobienia','prog','mega')],'s1.png')
sheet([[P+'klinika.png',P+'koi.png'],[P+'ulica-wsch.png',P+'ulica-zach.png'],[P+'w-prog.png',P+'w-pas.png']],'s2.png')
sheet([[P+'w-mega.png',P+'w-mega-full.png'],[P+'tel-zdobienia.png',P+'tel-koi.png'],[P+'dzien-zdobienia.png',P+'dzien-prog.png'],[P+'grodzka.png',B+'grodzka.png']],'s3.png')
