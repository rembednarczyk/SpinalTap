import json,glob
for w in ['przed','po']:
  for s in ['put','turn','traf','stay']:
    for l in open(f'/tmp/claude-0/s/999399459739/scratchpad/v-rz/{w}-{s}.jsonl'):
      o=json.loads(l)
      if isinstance(o,dict): print(w,{k:(v if k!='crew' else v[-6:]) for k,v in o.items() if k not in('hp','way','set','hits','front')})
