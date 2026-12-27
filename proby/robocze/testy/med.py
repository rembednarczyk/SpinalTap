import sys
exec(open('tab.py').read().split("rows=[]")[0])
for pat in sys.argv[1:]:
  for k,v in unit.items():
    if pat in k and st.median(x[0] for x in v)>1500: print(f"{st.median(x[0] for x in v)/1000:5.1f} max {max(x[0] for x in v)/1000:5.1f} n{len(v)} {k.split('/test/')[1][:165]}")
