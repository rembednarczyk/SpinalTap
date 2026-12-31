import json,glob,statistics as st
for f in sorted(glob.glob('/tmp/claude-0/s/999399459739/scratchpad/fokna-koszt4/skrypty/*/k3.json')):
  d=json.load(open(f)); a=d['po']
  print(f.split('/')[-2],{k:'med %+.1f%% min %+.1f%%'%(100*(st.median(v)/st.median(a)-1),100*(min(v)/min(a)-1)) for k,v in d.items() if k!='po'},round(st.median(a)))
