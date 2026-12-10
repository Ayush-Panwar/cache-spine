'use strict';
// Counts each card's checks by the way in or out they are about, from the recorded
// runs, and writes runs/grid.txt. Run by run-all.sh after the runs are recorded.
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const CARDS = ['c11-scan', 'c12-count', 'c13-asof', 'c35-nth', 'c36-querykey',
  'c37-subkeys', 'c30-storage'];
const WAYS = ['written', 'replaced', 'evicted', 'expired', 'removed', 'cleared',
  'commit', 'refused', 'threads'];

function tally(card, file, mark) {
  const text = fs.readFileSync(path.join(HERE, card, 'runs', file), 'utf8');
  const row = Object.fromEntries([...WAYS, 'other', 'all'].map(w => [w, 0]));
  for (const line of text.split('\n')) {
    const m = line.match(/^ {2}(ok|WRONG) +\[([a-z ]+)\]/);
    const threw = /^ {2}WRONG {2}it threw/.test(line);
    if (!m && !threw) continue;
    if ((threw ? 'WRONG' : m[1]) !== mark) continue;
    const way = threw ? 'other' : WAYS.includes(m[2]) ? m[2] : 'other';
    row[way]++;
    row.all++;
  }
  return row;
}

const W = w => (w === 'replaced' ? 9 : w === 'other' ? 6 : w === 'all' ? 5 : 8);
const head = 'card ' + [...WAYS, 'other', 'all'].map(w => w.padStart(W(w))).join('');
const line = (card, row) => card.slice(0, 3).padEnd(5)
  + [...WAYS, 'other', 'all'].map(w => String(row[w] || '.').padStart(W(w))).join('');

const out = [];
let refs = 0, refused = 0;
out.push('Checks the reference answer passes, by the way in or out each is about.');
out.push(head);
for (const card of CARDS) {
  out.push(line(card, tally(card, 'reference.txt', 'ok')));
  const text = fs.readFileSync(path.join(HERE, card, 'runs', 'reference.txt'), 'utf8');
  if (/^VERDICT: PASS/m.test(text)) refs++;
}
out.push('');
out.push('Checks the wrong version fails, the same way.');
out.push(head);
for (const card of CARDS) {
  const row = tally(card, 'wrong.txt', 'WRONG');
  out.push(line(card, row));
  if (row.all > 0) refused++;
}
out.push('');
out.push((refs === CARDS.length && refused === CARDS.length ? 'VERDICT: PASS' : 'VERDICT: FAIL')
  + `  references passing every check: ${refs} of ${CARDS.length};`
  + ` wrong versions refused: ${refused} of ${CARDS.length}`);
fs.writeFileSync(path.join(HERE, 'runs', 'grid.txt'), out.join('\n') + '\n');
console.log(out.join('\n'));
