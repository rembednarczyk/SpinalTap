from pomiar import *
im=Image.open('../wzor-uzytkownika.png').convert('RGB').crop((0,0,1280,330));a=np.asarray(im).astype(float)
DOMY={'lewy (oranżeria)':[[(184,54),(262,54),(284,64),(300,92),(306,100),(184,102)],[(275,56),(345,60),(362,104),(306,100)]],
 'środkowy (oranżeria)':[[(426,120),(470,120),(572,132),(596,150),(592,180),(556,204),(462,196)]],
 'środkowy (wieża z arkadą)':[[(724,60),(812,64),(826,110),(822,186),(808,200),(764,218),(738,176),(714,110),(714,80)]],
 'prawy (oranżeria i arkada)':[[(926,130),(1036,134),(1040,168),(1146,170),(1150,232),(1100,234),(936,240),(918,180)]]}
wsz=np.zeros(a.shape[:2],bool);W=[]
for n,p in DOMY.items():
    m=poligon(im.size,p);wsz|=m;r=dom(a,m);W.append(r);print('%-28s pole %6d świeci %5d udział %4.1f%% największe skupisko %3.0f%% trzy największe %3.0f%% skupisk %d ściana %3.0f światło %3.0f %s'%(n,r['pole'],r['swieci'],r['udzial'],r['skup'],r['skup3'],r['ile'],r['sciana'],r['swiatlo'],r['barwy']))
r=dom(a,wsz);print('RAZEM',r)
L=a@np.array([.299,.587,.114])
nieb=poligon(im.size,[[(610,20),(640,20),(630,110),(600,110)],[(1045,30),(1120,30),(1120,160),(1045,160)],[(375,20),(415,20),(410,75),(375,75)]])
print('niebo za bryłami',np.median(L[nieb]),np.median(a[nieb],0),'ściana',np.median(L[wsz&(a.max(2)<110)]))
g=np.zeros(a.shape[:2],bool);g[:210]=True;print('górny pas (wysokość 0–210 px): nadbudowy świecą %.2f%% pasa, nadbudowy zajmują %.1f%% pasa; cały pas świeci %.2f%%'%(100*(wsz&g&(a.max(2)>PROG)).sum()/g.sum(),100*(wsz&g).sum()/g.sum(),100*(g&(a.max(2)>PROG)).sum()/g.sum()))
print('nadbudowy: %.2f%% kadru 1280×720'%(100*(wsz&(a.max(2)>PROG)).sum()/921600))
v=a.copy();v[~wsz]*=.35;v[wsz&(a.max(2)>PROG)]=[0,255,0];Image.fromarray(v.astype('uint8')).save('wzor-maska.png')
