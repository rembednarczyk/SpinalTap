import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
h=json.load(open(S+'v-e7-head-carry.json'));m=json.load(open(S+'v-e7-main-carry.json'))
for c in ['kaito','hana','mei','ganger','ume']:
  for a in ['carry_bag','carry_box',None]:
    H=[r for r in h if r[0]==c and r[1]==a];M=[r for r in m if r[0]==c and r[1]==a]
    f=lambda R,x,y:' '.join('%4.0f'%(r[3]*1000) for r in R[x:y:3])
    print(c,a);print('  H idzie',f(H,0,60));print('  M idzie',f(M,0,60));print('  H staje',f(H,60,100));print('  M staje',f(M,60,100))
h=json.load(open(S+'v-e7-head-cross.json'));m=json.load(open(S+'v-e7-main-cross.json'))
for a,b in zip(h,m):
    ks=[k for k in range(5) if a['jumps'][k]>b['jumps'][k]+.01 and a['jumps'][k]>.03]
    if ks: print(a['cast'],a['a'],a['b'],round(a['dt'],3),['%.3f@%d (main %.3f@%d) k%d'%(a['jumps'][k],a['when'][k],b['jumps'][k],b['when'][k],k) for k in ks])
