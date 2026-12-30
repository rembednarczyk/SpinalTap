import json,glob,re,sys,os
S='/tmp/claude-0/s/999399459739/scratchpad/'
n=z=0;out=[]
for f in glob.glob(S+'*/m[0-9][0-9]*.json')+glob.glob(S+'*/czesc-*/m[0-9][0-9]*.json'):
  try:r=json.load(open(f))
  except Exception:continue
  if 'numTotalTests' not in r: continue
  n+=1
  if r['numFailedTests']==0 and not any(t['status']=='failed' for t in r['testResults']):
    st={}
    for t in r['testResults']:
      for a in t['assertionResults']:st[a['status']]=st.get(a['status'],0)+1
    if st.get('pending') or st.get('skipped') or r['numPassedTests']==0: out.append((f[len(S):],r['numPassedTests'],r['numTotalTests'],r['success'],st))
print(n,len(out))
for o in out[:60]:print(o)
print('--- pending'); 
for o in out:
  if 'pending' in o[4] or o[1]==0: print(o)
