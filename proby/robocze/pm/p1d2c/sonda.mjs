import { gra } from '../lib.mjs';
const g = await gra(process.argv[2], 'weather=rain&look=full,postacie&crowd=off&traffic=off', { godzina: 22, w: 320, h: 180 });
try {
  console.log(JSON.stringify(await g.page.evaluate(() => { const s = window.__seki; return { koi: s.place('koi', 6.9, 3.5, 1.5), klin: s.place('clinic', -6.9, 3.4, 2.4), p: s.state().player, props: [...s.session.sim.world.entities].filter((e) => e.view?.kind === 'neon' || e.descriptor?.kind === 'neon').map((e) => [e.position, e.view]).slice(0, 40), keys: Object.keys([...s.session.sim.world.entities][5]) }; })));
} finally { await g.stop(); }
