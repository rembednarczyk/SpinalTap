from PIL import Image
S=Image.new('RGB',(1740,1460))
for i in range(6): S.paste(Image.open(f'_t/a_nowa_m{i+1}.png'),(i*290,0))
S.paste(Image.open('_t/a_nowa_m1.png').resize((870,870)).crop((0,200,870,790)),(0,290))
g=Image.open('gra/wyniki/nowa/miny.png').convert('RGB');S.paste(g.crop((300,0,600,300)).resize((870,870)).crop((0,200,870,790)),(870,290))
S.paste(Image.open('_t/a_nowa_215.png').resize((560,560)),(0,880))
for i,n in enumerate(('v1','nowa')): S.paste(Image.open(f'gra/wyniki/{n}/miny.png').convert('RGB').crop((0,80,300,300)).resize((580,425)),(560+580*i,880))
S.save('_t/mm.png')
