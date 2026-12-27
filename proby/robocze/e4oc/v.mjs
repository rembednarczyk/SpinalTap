import {createRequire} from 'module';import fs from 'fs';
const r=createRequire('/home/user/SpinalTap/.claude/worktrees/mori-cialo/package.json');let pw;for(const n of ['playwright','@playwright/test','playwright-core']){try{pw=r(n);break}catch{}}
if(!pw){const r2=createRequire('/home/user/SpinalTap/.claude/worktrees/mori-cialo/e2e/x.js');pw=r2('@playwright/test')}
const b=await pw.chromium.launch();const p=await b.newPage({viewport:{width:1800,height:1200}});
await p.setContent('<body style="margin:0;background:#bbb">'+fs.readFileSync('/home/user/SpinalTap/.claude/worktrees/mori-cialo/tools/blender/characters/chars/mori/views.svg','utf8').replace('width="6000" height="4000"','width="1800" height="1200"'));
await p.screenshot({path:'v.png'});await b.close();
