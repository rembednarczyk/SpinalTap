from PIL import Image
import sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
A=S+'pm/fszyldy/ark2-po/';W=S+'wizja/shots/pelna-moc-'
def g(rows,out,w=800):
    R=[]
    for r in rows:
        R.append([ (lambda im: im.resize((w,int(im.height*w/im.width)),Image.LANCZOS))(Image.open(p).convert('RGB')) for p in r])
    H=sum(max(i.height for i in r) for r in R); o=Image.new('RGB',(w*2,H)); y=0
    for r in R:
        for k,i in enumerate(r): o.paste(i,(k*w,y))
        y+=max(i.height for i in r)
    o.save(out)
g([[W+'zdobienia.png',A+'zdobienia.png'],[W+'prog.png',A+'prog.png'],[W+'mega.png',A+'mega.png']],'a.png')
g([[A+'klinika.png',A+'koi.png'],[A+'ulica-wsch.png',A+'ulica-zach.png'],[A+'butla.png',A+'full-mega.png']],'b.png')
g([[A+'dzien-zdobienia.png',A+'dzien-ulica-wsch.png'],[A+'tel-mega.png',A+'tel-prog.png'],[A+'tel-ulica-wsch.png',A+'full-ulica-wsch.png']],'c.png')
print(Image.open(A+'mega.png').size,Image.open(W+'mega.png').size)
