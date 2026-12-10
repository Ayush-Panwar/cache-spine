'use strict';
// Checks the page's asking box without a browser: reads the hidden answers and their
// keys out of prep/u17.html, and puts the questions of the model performance to them
// with the same matching the page uses. Prints which answers each question opens.
//
//   node prep/rounds/u17/lab/u17/ask-check.js
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.resolve(__dirname, '..', '..', '..', '..', 'u17.html'),
  'utf8');
const un = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');
const norm = s => ' ' + String(s).toLowerCase().replace(/[^a-z0-9()]+/g, ' ') + ' ';
const boxes = html.split('<div class="u17-ask"').slice(1).map(chunk => {
  const items = [];
  const re = /<p class="u17-item" hidden data-keys="([^"]*)">([^<]*)<\/p>/g;
  let m;
  while ((m = re.exec(chunk.split('<div class="u17-contract"')[0]))) {
    items.push({ keys: un(m[1]).split('|'), text: un(m[2]) });
  }
  return items;
});
const ASKED = [
  [
    ['How many pages does it keep? Is that fixed when it is created?', [0]],
    ['When it is full and a new page is opened, which one goes?', [1]],
    ['So a visit counts as a look. Does an open of a url that is already kept count'
      + ' too, and does it drop anybody?', [3, 4]],
    ['A visit to a tab that is not in memory: null, or an exception?', [2]],
    ['How fast, and how many tabs? And is this called from one thread?', [0, 6, 7]],
    ['Bad input: a limit of zero, a null url. How will you check me: do you want to'
      + ' see what is kept?', [0, 5, 8]],
    ['What colour should the tabs be?', []],
  ],
  [
    ['Two tabs looked at equally often: which goes? And where does a new tab\'s count'
      + ' start?', [0, 1]],
    ['Do you want the old behaviour gone, or both?', [4]],
    ['Does the page of a tab matter here?', []],
  ],
];
let wrong = 0, put = 0;
ASKED.forEach((list, b) => {
  console.log(b === 0 ? 'the first box: ' + boxes[b].length + ' hidden answers'
    : 'the box at the change: ' + boxes[b].length + ' hidden answers');
  for (const [q, expect] of list) {
    const got = boxes[b].map((it, i) => it.keys.some(key => norm(q).indexOf(key) !== -1)
      ? i : -1).filter(i => i >= 0);
    const ok = JSON.stringify(got) === JSON.stringify(expect);
    put++;
    if (!ok) wrong++;
    console.log((ok ? '  ok   ' : '  NO   ') + 'opens ' + JSON.stringify(got)
      + (ok ? '' : ', expected ' + JSON.stringify(expect)) + '  "' + q.slice(0, 52) + '"');
  }
});
console.log((wrong ? 'VERDICT: FAIL  ' : 'VERDICT: PASS  ') + (put - wrong) + ' of ' + put
  + ' questions open the answers they should, and no others');
