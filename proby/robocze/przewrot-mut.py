import subprocess,sys,re
root='/home/user/SpinalTap/.claude/worktrees/przewrot/'
d=root+'packages/engine/src/renderer/clips/'
M=eval(open(sys.argv[1]).read())
tests=sys.argv[2:]
for name,f,a,b in M:
    p=d+f; s=open(p).read()
    if s.count(a)!=1: print(name,'COUNT',s.count(a)); continue
    open(p,'w').write(s.replace(a,b))
    try:
        r=subprocess.run(['/tmp/claude-0/s/999399459739/scratchpad/przewrot-t.sh',*tests],capture_output=True,text=True,env={**__import__('os').environ,'N':'80'}).stdout
    finally: open(p,'w').write(s)
    print(name,'|',' ; '.join(x.strip()[:130] for x in r.split('\n') if re.search(r'AssertionError|^\s+Tests|Error:',x))[:420],flush=True)
