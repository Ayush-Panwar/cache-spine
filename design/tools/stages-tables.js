#!/usr/bin/env node
// Puts the reshape table and the run table of design/RUN.txt into design/STAGES.md: the two
// fenced blocks under "## The rule, and how it is checked" and "## What ran".
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const D = path.resolve(__dirname, '..');
const run = fs.readFileSync(path.join(D, 'RUN.txt'), 'utf8');
const a = run.indexOf('== bash design/tools/run.sh'), b = run.indexOf('== node design/tools/reshape.js');
const runTable = run.slice(a, b).trim();
const reshape = execFileSync('node', [path.join(D, 'tools', 'reshape.js')], { encoding: 'utf8' }).trim();

let s = fs.readFileSync(path.join(D, 'STAGES.md'), 'utf8');
function block(heading, text) {
  const h = s.indexOf(heading);
  const open = s.indexOf('```\n', h), close = s.indexOf('\n```', open + 4);
  if (h < 0 || open < 0 || close < 0) throw new Error('no block under ' + heading);
  s = s.slice(0, open + 4) + text + s.slice(close);
}
block('## The rule, and how it is checked', reshape);
block('## What ran', runTable);
fs.writeFileSync(path.join(D, 'STAGES.md'), s);
