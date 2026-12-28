const run = async (root, files) => { const { selectRelated } = await import(root + "/tools/test-related/src/select.ts"); const o = {}; for (const f of files) o[f] = selectRelated(root, [f]); return o; };
const S = "packages/sim/src/systems/";
const files = [S+"traffic-drive.ts", S+"traffic-wrecks.ts", S+"traffic-aside.ts", S+"traffic-state.ts", S+"police-system.ts", S+"projectile-system.ts", S+"interaction-system.ts", "packages/sim/src/loop/fixed-step-loop.ts", "packages/app/src/game-frame.ts", "packages/engine/src/audio/soundscape-clock.ts", "packages/engine/src/renderer/drones/drone-slots.ts", "packages/ui/src/hud/toasts.tsx", "packages/persistence/src/migrations.ts", "packages/core/src/domain/quests.ts"];
import { existsSync, writeFileSync } from "node:fs";
const root = process.argv[2]; const o = await run(root, files.filter((f) => existsSync(root + "/" + f)));
writeFileSync(process.argv[3], JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.chosen]))));
