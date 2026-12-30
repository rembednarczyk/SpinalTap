from PIL import Image
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c/'
o=lambda p:Image.open(P+p).convert('RGB')
def c(p,b,w):
    i=o(p).crop(b); return i.resize((w,int(i.height*w/i.width)),3)
L=[('kart3-22.png',(330,520,980,720)),('front8-22.png',(465,340,815,680)),('lewo45-22.png',(480,220,780,640)),('front8-13.png',(465,190,815,350))]
R=[[c('po5/r4/'+p,b,850),c('po5/n/'+p,b,850)] for p,b in L]
W=Image.new('RGB',(1704,sum(r[0].height for r in R)));y=0
for r in R:
    W.paste(r[0],(0,y));W.paste(r[1],(854,y));y+=r[0].height
W.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/z5/k3.png')
