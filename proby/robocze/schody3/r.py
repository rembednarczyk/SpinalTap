import json,sys
r=json.load(open(sys.argv[1]))['runs']
print(len(r),'len',sum(x['len'] for x in r),'bands0',sum(x['bands']==0 for x in r),'deck',sum(x['deck'] for x in r))
for th in (0.01,.02,.05,.1,.2,.3,.5): print(th,sum(x['cross']>th for x in r),round(sum(x['len'] for x in r if x['cross']>th)),'end>',sum(max(x['e0'],x['e1'])>th for x in r))
for x in sorted(r,key=lambda x:-x['cross'])[:70]: print(x['id'],x['a'],x['b'],x['len'],x['w'],x.get('n'),'x',x['cross'],x['e0'],x['e1'],'r',x['rise'],'D' if x['deck'] else '','B' if x['bridge'] else '',x['bands'],x['c'],x['cell'],x['br'])
