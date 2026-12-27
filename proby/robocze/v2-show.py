import json,sys
for n in sys.argv[1:]:
  print(n)
  for l in open(f'/tmp/claude-0/s/999399459739/scratchpad/{n}.jsonl'):
    d=json.loads(l); print(*[f"{k}={d.get(k)}" for k in ('seed','kind','at','t','arrived','stood','where','aside','left','endLat','mid','hits','J','bodyless','through','wreckGone')], [(h[0],60+h[1],h[2],h[3],h[4]) for h in d.get('list',[])][:3])
