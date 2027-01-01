import re,sys
for l in open(sys.argv[1]):
  if l[0]=='#': print(l.strip()); continue
  m=re.search(r'^(\S+ \S+) dense (\S+) \| bron (\S+) wl (\S+) \| pal (\S+) \| ostrze (\S+) \| kab (\S+).*tr (\d+).*nisko (.*)',l)
  if m: print('  ',m[1],m[2],'| bron',m[3].replace('null','-'),'wl',m[4],'| ost',m[6].replace('null','-'),'|',m[9][:60])
  else: print(l[:200])
