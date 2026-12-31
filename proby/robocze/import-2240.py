R='/home/user/SpinalTap/.claude/worktrees/oslona-ruch/packages/engine/src/renderer/'
def ed(p,*rs):
    t=open(R+p).read()
    for a,b in rs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(R+p,'w').write(t)
ed('character-views.ts',('import { leaveLandingRoll } from "./clips/air-clips";\nimport { stepRoll } from "./clips/roll-clips";\n','import { stepRolls } from "./clips/air-clips";\n'),
('      leaveLandingRoll(v.rig, t.air);\n      const under = stepRoll(v.rig, t.moves?.roll ?? null, t.crouch ?? 0);\n','      const under = stepRolls(v.rig, t.air, t.moves?.roll ?? null, t.crouch ?? 0);\n'))
ed('clips/air-clips.ts',('import { ROLL_OVER, ROLL_TIME, ROLL_UP, rollWeight } from "./roll-clips";','import { ROLL_OVER, ROLL_TIME, ROLL_UP, rollWeight, stepRoll } from "./roll-clips";'),
('export const leaveLandingRoll =','const leaveLandingRoll ='),
('/**\n * This frame\'s jump, fall or hard landing for the figure','/** The landing\'s roll and the dodge\'s (`stepRoll`) before the frame is posed; returns the crouch to pose it with. */\nexport const stepRolls = (rig: CharacterRig, air: number | undefined, roll: number | null, crouch: number): number => {\n  leaveLandingRoll(rig, air);\n  return stepRoll(rig, roll, crouch);\n};\n\n/**\n * This frame\'s jump, fall or hard landing for the figure'))
