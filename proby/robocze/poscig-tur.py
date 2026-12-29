import json,sys
f,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); n=int(sys.argv[4])
for i,l in enumerate(open(f)):
    if not a<=i<=b: continue
    d=json.loads(l); m=d.get('message',{}); c=m.get('content') if isinstance(m,dict) else None
    if isinstance(c,str): c=[{'type':'text','text':c}]
    for x in c or []:
        print(i,x.get('type'),(x.get('text') or json.dumps(x.get('input',x.get('content','')),ensure_ascii=False))[:n].replace('\\n','\n'))
