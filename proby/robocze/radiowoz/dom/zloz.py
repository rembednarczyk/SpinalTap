import json,sys,glob
D='/tmp/claude-0/s/999399459739/scratchpad/radiowoz/'
l,out=sys.argv[1:3]
r=[json.loads(x) for f in sorted(glob.glob(f'{D}dom/{l}/*-[0-9].jsonl')) for x in open(f) if x[0]=='{']
json.dump({'biegi':r,'mijanie':open(f'{D}dom/{l}/by.txt').read().splitlines()},open(D+out,'w'),ensure_ascii=False,indent=0); print(len(r))
