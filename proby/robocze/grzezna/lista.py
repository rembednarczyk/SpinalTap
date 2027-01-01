import json,sys
A='/tmp/claude-0/s/999399459739/scratchpad/grzezna/out/mars-'
for s in sys.argv[2:]:
  d=json.load(open(f'{A}{sys.argv[1]}-{s}/gz-mars2.json'));print('==',s,d['top'][:2])
  for o in d['out']: print(o['name'],o['call'],o['car'],o['d'],o['koniec'],o['gr'][:2],len(o['gr']))
