import json,numpy as np
from PIL import Image
# piksele, które świecą dzięki nadbudowie: jasne w scenie z nadbudowami, ciemne w tej samej scenie bez nich
L=json.load(open('swiatlo.json'));F=lambda x:np.asarray(Image.open('../kadry2/'+x+'.png').convert('L'),float)
s=np.zeros(4)
for n in L:
    a,b,c,d=[F(q+'-'+n) for q in('t','0','n','1')]
    g=lambda x,y:((x>110)&(y<=110)&(x-y>35))
    v=np.array([g(a,b).mean()*100,g(c,d).mean()*100,a.mean()-b.mean(),c.mean()-d.mean()]);s+=v
    print('%-8s świecące piksele nadbudów: dziś %.2f%%, projekt %.2f%%; zmiana średniej jasności kadru: %+.2f, %+.2f'%(n,*v))
print('średnio %.2f%% %.2f%% %+.2f %+.2f'%tuple(s/len(L)))
