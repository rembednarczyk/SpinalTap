from PIL import Image
import sys
O='/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/'
idx=[0,3,6,9,12,14,16,18,21,27]
S=Image.new('RGB',(160*10,2*276))
for r,k in enumerate(('klatki2/07-dzis','klatki2/07-nowe')):
    for c,i in enumerate(idx):
        im=Image.open(f'{O}{k}/{i:04d}.jpg').crop((140,170,460,720)).resize((160,275)); S.paste(im,(160*c,276*r))
S.save(O+'_ume.jpg')
# skóra w obrysie spódnicy: różowe piksele poniżej pasa, a nad butem, nie dłoń (x środka kadru)
for k in ('07-dzis','07-nowe'):
    n=[]
    for i in range(33):
        im=Image.open(f'{O}klatki2/{k}/{i:04d}.jpg').convert('RGB'); n.append(sum(1 for y in range(385,560) for x in range(200,420) if (lambda p:p[0]>150 and p[0]-p[2]>45 and p[0]-p[1]>35)(im.getpixel((x,y)))))
    print(k,sum(n),n)
