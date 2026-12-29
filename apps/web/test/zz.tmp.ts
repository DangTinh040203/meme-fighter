import { tally } from './arenaPlay.ts';
const [m, n] = process.argv.slice(2); const t = tally(m === 'plain' ? null : (m as 'fine'), 'hard', Number(n)); console.log(m, JSON.stringify(t.win), 'hit', t.hit.toFixed(1), 'turns', t.turns.toFixed(1));
