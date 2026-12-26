const m = await import("/home/user/SpinalTap/.claude/worktrees/podglad/tools/zdjecia/src/teksty.ts");
const root="/home/user/SpinalTap/.claude/worktrees/podglad"; const T=()=>performance.now(); let a=T();
const s=m.readSources(root); console.log("źródła",s.stamps.size,s.code.size,(T()-a)|0,"ms"); a=T();
const r=await m.openTextReader(root); const t=await r.read(s); console.log("teksty",t.size,(T()-a)|0,"ms"); a=T();
const t2=await r.read(s); console.log("drugi raz",(T()-a)|0,"ms",[...t].every(([k,v])=>t2.get(k)===v));
for(const [k,v] of t) console.log(k,v.length); await r.close();
