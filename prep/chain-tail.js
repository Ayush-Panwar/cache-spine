#!/usr/bin/env node
// chain-tail.js - follow a running Claude Code session's transcript and print it readably, live.
//   node prep/chain-tail.js                 newest transcript in this project
//   node prep/chain-tail.js <file.jsonl>    a specific one
// Prints assistant text, each tool call (name + what it touched), and the first line of each tool
// result. Zero tokens: it only reads the .jsonl the session writes. Ctrl+C to stop; the session
// keeps running.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const DIR = path.join(os.homedir(), '.claude', 'projects', 'D--LLD-trial-cache-spine');
function newest() {
  let best = null;
  for (const f of fs.readdirSync(DIR)) if (f.endsWith('.jsonl')) { const p = path.join(DIR, f), m = fs.statSync(p).mtimeMs; if (!best || m > best.m) best = { p, m }; }
  return best && best.p;
}
const file = process.argv[2] || newest();
if (!file) { console.error('no transcript found'); process.exit(1); }
console.log('following ' + file + '\n');
let pos = 0, buf = '';
const one = s => String(s).replace(/\s+/g, ' ').trim();
const clip = (s, n) => { s = one(s); return s.length > n ? s.slice(0, n) + '…' : s; };
const stamp = t => (t ? new Date(t).toTimeString().slice(0, 8) : '        ');
function show(o) {
  const m = o.message; if (!m || !Array.isArray(m.content)) return;
  if (o.type === 'assistant') for (const c of m.content) {
    if (c.type === 'text' && c.text.trim()) console.log(stamp(o.timestamp) + ' » ' + clip(c.text, 400));
    if (c.type === 'tool_use') {
      const i = c.input || {}, what = i.command || i.file_path || i.pattern || i.query || i.skill || i.prompt || JSON.stringify(i);
      console.log(stamp(o.timestamp) + ' → ' + c.name + ': ' + clip(what, 140));
    }
  }
  if (o.type === 'user') for (const c of m.content) if (c.type === 'tool_result') {
    const t = typeof c.content === 'string' ? c.content : (c.content || []).map(x => x.text || '').join(' ');
    console.log(stamp(o.timestamp) + ' ← ' + clip(t, 160));
  }
}
function pump() {
  let size; try { size = fs.statSync(file).size; } catch { return; }
  if (size <= pos) return;
  const fd = fs.openSync(file, 'r'), b = Buffer.alloc(size - pos);
  fs.readSync(fd, b, 0, b.length, pos); fs.closeSync(fd); pos = size;
  buf += b.toString('utf8');
  const lines = buf.split('\n'); buf = lines.pop();
  for (const l of lines) { if (!l.trim()) continue; let o; try { o = JSON.parse(l); } catch { continue; } show(o); }
}
pump(); setInterval(pump, 2000);
