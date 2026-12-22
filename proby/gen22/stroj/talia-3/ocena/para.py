# para.py arkusz komorka_w kolumny out [A B] [wybor]: przed nad po
import sys;from PIL import Image
s,w,sel,out=sys.argv[1],int(sys.argv[2]),[int(x) for x in sys.argv[3].split(',')],sys.argv[4];ks=sys.argv[5:] or ['przed','po']
ims=[Image.open(f'w/{k}/{s}.png').convert('RGB') for k in ks];h=ims[0].height
o=Image.new('RGB',(w*len(sel),(h+4)*len(ks)))
for r,i in enumerate(ims):
    for c,j in enumerate(sel): o.paste(i.crop((j*w,0,j*w+w,h)),(c*w,r*(h+4)))
o.save('_t/'+out+'.png');print(o.size)
