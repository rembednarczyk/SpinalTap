from PIL import Image
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c/'
o=lambda p:Image.open(P+p).convert('RGB')
print(o('ocena3/wz-portal.png').size,o('ocena3/wz-kart.png').size)
def c(p,b,w):
    i=o(p); i=i.crop(b) if b else i; return i.resize((w,int(i.height*w/i.width)),3)
R=[[c('ocena3/wz-portal.png',None,900),c('ocena3/wz-kart.png',None,900)],
[c('po5/r4/kart3-22.png',(330,240,960,560),900),c('po5/n/kart3-22.png',(330,240,960,560),900)],
[c('po5/n/portal3-13.png',(280,100,1000,505),900),c('po5/n/ulica13-22.png',(500,320,780,480),900)],
[c('po5/n/low/ulica13-22.png',(500,320,780,480),900),c('po5/r4/low/ulica13-22.png',(500,320,780,480),900)]]
h=[max(i.height for i in r) for r in R]; W=Image.new('RGB',(1804,sum(h)));y=0
for r,k in zip(R,h):
    W.paste(r[0],(0,y));W.paste(r[1],(904,y));y+=k
W.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/z5/k2.png')
