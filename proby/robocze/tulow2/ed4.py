sub('../../app/src/boot-params.ts',[
('  /** `?tulow=klip|ugin`: a trial (G-2110), Seki, Hana and Kurosawa walk and run with the torso and the arms of the gait\'s clips; `ugin`: and the clothes give way under the arm. */\n  readonly body: "klip" | "ugin" | null;\n',
 '  /** False with `?ubranie=sztywne`: no clothes give way under an arm, for a while, to measure on a phone or a computer what that costs (G-2110). */\n  readonly clothGives: boolean;\n'),
('    body: oneOf(["klip", "ugin"], params.get("tulow")),\n','    clothGives: params.get("ubranie") !== "sztywne",\n'),
])
sub('../../app/test/boot-params.test.ts',[("  body: null,\n","  clothGives: true,\n")])
import subprocess
open('../../app/src/game-renderer.ts','w').write(subprocess.check_output(['git','show','24c64a6d4:packages/app/src/game-renderer.ts'],text=True))
sub('../../app/src/game-renderer.ts',[
('"city" | "cover" | "look" | "crowdTrial">','"city" | "cover" | "look" | "crowdTrial"> & Partial<Pick<BootParams, "clothGives">>'),
('  ...tryOuts(boot),\n','  ...tryOuts(boot),\n  ...(boot.clothGives === false ? { clothGives: false } : {}),\n'),
])
