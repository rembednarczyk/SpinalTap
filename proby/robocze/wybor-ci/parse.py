import re,glob,collections,json
runs={l.split('\t')[0]:l.rstrip('\n').split('\t') for l in open('runs.tsv')}
jobs={}
for l in open('jobs.tsv'):
    r,j,n,a=l.rstrip('\n').split('\t'); jobs[j]=(r,n,a)
ansi=re.compile(r'\x1b\[[0-9;]*m')
out=collections.OrderedDict()
for f in sorted(glob.glob('log/*.txt')):
    j=f[4:-4]; r=jobs[j][0]; t=ansi.sub('',open(f,errors='replace').read())
    lines=t.split('\n'); got=0
    for i,l in enumerate(lines):
        m=re.search(r'FAIL\s+(?:\|?\w+\|?\s+)?((?:packages|tools)/\S+\.test\.tsx?)(?:\s*>\s*(.*))?',l)
        if not m: continue
        got+=1
        msg=''
        for k in lines[i+1:i+8]:
            k=re.sub(r'^\S+Z ','',k).strip()
            if re.search(r'Error|Timeout|timed out',k): msg=k[:200];break
        e=out.setdefault((r,m.group(1)),[])
        e.append((m.group(2) or '',msg))
    if not got: print('NONE',j,r,len(t), jobs[j])
res=[]
for (r,f),e in out.items():
    to=all('timed out' in m or 'Timeout' in m for _,m in e)
    res.append(dict(run=r,sha=runs[r][2],branch=runs[r][3],title=runs[r][6],file=f,timeout=to,msgs=e))
json.dump(res,open('fails.json','w'),ensure_ascii=False,indent=1)
print(len(res), 'pairs run×file; timeouts only:',sum(x['timeout'] for x in res), 'runs',len({x['run'] for x in res}))
for x in res: print(x['run'],x['sha'][:7],re.search(r'\(#(\d+)\) on base',x['title']).group(1) if '(#' in x['title'] else '-', 'T' if x['timeout'] else ' ',x['file'],'|',x['msgs'][0][1][:90])
