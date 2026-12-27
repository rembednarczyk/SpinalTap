import json,glob,subprocess
def at(ref,f):
    r=subprocess.run(['git','show',f'{ref}:{f}'],capture_output=True,text=True); return r.stdout
c={}
for m in glob.glob('docs/mutacje/*.json'):
    for i in json.load(open(m)).get('mutacje',[]):
        f=i['plik']
        for ref in('be2f5344f','HEAD'):
            c.setdefault((ref,f),None)
            if c[(ref,f)] is None: c[(ref,f)]=at(ref,f)
        t=i.get('tekst')
        if t and t in c[('be2f5344f',f)] and t not in c[('HEAD',f)]: print(m,'|',i['nazwa'],'|',f,'|',repr(t),'->',repr(i['zamiana']))
