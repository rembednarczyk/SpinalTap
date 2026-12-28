import json
f='/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/workflows/wf_b12f5ef1-e10/agent-a21b50de20ee3995e.jsonl'
for l in open(f):
    if 'obraz w pauzie idzie dalej' not in l: continue
    d=json.loads(l)
    for c in (d.get('message',{}).get('content') or []):
        if isinstance(c,dict) and c.get('type')=='tool_use' and 'P=["packages/app/test/pause-still' in c['input'].get('command',''):
            body=c['input']['command'].split("<<'E'\n",1)[1].split("\nE\n",1)[0]
            old='"    this.shapes.settle();\\n    this.searchlight();\\n","    this.shapes.settle();\\n",D)'
            assert old in body
            body=body.replace(old,'"    this.shapes.settle();\\n    this.searchlight();\\n    this.drawnNear","    this.shapes.settle();\\n    this.drawnNear",D)')
            open('/tmp/claude-0/s/999399459739/scratchpad/pauza/mkmut.py','w').write(body); raise SystemExit
