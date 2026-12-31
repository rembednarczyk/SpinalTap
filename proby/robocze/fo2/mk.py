import json
S='/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/lista-ci.json'
F='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'
l=json.load(open(S)); k=json.load(open(F+'oc/k.json')); l['kadry'].update(k)
def w(n,z,par=None,g=22):
    d=dict(l); d['wspolne']=dict(l['wspolne'],godzina=g); d['zdjecia']=z
    if par: d['wspolne']['parametry']=par
    json.dump(d,open(F+'fo2/'+n,'w'))
w('n1.json',[{'kadry':['mega','klinika','siec','obr','portal','prog']}])
w('f1.json',[{'kadry':['zdobienia','prog','setka','klinika']}],'weather=rain&quality=high&look=full')
w('n2.json',[{'kadry':['klinika','zdobienia','siec','buks']}])
w('d1.json',[{'kadry':['zdobienia','ulica-wsch']}],'weather=clear&quality=high&look=full,elewacje',13)
c=dict(l); c['zdjecia']=l['zdjecia'][:1]
c['zdjecia']=[{'kadry':l['zdjecia'][0]['kadry']+['siec','obr','setka','buks']}]+l['zdjecia'][1:]+[{'nazwa':'full-prog','kadr':'prog','parametry':'weather=rain&quality=high&look=full'}]
json.dump(c,open(F+'fo2/ci.json','w'))
