import { createRequire } from "node:module";
const R="/home/user/SpinalTap/.claude/worktrees/dzwieki-e1";
const { runnerImport } = await import(createRequire(R+"/package.json").resolve("vite").replace(/index\.cjs$/,"dist/node/index.js"));
await runnerImport(process.argv[2],{root:R,configFile:false,logLevel:"warn"});
