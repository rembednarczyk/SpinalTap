import re,sys
t=re.sub(r'\x1b\[[0-9;]*m','',open(sys.argv[1]).read())
out=['Złote ślady na gałęzi fix/ludzie-grzezna po rundzie 2 (- w repo, + nowe). Do wpisania ręcznie.','']
n=h=0
for b in re.split(r'\n(?= FAIL )',t):
    m=re.match(r' FAIL +(?:\|shared\|)? *(\S+\.test\.ts) > (.*)',b)
    if not m or 'mismatched' not in b: continue
    L=[l for l in b.split('\n') if re.match(r'^ *[-+] +.*("hash"|"stages"|"steps"|\w)',l) and not re.match(r'^ *[-+] (Expected|Received)',l)]
    n+=1; h+=sum(1 for l in L if re.match(r'^ *\+.*"hash"',l))
    out+=[m.group(2)]+L+['']
open(sys.argv[2],'w').write('\n'.join(out)); print('sladow',n,'nowych hashy',h)
