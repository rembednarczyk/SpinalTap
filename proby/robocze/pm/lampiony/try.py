import json
L="/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/";K=json.load(open(L+'pochyl.json'))['kadry'];J=json.load(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/k.json'));K.update(J);K.update({k:v for k,v in json.load(open(L+'noc.json'))['kadry'].items() if k not in K})
E='look=full,elewacje&crowd=off&traffic=off'
def w(n,ks,par='weather=rain&'+E,h=22): json.dump({'wspolne':{'parametry':par,'godzina':h},'kadry':K,'zdjecia':[{'kadry':ks}]},open(L+n,'w'))
w('try.json',['tppW14','tppE18','t14']);w('try2.json',['t22','tppW14'])
w('k-pochyl.json',['t05','t10','t14','t18','t22','t30']);w('k-noc.json',['mural','ceb304','tppE18','tppW14','mural15','ceb'])
w('k-koi.json',['koi','koi22'],'weather=rain&look=full&crowd=off&traffic=off')
w('k-rano.json',['deptak'],'weather=clear&'+E,9);w('k-poludnie.json',['deptak','zach'],'weather=clear&'+E,12)
w('k-low.json',['deptak','t18'],'weather=rain&quality=low&'+E)
