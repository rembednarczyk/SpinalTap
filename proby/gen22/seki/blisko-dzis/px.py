from PIL import Image;import numpy as np,sys
for n in('dzis','v1','nowa'):
    a=np.asarray(Image.open(f'gra/wyniki/{n}/dzien.png').convert('RGB'),float);b=np.asarray(Image.open(f'gra/wyniki/{n}/noc.png').convert('RGB'),float);f=lambda a,x,y:a[y-4:y+4,x-4:x+4].mean((0,1)).round().astype(int).tolist()
    print(n,'policzek',f(a,200,300),'czolo slonce',f(a,320,170),'szyja',f(a,232,385),'wlosy',f(a,200,120),'noc policzek',f(b,200,300))
