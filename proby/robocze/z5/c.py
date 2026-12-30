from PIL import Image
o=lambda p:Image.open(p).convert('RGB')
def c(p,b,w): 
    i=o(p).crop(b); return i.resize((w,int(i.height*w/i.width)),3)
a=c('n/front8-22.png',(240,340,960,680),1500); b=c('n/lewo45-22.png',(130,200,900,600),1500); d=c('n/prawo45-22.png',(440,180,1280,640),1500)
W=Image.new('RGB',(1500,a.height+b.height+d.height)); y=0
for i in(a,b,d): W.paste(i,(0,y)); y+=i.height
W.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/z5/drzwi.png')
a=c('n/kart3-22.png',(330,240,960,560),1500); b=c('wz/kart3.png',(330,240,960,560),1500); e=c('n/portal3-22.png',(200,60,1080,555),1500)
W=Image.new('RGB',(1500,a.height+b.height+e.height)); y=0
for i in(a,b,e): W.paste(i,(0,y)); y+=i.height
W.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/z5/kart.png')
