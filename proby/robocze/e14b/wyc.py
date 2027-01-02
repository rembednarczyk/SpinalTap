import sys
from PIL import Image
W='/root/wzor-seki/e14b/';B={'buty':(150,930),'pas':(120,440),'nog':(120,930),'dol':(120,350),'blu':(120,180)};S={'buty':'cz-buty','pas':'cz-spodnie','nog':'cz-spodnie','dol':'cz-kurtka','blu':'cz-bluzka'}
n=sys.argv[1].split(',');g=Image.new('RGB',(1600,250*len(n)))
for r,k in enumerate(n):
    a=Image.open(W+f'orto-{S[k]}/orto.png').convert('RGB');x,y=B[k]
    for i in range(4): g.paste(a.crop((i*640+x,y,i*640+x+400,y+250)),(i*400,r*250))
g.save('k4.png')
