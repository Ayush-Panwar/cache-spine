'use strict';
// One reader for everything the pages show that lives on disk: a source file inside a
// stage folder, a recorded run, a recording, and a stage's recorded diff.
//
// Nothing is read from version control. A stage is a FOLDER, so "open stage 4 and read
// its cache" is a path, not a command.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');          // prep/
const CODE = path.join(ROOT, 'code');
const STAGES = path.join(CODE, 'stages');

const norm = s => s.replace(/\r\n/g, '\n');

/** The full text of a file inside a stage folder. `file` is relative to the stage root. */
function readSource(stage, file) {
  return norm(fs.readFileSync(path.join(STAGES, stage, file), 'utf8'));
}

function exists(stage, file) {
  return fs.existsSync(path.join(STAGES, stage, file));
}

/** A recorded run or recording. `file` is relative to the stage root, so it names its lab. */
function readRun(stage, file) {
  return norm(fs.readFileSync(path.join(STAGES, stage, file), 'utf8'));
}

function runExists(stage, file) {
  return fs.existsSync(path.join(STAGES, stage, file));
}

/** The stage's recorded diff against the stage before it. */
function readDiff(stage) {
  const p = path.join(STAGES, stage, 'DIFF.json');
  if (!fs.existsSync(p)) {
    throw new Error(`no recorded diff for ${stage} — run: node code/record-diff.js`);
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function stageList() {
  return fs.readdirSync(STAGES)
    .filter(d => /^stage-\d\d-/.test(d))
    .sort();
}

module.exports = { readSource, exists, readRun, runExists, readDiff, stageList,
  ROOT, CODE, STAGES };
