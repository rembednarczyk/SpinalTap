import json,re,statistics as st
W='/home/user/SpinalTap/.claude/worktrees/testy/'
rows=[]
for f,t,v in json.load(open('e2e.json')):
  rows.append((max(x[0] for x in v)/1000,st.median(x[0] for x in v)/1000,f,v[-1][3],t,len(v),sum(x[1]!='✓' for x in v)))
rows.sort(reverse=True)
for r in rows[:45]: print(f'{r[0]:.0f}s med {r[1]:.0f}s {r[2]}:{r[3]} n{r[5]} bad{r[6]} {r[4][:90]}')
