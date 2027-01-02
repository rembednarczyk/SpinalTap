import sys
t='/root/.claude/stan-orkiestratora.md';s=open(t).read();k=s.index('- **02.01 ')
open(t,'w').write(s[:k]+sys.argv[1]+"\n"+s[k:])
