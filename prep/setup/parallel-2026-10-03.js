#!/usr/bin/env node
// One-off, 2026-10-03: make the shared scripts safe for units built at the same time
// (prep/chain-par.js; learner ruling "i want 4 chain at the same time"). Run once from the prep root.
'use strict';
const fs = require('fs');
function patch(file, pairs) {
  let s = fs.readFileSync(file, 'utf8');
  for (const [a, b] of pairs) {
    if (!s.includes(a)) throw new Error(file + ' missing: ' + a.slice(0, 70));
    s = s.split(a).join(b);
  }
  fs.writeFileSync(file, s);
}

// stage.sh: the stage before, and stage 1, are read from design/stages (T10), not from the
// stages other sessions may still be building.
patch('prep/stage.sh', [
  ["prev=$(ls -d stage-*/ 2>/dev/null | tr -d '/' | sort | awk -v s=\"$s\" '$0==s{print p} {p=$0}')\nfirst=$(ls -d stage-*/ 2>/dev/null | tr -d '/' | sort | head -1)",
    "# The stage before, and stage 1, come from the fixed destination (CORRECTIONS T10): their recorded\n" +
    "# outputs in design/stages/<stage>/lab/entries. So a unit built in parallel never reads a stage\n" +
    "# another session is still building.\n" +
    "R=../../../../design/stages\n" +
    "prev=$(ls -d ../../../design/stages/stage-*/ 2>/dev/null | xargs -n1 basename | sort | awk -v s=\"$s\" '$0==s{print p} {p=$0}')\n" +
    "first=$(ls -d ../../../design/stages/stage-*/ 2>/dev/null | xargs -n1 basename | sort | head -1)"],
  ['"../$first/$E/Main.txt"', '"$R/$first/$E/Main.txt"'],
  ['"../$prev/$E"', '"$R/$prev/$E"'],
  ['for old in ../$prev/$E/*Main.txt; do', 'for old in $R/$prev/$E/*Main.txt; do'],
]);

// unit.sh and look.sh: one page build or look pass at a time. A short wait on a lock directory;
// after two minutes it goes on anyway and says so (nothing may block a unit for long).
const LOCK = [
  '# One page build at a time: several units may be built at once (prep/chain-par.js). The lock is',
  '# a directory; it is waited on for two minutes at most, then the build goes on and says so.',
  'LOCKDIR="$(cd "$(dirname "$0")" && pwd)/.page-lock"',
  'for _ in $(seq 1 120); do mkdir "$LOCKDIR" 2>/dev/null && { LOCKED=1; break; }; [ "${SAID:-}" ] || { echo "  (waiting for another unit\'s page build to finish)"; SAID=1; }; sleep 1; done',
  '[ "${LOCKED:-}" ] || echo "  WARN lock: waited two minutes for another page build; going on without the lock"',
  'trap \'[ "${LOCKED:-}" ] && rmdir "$LOCKDIR" 2>/dev/null\' EXIT',
  ''].join('\n');
patch('prep/unit.sh', [['set -u\ncd "$(dirname "$0")" || exit 1\n', 'set -u\ncd "$(dirname "$0")" || exit 1\n' + LOCK]]);
patch('prep/look.sh', [
  ['set -u\ncd "$(dirname "$0")/.." || exit 1\n', 'set -u\ncd "$(dirname "$0")/.." || exit 1\n' + LOCK.replace('LOCKDIR="$(cd "$(dirname "$0")" && pwd)/.page-lock"', 'LOCKDIR="$(pwd)/prep/.page-lock"')],
  ["trap 'kill $SERVER 2>/dev/null' EXIT", "trap 'kill $SERVER 2>/dev/null; [ \"${LOCKED:-}\" ] && rmdir \"$LOCKDIR\" 2>/dev/null' EXIT"],
]);

// start.sh: in parallel mode the report goes to its own file and no handoff is advanced.
patch('prep/start.sh', [
  ['echo "THE REPORT — append to prep/REPORT.md a section headed exactly:  ## Unit <number in words>"',
    'if [ "${SPINE_PARALLEL:-}" = 1 ]; then\n' +
    '  echo "PARALLEL MODE — other units are being built at the same time (prep/chain-par.js)"\n' +
    '  line\n' +
    '  echo "  Your report goes to prep/reports/$u.md, headed  ## Unit <number in words>  (not prep/REPORT.md)."\n' +
    '  echo "  Do NOT edit prep/REPORT.md, prep/plan/units.tsv, STATUS.md or NEXT-SESSION.md, and advance no"\n' +
    '  echo "  handoff: the session that started the chains merges them. Start from design/stages/<previous>,"\n' +
    '  echo "  never from prep/code/stages/<previous>. Your prompt has the rest; where this script says"\n' +
    '  echo "  otherwise below, the prompt wins."\n' +
    '  line\n' +
    'fi\n' +
    'echo "THE REPORT — append to prep/REPORT.md a section headed exactly:  ## Unit <number in words>"'],
]);
console.log('parallel mode set up');
