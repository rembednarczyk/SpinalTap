import re,sys
for l in open(sys.argv[1]).read().split('\n')[1:]:
    if not l: continue
    f=l.split('|'); b=[int(x) for x in re.findall(r'([+-]\d+)@',f[4])]; j=[int(x) for x in re.findall(r'(\d+)@',f[5])];s=[float(x) for x in re.findall(r'\((.*?)\)',f[3])[0].split()]
    if min(b)<-1 or j[0]>14 or j[1]>18 or max(s)>.06: print(l[:27],'|'.join(f[3:7]))
