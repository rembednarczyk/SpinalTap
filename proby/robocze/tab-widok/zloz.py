import json,re
S='/tmp/claude-0/s/999399459739/scratchpad/'
docs=[]
for l in open('/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f.jsonl'):
    if 'untrusted-document-' not in l or 'Tablica Seki Senshi' not in l: continue
    def walk(o):
        if isinstance(o,dict):
            for v in o.values(): walk(v)
        elif isinstance(o,list):
            for v in o: walk(v)
        elif isinstance(o,str):
            m=re.match(r'\s*<(untrusted-document-[0-9a-f]+)>(.*)</\1>\s*$',o,re.S)
            if m and 'const COLS' in m.group(2): docs.append(m.group(2))
    walk(json.loads(l))
full=[d for d in docs if '<!doctype' in d][-1]; part=[d for d in docs if '<!doctype' not in d][-1]
i=full.index('<script>\n{'); j=part.index('<script>\n{')
head=full[:i]
head=head.replace('.card.k-glitch{','.card.k-view{border-left-color:var(--claret)}.card.k-glitch{',1).replace('aria-pressed="false">PR</button>','aria-pressed="false">PR</button>\n  <button class="chip" data-kind="view" aria-pressed="false">Do obejrzenia</button>')
html=head+part[j:]
if '</script>' not in html: html+='}\n</script>\n</body></html>'
import glob
packs=[json.load(open(p)) for p in sorted(glob.glob('/root/.claude/tablica/out/[agpvwz]*.json'))]
meta=json.load(open('/root/.claude/tablica/out/meta-board.json'))
stub='<script>const P=%s,M=%s;window.claude={use:async()=>({collection:n=>({onSnapshot:f=>f({docs:n==="packs"?P.map((p,i)=>({id:""+i,data:()=>p})):[]})}),doc:()=>({onSnapshot:f=>f({exists:true,data:()=>M})})})}</script>'%tuple(json.dumps(x,ensure_ascii=False).replace('<','\\u003c') for x in (packs,meta))
open('t.html','w').write(html.replace('<script>\n{',stub+'<script>\n{',1))
