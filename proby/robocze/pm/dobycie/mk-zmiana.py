import json,copy
from importlib import import_module
m=import_module('mk-slad'); o={}
def L(f,b): return m.one(f,b,'stoi')['figs'][0]['look']
for a,b in(('pistolet','karabin'),('karabin','ostrze'),('palka','pistolet')):
    s=m.one('seki',a,'stoi'); 
    la=L('seki',a); lb=copy.deepcopy(la); lb['weapons']['active']=L('seki',b)['weapons']['active']
    s['figs'][0]['drawn']=True; s['cues']=[{'at':5,'look':lb,'drawn':True,'slot':lb['weapons']['active']}]; s['total']=50; o[f'zm-{a}-{b}']=s
for n,b in(('pistolet',7),('karabin',18),('ostrze',16)):
    s=m.one('seki',n,'stoi'); s['cues']=[{'at':2,'drawn':True},{'at':b,'drawn':True,'fx':{'kind':'stagger','entityId':1,'duration':.4}}]; s['total']=50; o[f'cios-{n}-{b}']=s
    s=m.one('seki',n,'stoi'); s['cues']=[{'at':2,'drawn':True},{'at':b,'drawn':False}]; s['total']=50; o[f'zwrot-{n}-{b}']=s
json.dump(o,open('zmiana.json','w'))
