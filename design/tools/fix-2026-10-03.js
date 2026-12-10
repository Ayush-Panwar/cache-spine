#!/usr/bin/env node
// One-off, 2026-10-03, after unit one's report: the target's lines were wider than a page's code
// column, three NodeList members arrived a stage early, and stage 1 spoke of "the rule".
// Run once from the prep's root, before wrap-tower.js.
'use strict';
const fs = require('fs');
const T = 'design/tower/';
function patch(file, pairs) {
  let s = fs.readFileSync(T + file, 'utf8');
  for (const [a, b] of pairs) {
    if (!s.includes(a)) throw new Error(file + ' missing: ' + a.slice(0, 70));
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(T + file, s);
}

// Main.java: the requirements and the ledger, within 84 columns
{
  const s = fs.readFileSync(T + 'Main.java', 'utf8');
  const a = s.indexOf('/**'), b = s.indexOf(' */\npublic class Main');
  if (a < 0 || b < 0) throw new Error('Main.java head');
  fs.writeFileSync(T + 'Main.java', s.slice(0, a) + fs.readFileSync('design/tools/main-head.txt', 'utf8') + s.slice(b));
}

// NodeList: the counter, size() and isEmpty() arrive with their first callers (LFU, CLOCK): stage 2
patch('models/NodeList.java', [
  ['    private int size;\n', '    private int size;      //@2\n'],
  ['        head.next = node;\n        size++;\n', '        head.next = node;\n        size++;      //@2\n'],
  ['        node.next = null;\n        size--;\n', '        node.next = null;\n        size--;      //@2\n'],
  ['    public int size() {\n        return size;\n    }\n\n    public boolean isEmpty() {\n        return size == 0;\n    }\n',
    '    //@2{\n    public int size() {\n        return size;\n    }\n\n    public boolean isEmpty() {\n        return size == 0;\n    }\n\n    //@}\n'],
]);

// Stage 1 has a list, not a rule
patch('models/Audit.java', [
  ['    public List<K> order = new ArrayList<>();             // the keys the rule holds, coldest first',
    '    public List<K> order = new ArrayList<>();             // the keys the list holds, coldest first    //@1-1\n' +
    '    public List<K> order = new ArrayList<>();             // the keys the rule holds, coldest first    //@2'],
]);
patch('lab/oracle/Invariants.java', [
  ['        // I1  the map and the rule hold the same keys, each once\n',
    '        // I1  the map and the list hold the same keys, each once      //@1-1\n' +
    '        // I1  the map and the rule hold the same keys, each once      //@2\n'],
  ['            broken.add("I1 the map holds " + a.index + " and the rule holds " + a.order);',
    '            broken.add("I1 the map holds " + a.index + " and the list holds " + a.order);      //@1-1\n' +
    '            broken.add("I1 the map holds " + a.index + " and the rule holds " + a.order);      //@2'],
]);
console.log('fixed');
