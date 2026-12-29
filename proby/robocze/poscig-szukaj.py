import json,sys,re
f,pat=sys.argv[1],sys.argv[2]
n=int(sys.argv[3]) if len(sys.argv)>3 else 300
for i,l in enumerate(open(f)):
    try:d=json.loads(l)
    except: continue
    m=d.get('message',{})
    c=m.get('content') if isinstance(m,dict) else None
    if isinstance(c,str): c=[{'type':'text','text':c}]
    for b in c or []:
        t=b.get('text') or json.dumps(b.get('input',b.get('content','')),ensure_ascii=False)
        for k in re.finditer(pat,t):
            print(i,b.get('type'),t[max(0,k.start()-n):k.end()+n].replace('\n',' | ')); print('--'); break
