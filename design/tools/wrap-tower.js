#!/usr/bin/env node
// Rewrites the tower so that no line is wider than a page's code column (84 columns).
// A long line becomes several physical lines, each carrying the same tag, so every stage gets the
// same lines whatever its indentation. Safe to run again: a tower already within the limit is
// left as it is.
//
//   node design/tools/wrap-tower.js
'use strict';
const fs = require('fs');
const path = require('path');
const TOWER = path.resolve(__dirname, '..', 'tower');
const LIMIT = 84;
const TAG = /\s*\/\/@(\d+)(?:-(\d+))?\s*$/;

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out); else if (p.endsWith('.java')) out.push(p);
  }
  return out;
}

// Split text at spaces into pieces no longer than `width`.
function flow(text, width) {
  const out = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && (line + ' ' + word).length > width) { out.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) out.push(line);
  return out;
}

// Where does a trailing // comment start, outside strings? -1 if none.
function commentAt(code) {
  let inStr = false, inChr = false;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
    if (inChr) { if (c === '\\') i++; else if (c === "'") inChr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === "'") inChr = true;
    else if (c === '/' && code[i + 1] === '/') return i;
  }
  return -1;
}

// Break points of a line of code: { at, kind } where the text from `at` moves to the next line.
// kind 'str' means the break is inside a string literal, which is closed and reopened with +.
function breaks(code) {
  const out = [];
  let inStr = false, inChr = false, paren = 0, angle = 0, ternary = false;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (inStr) {
      if (c === '\\') { i++; continue; }
      if (c === '"') { inStr = false; continue; }
      if (c === ' ' && code[i + 1] !== '"') out.push({ at: i + 1, kind: 'str' });
      continue;
    }
    if (inChr) { if (c === '\\') i++; else if (c === "'") inChr = false; continue; }
    if (c === '"') { inStr = true; continue; }
    if (c === "'") { inChr = true; continue; }
    if (c === '(') { paren++; if (code[i + 1] !== ')') out.push({ at: i + 1, kind: 'open' }); continue; }
    if (c === ')') { paren--; continue; }
    if (c === '<' && i > 0 && /[\w>]/.test(code[i - 1])) { angle++; continue; }
    if (c === '>' && angle > 0 && code[i - 1] !== '-') { angle--; continue; }
    if (c === ',' && code[i + 1] === ' ' && paren > 0 && angle === 0) out.push({ at: i + 2, kind: 'comma' });
    if (c === '?' && code[i - 1] === ' ' && code[i + 1] === ' ') { ternary = true; out.push({ at: i, kind: 'op' }); }
    if (c === ':' && ternary && code[i - 1] === ' ' && code[i + 1] === ' ') out.push({ at: i, kind: 'op' });
    if (c === ' ' && /^ (\+|&&|\|\|) /.test(code.slice(i, i + 4))) out.push({ at: i + 1, kind: 'op' });
    if (c === '.' && code[i - 1] === ')' && /^\.\w+\(/.test(code.slice(i))) out.push({ at: i, kind: 'dot' });
    if (c === '=' && code[i - 1] === ' ' && code[i + 1] === ' ' && paren === 0) out.push({ at: i + 2, kind: 'assign' });
  }
  return out;
}

function wrapCode(indent, code) {
  const lines = [];
  let pad = indent, rest = code;
  for (let guard = 0; guard < 20 && pad + rest.length > LIMIT; guard++) {
    const room = LIMIT - pad;
    const all = breaks(rest).filter(b => b.at > 12 && b.at < rest.length - 1);
    const fits = b => (b.kind === 'str' ? b.at + 1 : rest.slice(0, b.at).trimEnd().length) <= room;
    const last = kinds => { const f = all.filter(b => kinds.includes(b.kind) && fits(b)); return f.length ? f[f.length - 1] : null; };
    let pick = last(['op', 'dot', 'comma', 'assign']);
    const lastStr = last(['str']);
    if (lastStr && (!pick || lastStr.at - pick.at > 30)) pick = lastStr;
    if (!pick) pick = last(['open']);      // straight after "(": only when nothing better fits
    if (!pick) break;
    if (pick.kind === 'str') {
      lines.push(rest.slice(0, pick.at) + '"');
      rest = '+ "' + rest.slice(pick.at);
    } else {
      lines.push(rest.slice(0, pick.at).trimEnd());
      rest = rest.slice(pick.at).trimStart();
    }
    pad = indent + 8;
  }
  lines.push(rest);
  return lines;
}

let changed = 0, left = 0;
for (const file of walk(TOWER)) {
  const src = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const out = [];
  let inBlock = false;
  for (const raw of src) {
    const m = TAG.exec(raw);
    const tag = m ? '    //@' + m[1] + (m[2] ? '-' + m[2] : '') : '';
    const body = (m ? raw.slice(0, m.index) : raw).replace(/\s+$/, '');
    const t = body.trim();
    const indent = body.length - body.trimStart().length;
    const startsBlock = t.startsWith('/*');
    const isBlockLine = inBlock || startsBlock;
    if (isBlockLine) inBlock = !t.includes('*/');
    if (body.length <= LIMIT || /^\/\/@/.test(t)) { out.push(raw); continue; }
    changed++;
    const emit = lines => { for (const l of lines) out.push(' '.repeat(indent) + l + tag); };
    if (isBlockLine) {
      if (startsBlock && t.endsWith('*/')) {                 // a one-line /** ... */
        const text = t.replace(/^\/\*\*?\s*/, '').replace(/\s*\*\/$/, '');
        emit(['/**', ...flow(text, LIMIT - indent - 3).map(l => ' * ' + l), ' */']);
      } else if (t.startsWith('*')) {
        emit(flow(t.slice(1), LIMIT - indent - 2).map(l => '* ' + l));
      } else out.push(raw);
      continue;
    }
    if (t.startsWith('//')) { emit(flow(t.slice(2), LIMIT - indent - 3).map(l => '// ' + l)); continue; }
    let code = t;
    const c = commentAt(code);
    if (c > 0) {
      emit(flow(code.slice(c + 2), LIMIT - indent - 3).map(l => '// ' + l));
      code = code.slice(0, c).trimEnd();
    }
    // "if (cond) statement;" or "for (...) statement;" that is too long gets its braces
    const pieces = [];
    const head = /^(if|for|while) \(/.exec(code);
    let split = -1;
    if (head && code.endsWith(';')) {
      let depth = 0, inStr = false;
      for (let i = head[0].length - 1; i < code.length; i++) {
        const ch = code[i];
        if (inStr) { if (ch === '\\') i++; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') inStr = true;
        else if (ch === '(') depth++;
        else if (ch === ')' && --depth === 0) { split = i + 1; break; }
      }
    }
    if (split > 0 && code[split] === ' ' && code[split + 1] !== '{') {
      pieces.push([indent, code.slice(0, split) + ' {'], [indent + 4, code.slice(split + 1)], [indent, '}']);
    } else pieces.push([indent, code]);
    for (const [ind, text] of pieces) {
      const lines = wrapCode(ind, text);
      lines.forEach((l, i) => out.push(' '.repeat(ind + (i ? 8 : 0)) + l + tag));
      if (lines.some((l, i) => ind + (i ? 8 : 0) + l.length > LIMIT)) left++;
    }
  }
  fs.writeFileSync(file, out.join('\n'));
}
console.log(`lines rewrapped: ${changed}; still too wide after wrapping: ${left}`);
