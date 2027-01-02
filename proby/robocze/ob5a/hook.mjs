import {registerHooks} from "node:module";
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url.endsWith("/film/shots.ts")){let s=r.source.toString();s+=`\n(CROUCH_SHOTS as Shot[])[0] = { take: "kucki-osiem", name: "skok", from: 3.9, seconds: 0.1, slow: 2, camera: whole([0.5, 1.6, -3.0], [0, 0.75, 0]) };\n`;return {...r,source:s};}return r;}});
