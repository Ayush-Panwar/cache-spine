#!/usr/bin/env node
// overview.js - the whole prep at a glance, computed from the BUILT pages (never the lesson
// source, which is a DSL and undercounts). start.sh prints it so a new session judges the
// prep as a whole — which units teach well, which went thin — instead of copying whichever
// unit happens to be latest. Nothing here is a rule or a floor: it is context, and what a
// unit needs stays the builder's call.
//   node prep/overview.js
'use strict';
const fs = require('fs'), path = require('path');
const P = __dirname;
const units = require('./build/units');
const plan = {};
for (const l of fs.readFileSync(path.join(P, 'plan', 'units.tsv'), 'utf8').split('\n').slice(1)) {
  const c = l.split('\t'); if (c[0]) plan[c[0]] = +c[3];
}
const index = fs.existsSync(path.join(P, 'index.html')) ? fs.readFileSync(path.join(P, 'index.html'), 'utf8') : '';
const count = (h, cls) => (h.match(new RegExp('class="' + cls + '[" ]', 'g')) || []).length;
const KINDS = [['fig', 'drawing'], ['flow', 'flow'], ['tablewrap', 'table'], ['stepper', 'stepper'],
  ['predict', 'predict'], ['check', 'check'], ['run', 'run'], ['filebench', 'code file'], ['drill', 'drill']];

const rows = [];
for (const u of units) {
  const f = path.join(P, u.id + '.html');
  if (!fs.existsSync(f)) continue;
  const h = fs.readFileSync(f, 'utf8');
  const main = (h.split('<main')[1] || h).replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<[^>]+>/g, ' ');
  const words = (main.match(/[A-Za-z’']+/g) || []).length;
  const m = new RegExp('href="' + u.id + '\\.html"[\\s\\S]{0,300}?<span class="cost">(\\d+) min read · (\\d+) min rep').exec(index);
  const c = Object.fromEntries(KINDS.map(([k]) => [k, count(h, k)]));
  rows.push({ id: u.id, title: (u.title || '').slice(0, 38), read: m ? +m[1] : null, rep: m ? +m[2] : null,
    planned: plan[u.id], words, kinds: KINDS.filter(([k]) => c[k] > 0).length, c });
}

const pad = (s, n) => String(s == null ? '-' : s).padStart(n);
console.log('THE WHOLE PREP, measured on the built pages (' + rows.length + ' units). Context, not rules.');
console.log('  unit read/plan  words kinds drawing flow table stepper predict check run  title');
for (const r of rows) {
  console.log('  ' + r.id.padEnd(4) + pad(r.read, 4) + '/' + String(r.planned == null ? '-' : r.planned).padEnd(4)
    + pad(r.words, 7) + pad(r.kinds, 6) + pad(r.c.fig, 8) + pad(r.c.flow, 5) + pad(r.c.tablewrap, 6)
    + pad(r.c.stepper, 8) + pad(r.c.predict, 8) + pad(r.c.check, 6) + pad(r.c.run, 4) + '  ' + r.title);
}
const avg = (xs, k) => xs.length ? (xs.reduce((s, r) => s + (r.c[k] ?? r[k] ?? 0), 0) / xs.length).toFixed(1) : '-';
const first = rows.slice(0, Math.ceil(rows.length / 2)), last = rows.slice(-5);
console.log('  average, first half vs last five: drawings ' + avg(first, 'fig') + ' vs ' + avg(last, 'fig')
  + ', steppers ' + avg(first, 'stepper') + ' vs ' + avg(last, 'stepper') + ', tables ' + avg(first, 'tablewrap')
  + ' vs ' + avg(last, 'tablewrap') + ', checks ' + avg(first, 'check') + ' vs ' + avg(last, 'check')
  + ', words ' + avg(first, 'words') + ' vs ' + avg(last, 'words'));
console.log(`
  How to use this. Before writing, open the one or two units above whose CONTENT is closest
  to yours and whose pages carry the devices yours needs, whichever units those are, not the
  latest by default. The latest units are not the standard: the last five run thinner than
  the first half (see the averages), and copying them copies the thinning. The learner's own
  words (2026-09-20): they learn best from visualisation, diagrams, flows, tables and
  examples, and said the prep was thin on all four. Choose what THIS unit needs; nothing
  above is a quota. What readers found after every check was green, across units: text that
  says something the run does not (an entry called gone that is still held; a poll labelled
  an insert; a stepper whose recording never marks an eviction; stale unit numbers in code
  comments); read your page for that.`);
