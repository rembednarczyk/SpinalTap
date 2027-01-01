import sys,re
t=re.sub(r'\s+',' ',open(sys.argv[1]).read())
for p in sys.argv[2:]:
  for m in list(re.finditer(p,t))[:5]: print('##',p,':',t[max(0,m.start()-300):m.end()+500],'\n')
