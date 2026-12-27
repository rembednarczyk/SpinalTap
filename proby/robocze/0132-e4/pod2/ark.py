from PIL import Image, ImageDraw, ImageFont
K='/tmp/claude-0/s/999399459739/scratchpad/0132-e4'; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',30); W=2400; rows=[]
def add(im,t):
    im=im.convert('RGB').resize((W,round(im.size[1]*W/im.size[0])),Image.LANCZOS); d=ImageDraw.Draw(im); b=d.textbbox((0,0),t,font=f); w=b[2]+16; d.rectangle((W-w,0,W,b[3]+12),fill=(20,20,24)); d.text((W-w+8,4),t,font=f,fill='white'); rows.append(im)
for s in ('proba','buty','stanie','szyja','dlonie2','ruch'):
    for t,p in (('przed',K+('/pod2/przed-proba.png' if s=='proba' else f'/pod/przed-{s}.png')),('po',K+f'/pod2/po-{s}.png')): add(Image.open(p),t)
for t,p in (('przed, film',K+'/pod/film-przed'),('po, film',K+'/pod2/film-po')):
    o=Image.new('RGB',(424*8,640)); [o.paste(Image.open(f'{p}/{s}/{i:04d}.jpg'),(n*424,0)) for n,(s,i) in enumerate([(1,10),(1,18),(1,26),(3,12),(3,20),(4,10),(5,12),(5,20)])]; add(o,t)
o=Image.new('RGB',(W,sum(r.size[1] for r in rows))); y=0
for r in rows: o.paste(r,(0,y)); y+=r.size[1]
o.save(K+'/ark2.png'); print(o.size)
