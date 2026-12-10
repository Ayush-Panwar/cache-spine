#!/usr/bin/env node
// Peels the tower (design/tower, ONE tagged source tree) into one folder per stage and into
// design/final. A stage is the final solution with every later concern's lines removed.
//
//   node design/tools/peel.js
//
// Tags, all inside comments so the tower itself is plain Java:
//   //@file 5            first line of a file: the file exists from stage 5 on
//   code();   //@7       this line exists from stage 7 on
//   code();   //@2-4     this line exists in stages 2, 3 and 4 only (a later stage replaced it)
//   //@6{  ...  //@}     a block of lines with one range; blocks nest
// Each stage is re-indented from its own braces, so wrapping lines in a later `try { }` does not
// touch the wrapped lines.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TOWER = path.join(ROOT, 'tower');
const STAGES = [
  'stage-01-core', 'stage-02-rules', 'stage-03-expiry', 'stage-04-threads', 'stage-05-exits',
  'stage-06-bytes', 'stage-07-loading', 'stage-08-store', 'stage-09-depend', 'stage-10-depevict',
  'stage-11-levels', 'stage-12-wrappers', 'stage-13-assembly', 'stage-14-transact',
  'stage-15-undo', 'stage-16-durable',
];
const LAST = STAGES.length;

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

const range = (a, b) => ({ from: Number(a), to: b === undefined ? LAST : Number(b) });
const inRange = (r, s) => s >= r.from && s <= r.to;

// The lines of one tower file that belong to stage s (null if the file does not exist yet).
function slice(text, s, file) {
  const lines = text.split(/\r?\n/);
  let start = 0;
  const head = /^\/\/@file (\d+)(?:-(\d+))?\s*$/.exec(lines[0]);
  if (head) { if (!inRange(range(head[1], head[2]), s)) return null; start = 1; }
  const open = [];
  const out = [];
  for (let i = start; i < lines.length; i++) {
    const raw = lines[i];
    const t = raw.trim();
    let m;
    if ((m = /^\/\/@(\d+)(?:-(\d+))?\{$/.exec(t))) { open.push(range(m[1], m[2])); continue; }
    if (t === '//@}') {
      if (!open.length) throw new Error(`${file}:${i + 1} closes a block that is not open`);
      open.pop(); continue;
    }
    let line = raw, own = null;
    if ((m = /\s*\/\/@(\d+)(?:-(\d+))?\s*$/.exec(raw))) { own = range(m[1], m[2]); line = raw.slice(0, m.index); }
    if (open.every(r => inRange(r, s)) && (!own || inRange(own, s))) out.push(line.replace(/\s+$/, ''));
  }
  if (open.length) throw new Error(`${file} ends with a block still open`);
  return out;
}

// Code with strings, chars and // comments removed: what the indenter counts braces in.
function bare(line) {
  return line.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/'(?:\\.|[^'\\])'/g, "''").replace(/\/\/.*$/, '').trim();
}

function indent(lines) {
  const out = [];
  let depth = 0, inBlock = false, prev = ';';
  let paren = 0;                 // ( opened and not yet closed
  const bases = [0];             // the paren count at each open {: a lambda's body is not a continuation
  for (const raw of lines) {
    const t = raw.trim();
    if (t === '') { out.push(''); continue; }
    if (inBlock || t.startsWith('/*')) {
      out.push(' '.repeat(4 * depth) + (t.startsWith('*') ? ' ' : '') + t);
      inBlock = !t.includes('*/');
      continue;
    }
    const code = bare(t);
    if (code === '') { out.push(' '.repeat(4 * depth) + t); continue; }
    const closesFirst = code.startsWith('}');
    const complete = /[;{},]$/.test(prev) || prev.startsWith('@') || /^(case .*|default):$/.test(prev);
    const open = paren > bases[bases.length - 1];      // inside ( ) that an earlier line opened
    const cont = (!complete || code.startsWith('.') || open) && !closesFirst;
    const d = Math.max(0, depth - (closesFirst ? 1 : 0)) + (cont ? 2 : 0);
    out.push(' '.repeat(4 * d) + t);
    for (const ch of code) {
      if (ch === '(') paren++;
      else if (ch === ')') paren--;
      else if (ch === '{') { depth++; bases.push(paren); }
      else if (ch === '}') { depth--; if (bases.length > 1) bases.pop(); }
    }
    prev = code;
  }
  return out;
}

// One blank line at most; none straight after "{" or straight before "}".
function tidy(lines) {
  const out = [];
  for (const line of lines) {
    const blank = line.trim() === '';
    const last = out.length ? out[out.length - 1].trim() : '{';
    if (blank && (last === '' || last.endsWith('{'))) continue;
    if (line.trim().startsWith('}') && last === '') out.pop();
    out.push(line);
  }
  while (out.length && out[out.length - 1].trim() === '') out.pop();
  return out;
}

function emit(dir, s) {
  let files = 0, total = 0;
  for (const file of walk(TOWER)) {
    const rel = path.relative(TOWER, file);
    let lines = slice(fs.readFileSync(file, 'utf8'), s, rel);
    if (lines === null) continue;
    if (rel.endsWith('.java')) lines = tidy(indent(lines));
    if (!lines.some(l => l.trim() !== '')) continue;
    const dest = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, lines.join('\n') + '\n');
    files++; total += lines.length;
  }
  return { files, total };
}

// Only what this tool wrote is cleared: sources. Recorded runs (lab/entries) and out/ stay.
function clearSources(dir) {
  if (!fs.existsSync(dir)) return;
  for (const f of walk(dir)) {
    const rel = path.relative(dir, f).split(path.sep);
    if (rel[0] === 'out' || (rel[0] === 'lab' && rel[1] === 'entries')) continue;
    if (f.endsWith('.java')) fs.unlinkSync(f);
  }
}

for (let s = 1; s <= LAST; s++) {
  const dir = path.join(ROOT, 'stages', STAGES[s - 1]);
  clearSources(dir);
  const { files, total } = emit(dir, s);
  console.log(`${STAGES[s - 1]}  ${String(files).padStart(3)} files  ${String(total).padStart(5)} lines`);
}
const fin = path.join(ROOT, 'final');
clearSources(fin);
const f = emit(fin, LAST);
console.log(`final          ${String(f.files).padStart(3)} files  ${String(f.total).padStart(5)} lines`);
