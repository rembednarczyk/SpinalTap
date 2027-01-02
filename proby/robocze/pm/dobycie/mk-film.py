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
P=json.load(open('przerw.json')); E0=22
for n,b in(('unik','karabin'),('cios2','ostrze'),('smierc','palka'),('drabina','karabin')):
    q=P[n+'-'+b+('-16' if b=='ostrze' else '-18')]; s=shot('seki',b,'stoi',cues=[{'at':6,'drawn':True}]+[{**c,'at':E0} for c in q['cues'][1:]]); s.pop('aims',None)
    if 'rollAt' in q: s['rollAt']=E0
    if 'tAt' in q: s['tAt']=E0; s['t']=q['t']
    films['przerw-'+n]=s
json.dump(films,open('film.json','w')); print(len(films))
