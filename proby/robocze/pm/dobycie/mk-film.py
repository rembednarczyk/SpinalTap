import json,copy
from importlib import import_module
m=import_module('mk-slad'); N=88; films={}
def shot(f,b,st,cues=None,aims=(34,54),drawn=False,total=N):
    s=m.one(f,b,st); g=s['figs'][0]; g={**g,'drawn':drawn}
    s['figs']=[{**g,'at':[.58,0,0],'yaw':.6},{**g,'at':[-.3,0,0],'yaw':-1.57}]; del s['trace']
    s.update({'from':[-.08,1.35,5.2],'to':[-.08,.98,0],'fov':.455,'w':640,'h':720,'total':total,'cues':cues or [{'at':6,'drawn':True},{'at':58,'drawn':False}],'keep':list(range(total))})
    if b!='ostrze' and b!='palka': s['aims']=aims
    return s
for b in('pistolet','karabin','ostrze','palka'):
    for st in('stoi','bieg','kuca'): films[f'{b}-{st}']=shot('seki',b,st)
a=m.one('seki','pistolet','stoi')['figs'][0]['look']; n=copy.deepcopy(a); n['weapons']['active']='primary'
films['zmiana-karabin']=shot('seki','pistolet','stoi',cues=[{'at':10,'look':n,'drawn':True,'slot':'primary'}],aims=(60,80),drawn=True)
films['policjant-karabin']=shot('pol','karabin','stoi'); films['ganger-pistolet']=shot('gang','pistolet','stoi'); films['ganger-palka']=shot('gang','palka','stoi')
for b in('pistolet','karabin','ostrze','palka'):
    s=shot('seki',b,'stoi'); s['figs']=[{**s['figs'][0],'at':[0,0,0],'yaw':0}]; s['eyes']=True; films['oczy-'+b]=s
json.dump(films,open('film.json','w')); print(len(films))
