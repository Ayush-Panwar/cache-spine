'use strict';
// Runs every page check over the pages that exist and writes the report.
//   node gates/run.js
//
// WARNINGS ONLY (learner ruling 2026-10-02, START-HERE section 3: no verify and no blocking
// process). A check that finds something prints "WARN <check>: <what>". This program always
// exits 0; nothing here can stop or fail a unit. The unit's session copies what it prints into
// the "Wrong or unsure" list of its report section.

const fs = require('fs');
const path = require('path');
const gates = require('./gates');
const ui = require('./ui-gates');
const units = require('../units');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(__dirname, '..', 'out');

// A check that throws has reported nothing; say what threw, as a warning.
function guard(name, fn, ...args) {
  try {
    return fn(...args);
  } catch (e) {
    return { ok: false, problems: [`${name} could not finish: ${e.message}`] };
  }
}

function pages() {
  const list = [];
  for (const name of ['index', ...units.map(u => u.id), 'terms']) {
    const f = path.join(ROOT, name + '.html');
    if (fs.existsSync(f)) list.push({ id: name, html: fs.readFileSync(f, 'utf8') });
  }
  return list;
}

function meta(page) {
  // read + rep minutes, as the start page states them
  const hub = path.join(ROOT, 'index.html');
  if (!fs.existsSync(hub)) return null;
  const html = fs.readFileSync(hub, 'utf8');
  const u = units.find(x => x.id === page.id);
  if (!u) return null;
  const re = new RegExp(`href="${u.id}\\.html"[\\s\\S]{0,400}?`
    + `<span class="cost">(\\d+) \\+ (\\d+) min</span>`);
  const m = html.match(re);
  return m ? { read: +m[1], rep: +m[2] } : null;
}

function main() {
  const list = pages();
  const results = [];
  const skipOnHub = ['drills', 'retrieval', 'spoken', 'figures', 'stageDiff'];

  for (const [name, fn] of Object.entries(gates.perPage)) {
    const problems = [];
    for (const p of list) {
      if ((p.id === 'terms' || p.id === 'index') && skipOnHub.includes(name)) continue;
      problems.push(...guard(name, fn, p).problems);
    }
    results.push({ name, problems });
  }
  for (const [name, fn] of Object.entries(gates.perPageWithMeta)) {
    const problems = [];
    for (const p of list) problems.push(...guard(name, fn, p, meta(p)).problems);
    results.push({ name, problems });
  }
  for (const [name, fn] of Object.entries(gates.allPages)) {
    results.push({ name, problems: guard(name, fn, list).problems });
  }
  for (const [name, fn] of Object.entries(ui.perPage)) {
    const problems = [];
    for (const p of list) problems.push(...guard(name, fn, p).problems);
    results.push({ name, problems });
  }
  for (const [name, fn] of Object.entries(ui.once)) {
    results.push({ name, problems: guard(name, fn).problems });
  }

  const warned = results.filter(r => r.problems.length);
  const lines = [];
  lines.push(`page checks — ${new Date().toISOString().slice(0, 19)}Z`);
  lines.push(`pages checked: ${list.map(p => p.id).join(', ')}`);
  lines.push('');
  for (const r of results) {
    lines.push(`${r.problems.length ? 'WARN' : 'ok  '}  ${r.name}`);
    for (const p of r.problems) lines.push(`        ${p}`);
  }
  lines.push('');
  lines.push(warned.length
    ? `SUMMARY: ${warned.length} of ${results.length} checks warned (warnings never stop a unit)`
    : `SUMMARY: all ${results.length} checks quiet`);

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exitCode = 0;
}

main();
