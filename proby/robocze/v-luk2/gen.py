import json,sys,os
S='/tmp/claude-0/s/999399459739/scratchpad'; V=S+'/v-luk2'
# gen.py <wt> <seria.json>: [[src,nazwa,{env}],...]; każda dla main i gałęzi
wt=sys.argv[1]; out=[]
for src,name,env in json.load(open(sys.argv[2])):
  for m in env.pop('_warianty',['g','m']):
    e=dict(env,WYNIK=f'{V}/{name}-{m}.txt'); 
    if m=='m': e['MAIN']='1'
    t=open(f'{V}/{src}.test.ts' if os.path.exists(f'{V}/{src}.test.ts') else f'{S}/luk2/{src}.test.ts').read().replace('process.env','('+json.dumps(e)+' as any)')
    p=f'packages/sim/test/zz-vl-{name}-{m}.test.ts'; open(f'{wt}/{p}','w').write(t); out.append(p)
print(' '.join(out))
