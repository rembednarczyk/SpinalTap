import json,sys
R='/tmp/claude-0/s/999399459739/scratchpad/reka2/'
on=json.load(open(R+sys.argv[1]));off=json.load(open(R+'out2-1.json'))
for k in on:
  s=[]
  for i,(p,o) in enumerate(zip(on[k],off[k])):
    for h,x in((0,0),(1,1),(0,2),(1,3)):
      d=(p['d'][x]-o['d'][x])*1000
      if p['seg']>=1 and d>4: s.append(f"{p['seg']}.{p['i']}{'LPlp'[x]}+{d:.0f}({p['d'][x]*1000:.0f}) k{p['k']:.2f} low{o['low'][h]*100:.1f}")
  print(k,len(s),s[:14:2],s[-2:])
