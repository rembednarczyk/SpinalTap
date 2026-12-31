import json
S='/tmp/claude-0/s/999399459739/scratchpad/schody3/'
a=json.load(open(S+'konce-przed/konce-przed.json'))['out'];b=json.load(open(S+'konce-po/konce-po.json'))['out']
print(len(a),'przed>.08',sum(x['n']>.08 for x in a),'po>.08',sum(x['n']>.08 for x in b),'nowe',sum(y['n']>.08 and x['n']<=.08 for x,y in zip(a,b)))
for x,y in sorted(zip(a,b),key=lambda p:p[0]['n']-p[1]['n'])[:26]: print(y,'przed',x['n'])
