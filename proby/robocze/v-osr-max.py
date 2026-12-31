import re,sys
for f in sys.argv[1:]:
    d={}
    for l in open(f):
        m=re.match(r'(full|dawny) (\w+) (\d+) (.*?): hips ([\d.]+) head ([\d.]+)',l)
        if not m: continue
        n=re.sub(r'@[\d.]+','@',m[4]); n=re.sub(r'after [\d.]+s','after',n); n=re.sub(r'in to [\d.]+','in to',n); n=re.sub(r'out [\d.]+s','out',n)
        k=(n,m[3]); v=(float(m[6]),m[1]+' '+m[2]+' '+m[4],float(m[5])); d[k]=max(d.get(k,(0,)),v)
    print('==',f.split('/')[-1]); 
    for k in sorted(d): print(k[1],k[0],'glowa',d[k][0],'|',d[k][1])
