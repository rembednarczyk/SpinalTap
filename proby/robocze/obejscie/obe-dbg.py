import sys
# wstawia/usuwa slad w round-cars.ts (tylko do pomiaru)
p='/home/user/SpinalTap/.claude/worktrees/obejscie/packages/sim/src/systems/ai/round-cars.ts'
s=open(p).read(); M=' /*DBG*/'
s='\n'.join(l for l in s.split('\n') if M not in l)
s=s.replace('export const roundCars0','export const roundCars')
if sys.argv[1]=='on':
  s=s.replace('const nearest = Math.min(','(globalThis as any).DBG?.push({ cars: cars.length, x: [inCar, corners.length].join(), mouths: gap?.mouths.length, ways: ways.length, shut });'+M+'\n  const nearest = Math.min(',1)
open(p,'w').write(s)
