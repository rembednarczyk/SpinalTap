from PIL import Image;import sys
W='gra/wyniki/'+(sys.argv[1] if len(sys.argv)>1 else 'ok')+'/';b=Image.open(W+'biegy.png').convert('RGB');S=Image.new('RGB',(6*330,2*360))
for i in range(12): S.paste(b.crop((300*i+70,130,300*i+235,310)).resize((330,360),3),(i%6*330,i//6*360))
S.save('_t/kr.png')
a,b=[Image.open(W+n).convert('RGB').crop((0,0,1200,600)) for n in('mini.png','mininoc.png')];S=Image.new('RGB',(2400,600));S.paste(a,(0,0));S.paste(b,(1200,0));S.save('_t/mi.png')
