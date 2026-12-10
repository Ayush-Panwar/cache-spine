#!/usr/bin/env node
// waves.js - build every remaining unit, four at a time, without stopping (learner ruling
// 2026-10-03: "please dont stop, run chain parallel to speed up the process, dont care about
// memory"). Started as a DETACHED process so that nothing reaps it with the session that started it.
//
//   node prep/waves.js            (normally started detached; output in prep/chain/waves.out)
//
// For each wave: delete the half-built stage folders of a wave that was stopped, run chain-par.js
// on the wave, merge the reports, check each stage against its target, and log one line. A unit
// whose page and report already exist is skipped, so the script can simply be started again.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'prep', 'chain');
const log = s => { const l = '[waves ' + new Date().toISOString().slice(0, 19) + '] ' + s; console.log(l); fs.appendFileSync(path.join(OUT, 'WAVES.md'), '- ' + l + '\n'); };

const WAVES = [
  ['u07', 'u08', 'u09', 'u10'],
  ['u11', 'u12', 'u13', 'u21'],
  ['u22', 'u23', 'u15', 'u16'],
  ['u14', 'u17', 'u18', 'u19'],
  ['u24'],
];
const rows = fs.readFileSync(path.join(ROOT, 'prep', 'plan', 'units.tsv'), 'utf8').replace(/\r/g, '').split('\n').slice(1).filter(Boolean).map(l => l.split('\t'));
const stageOf = u => (rows.find(r => r[0] === u) || [])[2];
const built = u => fs.existsSync(path.join(ROOT, 'prep', u + '.html')) && fs.existsSync(path.join(ROOT, 'prep', 'reports', u + '.md'));

function targetCheck(u) {
  const s = stageOf(u);
  if (!s || s === '-') return u + ': no stage';
  const tgt = path.join(ROOT, 'design', 'stages', s), mine = path.join(ROOT, 'prep', 'code', 'stages', s);
  if (!fs.existsSync(mine)) return u + ': NO STAGE FOLDER';
  const files = [];
  (function walk(d, rel) {
    for (const n of fs.readdirSync(d)) {
      const p = path.join(d, n), r = rel ? rel + '/' + n : n;
      if (fs.statSync(p).isDirectory()) { if (r !== 'out' && r !== 'lab/entries') walk(p, r); } else if (n.endsWith('.java')) files.push(r);
    }
  })(tgt, '');
  const differ = files.filter(f => !fs.existsSync(path.join(mine, f)) || fs.readFileSync(path.join(mine, f), 'utf8') !== fs.readFileSync(path.join(tgt, f), 'utf8'));
  return u + ': ' + (files.length - differ.length) + ' of ' + files.length + ' target files identical' + (differ.length ? ' (differ: ' + differ.join(', ') + ')' : '');
}

log('start; waves: ' + WAVES.map(w => w.join(',')).join(' | '));
for (const wave of WAVES) {
  const todo = wave.filter(u => !built(u));
  if (!todo.length) { log('wave ' + wave.join(',') + ': already built'); continue; }
  for (const u of todo) {                 // a wave that was stopped leaves half-built folders and lessons
    const s = stageOf(u);
    if (s && s !== '-') fs.rmSync(path.join(ROOT, 'prep', 'code', 'stages', s), { recursive: true, force: true });
    fs.rmSync(path.join(ROOT, 'prep', 'build', 'lessons', u + '.js'), { force: true });
    fs.rmSync(path.join(ROOT, 'prep', u + '.html'), { force: true });
  }
  log('wave ' + todo.join(',') + ': starting');
  const r = cp.spawnSync('node', [path.join(__dirname, 'chain-par.js'), '--units', todo.join(','), '--stagger', '60'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  const tail = (r.stdout || '').split('\n').filter(l => /ended|all ended|could not/.test(l));
  for (const l of tail) log('  ' + l.trim());
  const m = cp.spawnSync('node', [path.join(__dirname, 'merge-reports.js')], { cwd: ROOT, encoding: 'utf8' });
  log('  merge: ' + (m.stdout || '').trim().split('\n').pop());
  for (const u of todo) log('  ' + targetCheck(u));
  if (/usage limit|rate limit|limit reached/i.test((r.stdout || '') + (r.stderr || ''))) { log('a usage or rate limit was reported: stopping here; start again later'); break; }
}
log('done');
