import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const { readFileSync } = await import('node:fs'); await p.setContent('<body style="margin:0;background:#c9ccd2"><style>svg{width:1500px;height:1000px;display:block}</style>' + readFileSync(process.argv[2], 'utf8')); await p.screenshot({ path: process.argv[3] }); await b.close();
