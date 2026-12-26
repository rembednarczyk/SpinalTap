from PIL import Image, ImageDraw, ImageFont
import os
S='/tmp/claude-0/s/999399459739/scratchpad/'; K=S+'pm/rece2/kadry/'; N={'po':S+'rece3/po/','po2':S+'rece3/po2/','dzis3':S+'rece3/dzis/'}
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
def row(path,w): 
    im=Image.open(path).convert('RGB'); n=8 if im.width==2400 else 7
    return im.resize((w*n,int(450*w/300))),n
def sheet(out,rows,names,w=225):
    L=200; h=int(450*w/300); W=L+w*len(names); o=Image.new('RGB',(W,36+sum(h+(6 if r[2] else 0) for r in rows)),(18,18,24)); d=ImageDraw.Draw(o)
    for i,n in enumerate(names): d.text((L+w*i+8,7),n,font=F,fill='white')
    y=36
    for t,p,line in rows:
        im,_=row(p,w); o.paste(im,(L,y)); d.multiline_text((8,y+12),t,font=F,fill='white'); y+=h
        if line: d.rectangle((0,y,W,y+5),fill=(230,190,40)); y+=6
    o.save(S+'pm/rece2/'+out); print(out,o.size)
A=['Seki','Mei','Hina','Hana','Ume','Tetsu','Kaito','Kurosawa']; B=[a for a in A if a!='Hina']
D=lambda n:K+'dzis/'+n+'.png'
r=[]
for t,n in (('RANNY\nstoi','ranny-stoi'),('RANNY\nidzie','ranny'),('SIAD','siad'),('PALENIE','palenie')):
    r+=[(t+'\ndziś (main)',(N['dzis3'] if n=='ranny-stoi' else K+'dzis/')+n+'.png',0),(t+'\npo',N['po']+n+'.png',1)]
sheet('ranny-siad-palenie.png',r,A)
r=[]
for t,n,p in (('OGŁUSZENIE','ogluszenie',K+'po/'),('SKOK','skok',K+'po/'),('SPRINT\nprzód','sprint',K+'po/')):
    r+=[(t+'\ndziś (main)',D(n),0),(t+'\npo',p+n+'.png',1)]
sheet('ogluszenie-skok-sprint.png',r,A)
r=[]
for t,n,p in (('TORBA\nchód','torba',K+'po/'),('TORBA\nstoi','torba2',K+'po/'),('SKRZYNKA','skrzynka',N['po'])):
    r+=[(t+'\ndziś (main)',D(n),0),(t+'\npo',p+n+'.png',1)]
sheet('torba-skrzynka.png',r,A)
