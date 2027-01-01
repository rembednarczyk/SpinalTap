import json
S=json.load(open('../kabury/shots-r2.json')); S2=json.load(open('../kabury/shots.json'))
def find(d,n,pred):
    for g in d[n]['figs']:
        if pred(g): return g
W=lambda p,s,m,a:{"primary":p,"secondary":s,"melee":m,"active":a}
H={"kind":"heroine"}
K=find(S,'kurtkaA',lambda g:1)['look']['garments']
G=find(S,'gang',lambda g:1); POL=[g for g in S['ludzie']['figs'] if 'helmet' in json.dumps(g)][0]; STR=[g for g in S['ludzie']['figs'] if 'visor' in json.dumps(g)][0]
F={'seki':(H,{}),'kurtka':(H,K),'gang':(G['view'],G['look']['garments']),'pol':(POL['view'],POL['look']['garments']),'str':(STR['view'],STR['look']['garments'])}
BR={'pistolet':W('rifle','pistol','blade','secondary'),'karabin':W('rifle','pistol','blade','primary'),'ostrze':W('rifle','pistol','blade','melee'),'palka':W('shotgun','pistol','baton','melee'),'strzelba':W('shotgun','pistol','baton','primary'),'pm':W('smg','pistol','baton','primary')}
ST={'stoi':{},'chod':{'speed':1.5},'bieg':{'speed':4.5},'kuca':{'crouch':1}}
out={}
def one(f,b,st,**k):
    v,g=F[f]; w=dict(BR[b])
    if f in('gang','pol','str'):
        w={**w,'primary':w['primary'] if w['active']=='primary' else None,'melee':w['melee'] if w['active']=='melee' else None}
    return {"trace":1,"all":1,"figs":[{"view":v,"look":{"garments":g,"implants":[],"weapons":w},"at":[0,0,0],"yaw":0,**ST[st]}],"from":[0,1.2,4],"to":[0,1,0],"fov":.5,"w":320,"h":320,"total":70,"cues":[{"at":2,"drawn":True},{"at":36,"drawn":False}],**k}
DL={'pistolet':(.04,.16),'karabin':(.28,.51),'strzelba':(.16,.58),'pm':(.08,.32),'ostrze':(.1,.6),'palka':(.1,.43)}
if __name__=='__main__':
    for f,b,st in [('seki','pistolet','stoi'),('seki','pistolet','kuca'),('seki','karabin','stoi'),('seki','karabin','kuca'),('seki','ostrze','stoi'),('seki','palka','stoi'),('seki','palka','kuca'),('seki','pm','stoi'),('seki','strzelba','stoi'),('kurtka','pistolet','stoi'),('kurtka','karabin','stoi'),('gang','pistolet','stoi'),('gang','palka','stoi'),('pol','karabin','stoi'),('str','pm','stoi'),('seki','karabin','bieg'),('seki','pistolet','bieg'),('seki','palka','bieg'),('seki','ostrze','bieg'),('seki','ostrze','kuca'),('gang','pistolet','kuca'),('pol','karabin','kuca')]:
        out[f'{f}-{b}-{st}']=one(f,b,st,names=(f=='seki' and b=='pistolet' and st=='stoi'))
    for n,q in out.items(): q['body']=DL[n.split('-')[1]]
    json.dump(out,open('slad0.json','w'))
