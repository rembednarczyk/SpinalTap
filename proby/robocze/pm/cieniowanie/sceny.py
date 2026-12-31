import json,math
S='/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/'
V={'mori':{'kind':'npc','preset':'ripperdoc','cast':'mori'},'kaito':{'kind':'npc','preset':'fixer','cast':'kaito'},'ume':{'kind':'npc','preset':'civilian','cast':'ume','umbrella':False},
 'przech':{'kind':'npc','preset':'civilian','look':7,'umbrella':False},'ganger':{'kind':'enemy','preset':'ganger','look':3},'policjant':{'kind':'enemy','preset':'corpo','look':5},'kurosawa':{'kind':'npc','preset':'civilian','cast':'kurosawa'}}
ORD=['mori','kaito','seki','ume','przech','ganger','policjant']
def rzad(cx,cz,yaw,sp=0.72,order=ORD):
    # w prawo patrzącego obserwatora stojącego naprzeciw (oni patrzą w stronę yaw)
    dx,dz=math.sin(yaw),math.cos(yaw); rx,rz=-dz,dx   # na lewo postaci = na prawo kadru? kolejność nieważna
    out=[];seki=None;n=len(order)
    for i,k in enumerate(order):
        o=(i-(n-1)/2)*sp; p={'x':round(cx+rx*o,3),'z':round(cz+rz*o,3),'yaw':yaw}
        if k=='seki': seki=p
        else: out.append({**p,'view':V[k]})
    return seki,out
def kam(cx,cz,yaw,d,h=1.45,cel=None,side=0,fov=50,az=0.0):
    a=yaw+az; dx,dz=math.sin(a),math.cos(a); rx,rz=-math.cos(yaw),math.sin(yaw)
    tx,tz=cx+rx*side,cz+rz*side
    return {'oko':{'x':round(tx+dx*d,3),'y':h,'z':round(tz+dz*d,3)},'cel':{'x':round(tx,3),'y':cel if cel is not None else h-0.35,'z':round(tz,3)},'fov':fov}
def par0(p): return p
def ulica(cx,cz,yaw,godz,par):
    s,o=rzad(cx,cz,yaw)
    return {'par':par,'godzina':godz,'scena':{'seki':s,'obsada':o,'pusto':14},'kadry':{
      'm3':kam(cx,cz,yaw,3.2,1.1,0.55,0,52),'m10':kam(cx,cz,yaw,10,1.3,0.7,0,34),
      'm15a':kam(cx,cz,yaw,1.5,1.05,0.98,-1.08,50),'m15b':kam(cx,cz,yaw,1.5,1.05,0.98,1.08,50)}}
E1=math.pi/2
L='look=full,elewacje,postacie&crowd=off&traffic=off'
def klin(par):
    y=-0.5; s,o=rzad(322.3,-66.3,0.0,0.6)
    for p in o: p['y']=y
    s['y']=y
    k={'m3':kam(322.1,-66.3,0.0,3.5,0.95,0.45,0,58),'m15a':kam(322.3,-66.3,0.0,1.5,1.0,0.88,-0.9,46),'m15b':kam(322.3,-66.3,0.0,1.5,1.0,0.88,0.9,46)}
    return {'par':par,'godzina':13,'scena':{'seki':s,'obsada':o,'pusto':14},'kadry':k}
sc={
 'slonce':ulica(349,-83,-E1,13,'weather=clear&'+L),
 'cien':ulica(326,-88.5,E1,13,'weather=clear&'+L),
 'klinika':klin('weather=clear&'+L),
 'noc':ulica(329,-80,E1,22,'weather=rain&'+L),
 'noc2':ulica(322,-77,math.pi,22,'weather=rain&'+L),
}
json.dump({'sceny':sc},open(S+'sceny.json','w'),indent=1)

for k,v in sc.items(): v['par0']=v['par'].split('&look=')[0]+'&crowd=off&traffic=off'
json.dump({'sceny':sc},open(S+'sceny.json','w'),indent=1)
def lista(plik,zad):
    t=open(S+'kadry-ci.szablon.mjs').read().replace('__SCENY__',json.dumps(sc))
    open(S+'kadry-ci.mjs','w').write(t)
    json.dump({'skrypty':[{'nazwa':n,'plik':'kadry-ci.mjs','argumenty':a} for n,a in zad]},open(S+plik,'w'))
F='look=full,elewacje,postacie'
W=[('dzis',''),('nowe','&shading=sheet')]; Q=['high','low']
A='slonce:m15a+m15b+m3+m10,cien:m15a+m15b+m3+m10'; B='klinika:m15a+m15b+m3,noc2:m15a+m15b+m3+m10'
lista('l1.json',[(f'{w}-{q}-{i}',[f'{F}&quality={q}{x}',k,f'{w}-{q}']) for w,x in W for q in Q for i,k in (('a',A),('b',B))])
lista('l1n.json',[(f'nowe-high-{i}',[f'{F}&quality=high&shading=sheet',k,'nowe-high']) for i,k in (('a',A),('b',B))]+[('nowe-low-b',[f'{F}&quality=low&shading=sheet','klinika:m15a,noc2:m15a+m3','nowe-low'])])
lista('l2.json',[(f'{w}-bez-{i}',[f'quality={q}{x}',k,f'{w}-bez-{q}']) for w,x in W for q,i,k in (('high','a','slonce:m3+m15a,cien:m3+m15a'),('high','b','klinika:m3,noc2:m3+m15a+m10'),('low','l','noc2:m3,slonce:m3'))])
