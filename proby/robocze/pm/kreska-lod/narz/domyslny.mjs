import { zrodlo } from './zrodlo.mjs'; import { createHash } from 'node:crypto';
const P='/tmp/claude-0/s/999399459739/scratchpad/pm/kreska-lod/przed/packages/engine/src', N='/home/user/SpinalTap/.claude/worktrees/kreska-lod/packages/engine/src';
const pre=(s,D)=>{const st=[],o=[];for(const l of s.split('\n')){const m=/^\s*#(ifdef|ifndef|if|else|endif)\b\s*(.*)$/.exec(l);if(!m){if(st.every(Boolean)&&l.trim())o.push(l.trim());continue;}if(m[1]==='endif')st.pop();else if(m[1]==='else')st[st.length-1]=!st[st.length-1];else st.push(m[1]==='ifdef'?D.has(m[2]):m[1]==='ifndef'?!D.has(m[2]):m[2].split('&&').every(c=>D.has(/defined\((\w+)\)/.exec(c)[1])));}return o;};
const zdania=(l)=>l.join('\n').replace(/\/\*[\s\S]*?\*\//g,'').split(/(?<=[;}])\n(?=\w)/).map(x=>x.replace(/\/\/.*$/gm,'').replace(/\s+/g,' ').trim()).filter(Boolean);
for(const [f,n] of [['npr/line-art.ts','LINE_ART_FRAGMENT'],['npr/contact-shade.ts','CONTACT_BLUR_FRAGMENT']]){const a=(await zrodlo(P,f,[n]))[n],b=(await zrodlo(N,f,[n]))[n];
for(const D of [[],['SHADED'],['WEBGL2'],['WEBGL2','SHADED'],['WEBGL2','SHADED','ENCODED_NORMALS']]){const x=zdania(pre(a,new Set(D))),y=zdania(pre(b,new Set(D)));
console.log(n,D.join('+')||'-','ta sama kolejność',x.join()===y.join(),'te same zdania',[...x].sort().join()===[...y].sort().join(),x.length);}}
