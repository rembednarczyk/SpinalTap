import sys;from PIL import Image
# siatka.py out arkusz skala wersje...
o,a,k=sys.argv[1:4];L=[Image.open(f'gra/wyniki/{v}/{a}.png').convert('RGB') for v in sys.argv[4:]];k=float(k);S=Image.new('RGB',(max(i.width for i in L),sum(i.height for i in L)));y=0
for i in L: S.paste(i,(0,y));y+=i.height
S.resize((int(S.width*k),int(S.height*k)),3).save(o)
