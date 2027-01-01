import re,sys,glob,collections
for f in sys.argv[1:]:
  d=collections.OrderedDict()
  for l in open(f):
    m=re.match(r"(seki|ganger|policeman) (true|false) (\d+) (\S+) (\S+) (\S+)$",l.strip())
    if m: d.setdefault(m.group(1,2,3),[]).append((m[5],m[6]))
  print(f.split("dt-")[-1]); [print("  ",*k,"far"," ".join(a for a,b in v),"low",min(float(b) for a,b in v)) for k,v in d.items()]
