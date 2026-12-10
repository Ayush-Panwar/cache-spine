#!/usr/bin/env node
// Is stage N a subset of stage N+1?  Run after run.sh (it reads each stage's compiled classes).
//
//   node design/tools/reshape.js            the table
//   node design/tools/reshape.js --detail   also every changed line
//
// Two counts per pair of consecutive stages, for the product (models, services, strategies,
// repository; not the entry files and not lab/):
//
//   RESHAPES  read from the compiled classes with `javap -p`: every class, every field (name
//             and type) and every method (name, parameters, return type), private ones included,
//             that the earlier stage has and the later stage does not have in exactly that form.
//             A rename, a move, a changed type or a changed signature each show up as one.
//   CHANGED LINES  read from the source: lines of the earlier stage, ignoring indentation, that
//             are not in the same file of the later stage. These are lines INSIDE methods that a
//             later concern rewrote. Not a reshape; listed so that nothing is hidden.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const STAGES = path.resolve(__dirname, '..', 'stages');
const PRODUCT = ['models', 'services', 'strategies', 'repository'];
const detail = process.argv.includes('--detail');
const stages = fs.readdirSync(STAGES).filter(n => n.startsWith('stage-')).sort();

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// class name -> set of member declarations, as javap prints them
function shape(stage) {
  const out = path.join(STAGES, stage, 'out');
  const classes = [];
  for (const pkg of PRODUCT) {
    for (const f of walk(path.join(out, pkg))) {
      if (!f.endsWith('.class')) continue;
      const name = path.relative(out, f).replace(/\.class$/, '').split(path.sep).join('.');
      if (/\$\d+$/.test(name)) continue;            // anonymous classes: numbered by the compiler
      classes.push(name);
    }
  }
  const text = execFileSync('javap', ['-p', '-cp', out, ...classes], { encoding: 'utf8' });
  const shapes = new Map();
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('Compiled from') || line === '}') continue;
    if (raw.startsWith(' ')) {
      if (/lambda\$|access\$|\$deserializeLambda\$/.test(line)) continue;   // compiler-made
      current.add(line);
    } else {
      current = new Set();
      shapes.set(line.replace(/\s*\{$/, ''), current);
    }
  }
  return shapes;
}

const key = decl => decl.replace(/^.*?\b(class|interface|enum|record)\s+/, '').split(/[\s<(]/)[0];

function sourceLines(stage) {
  const files = new Map();
  for (const pkg of PRODUCT) {
    for (const f of walk(path.join(STAGES, stage, pkg))) {
      if (!f.endsWith('.java')) continue;
      const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/).map(l => l.trim())
        .filter(l => l && !l.startsWith('import ') && !l.startsWith('*') && !l.startsWith('/*') && !l.startsWith('//'));
      files.set(path.relative(path.join(STAGES, stage), f).split(path.sep).join('/'), lines);
    }
  }
  return files;
}

let totalReshapes = 0, totalChanged = 0;
const rows = [];
let prevShape = shape(stages[0]), prevSrc = sourceLines(stages[0]);
for (let i = 1; i < stages.length; i++) {
  const nextShape = shape(stages[i]), nextSrc = sourceLines(stages[i]);
  const reshapes = [];
  const nextByName = new Map([...nextShape.keys()].map(d => [key(d), d]));
  for (const [decl, members] of prevShape) {
    const now = nextByName.get(key(decl));
    if (!now) { reshapes.push(`class gone: ${decl}`); continue; }
    if (now !== decl && !now.startsWith(decl)) reshapes.push(`class declaration: ${decl}  ->  ${now}`);
    for (const m of members) if (!nextShape.get(now).has(m)) reshapes.push(`${key(decl)}: ${m}`);
  }
  const changed = [];
  let newFiles = 0, touched = 0, added = 0;
  for (const [file, lines] of prevSrc) {
    const later = nextSrc.get(file);
    if (!later) { changed.push(`${file}: the file is gone`); continue; }
    const bag = new Map();
    for (const l of later) bag.set(l, (bag.get(l) || 0) + 1);
    let gone = 0;
    for (const l of lines) {
      const n = bag.get(l) || 0;
      if (n > 0) bag.set(l, n - 1); else { changed.push(`${file}: ${l}`); gone++; }
    }
    const extra = later.length - (lines.length - gone);
    if (gone || extra) touched++;
    added += extra;
  }
  for (const [file, lines] of nextSrc) if (!prevSrc.has(file)) { newFiles++; added += lines.length; }
  rows.push({ from: stages[i - 1], to: stages[i], reshapes, changed, newFiles, touched, added });
  totalReshapes += reshapes.length; totalChanged += changed.length;
  prevShape = nextShape; prevSrc = nextSrc;
}

console.log('stage                 new files  files touched  lines added  changed lines  RESHAPES');
for (const r of rows) {
  console.log(`${r.to.padEnd(20)}  ${String(r.newFiles).padStart(9)}  ${String(r.touched).padStart(13)}  ${String(r.added).padStart(11)}  ${String(r.changed.length).padStart(13)}  ${String(r.reshapes.length).padStart(8)}`);
  for (const x of r.reshapes) console.log(`    RESHAPE  ${x}`);
  if (detail) for (const x of r.changed) console.log(`    changed  ${x}`);
}
console.log(`\nRESHAPES over ${rows.length} stage steps: ${totalReshapes}        lines changed inside methods: ${totalChanged}`);
