import json,sys
for n in sys.argv[1:]:
  print(n)
  for l in open(f'/tmp/claude-0/s/999399459739/scratchpad/radiowoz/{n}.jsonl'):
    d=json.loads(l); print(*[f"{k}={d.get(k)}" for k in ('seed','kind','at','t','arrived','stood','where','aside','left','endLat','mid','hits','J','bodyless','through','wreckGone')])
