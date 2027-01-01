import json,glob,re,os,collections
base='/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f'
ROOT='19eJMIvwtfzkuniHPTWJoTWVk4B0wn6eW'
# find own transcript: the jsonl that runs this script
cands=[p for p in glob.glob(base+'/subagents/**/*.jsonl',recursive=True) if 'scratchpad/mapa.py' in open(p).read()]
assert len(cands)==1,cands
uses={};direct={};ctrl={};lastpage={}
for line in open(cands[0]):
    m=json.loads(line).get('message') or {}
    c=m.get('content')
    if not isinstance(c,list):continue
    for b in c:
        if b.get('type')=='tool_use' and b['name']=='mcp__Google_Drive__search_files':
            uses[b['id']]=b['input']['query']
        if b.get('type')=='tool_result' and b['tool_use_id'] in uses:
            t=b['content']
            if isinstance(t,list):t=''.join(x.get('text','') for x in t)
            mm=re.search(r'Full output saved to: (\S+)',t)
            if mm:t=open(mm.group(1)).read()
            j=json.loads(t);q=uses[b['tool_use_id']]
            d=ctrl if 'ancestors' in q else direct
            for f in j.get('files',[]):d[f['id']]=f
            lastpage[q]=bool(j.get('nextPageToken'))
F='application/vnd.google-apps.folder'
folders={f['id']:f['title'] for f in list(direct.values())+list(ctrl.values()) if f['mimeType']==F}
def rows(d):return [f for f in d.values() if f['mimeType']!=F]
out=[{"folder":'' if f['parentId']==ROOT else folders.get(f['parentId'],'?'+f['parentId']),"nazwa":f['title'],"id":f['id'],"bajty":int(f.get('fileSize',0)),"utworzono":f['createdTime']} for f in rows(direct)]
out.sort(key=lambda r:(r['folder'],r['nazwa'],r['utworzono']))
os.makedirs('/root/mixamo',exist_ok=True)
json.dump(out,open('/root/mixamo/mapa-dysku.json','w'),ensure_ascii=False,indent=1)
print('otwarte strony',lastpage)
print('foldery',folders)
print('direct',len(out),'ctrl',len(rows(ctrl)),set(direct)-set(ctrl)-set(),set(ctrl)-set(direct))
print(collections.Counter(r['folder'] for r in out))
c=collections.defaultdict(list)
for r in out:c[(r['folder'],r['nazwa'])].append(r['bajty'])
print('dup w folderze',{k:v for k,v in c.items() if len(v)>1})
n=collections.defaultdict(list)
for r in out:n[r['nazwa']].append(r['folder'])
print('dup miedzy',{k:v for k,v in n.items() if len(set(v))>1})
for r in out:print(r['folder'],'|',r['nazwa'],'|',r['bajty'])
