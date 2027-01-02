import sys; sys.path.insert(0,'..'); import os; os.chdir('/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony')
import json,re,math,numpy as np
exec(open('proj.py').read().split("if __name__")[0])
K=json.load(open('k-noc.json'))['kadry']
def line(s): v=[None if t.strip()=='null' else float(t) for t in s.split(',')]; return v
T2=open('/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/src/renderer/mapcity/lantern-lines.ts').read()
L=[line(m) for m in re.findall(r'^    \[([-\d., null]+)\],',T2,re.M)]
