#!/usr/bin/env node
// chain-par.js - build several units AT THE SAME TIME, one fresh `claude -p` session each.
// Learner ruling 2026-10-03: "i want 4 chain at the same time".
//
//   node prep/chain-par.js --units u03,u04,u05,u06 [--dry-run] [--stagger 60]
//                          [--per-unit-cap 25] [--model claude-opus-5-5] [--effort medium]
//
// Why this is safe now and was not before: every stage's target is fixed in design/stages/ (T10),
// so a unit starts from design/stages/<previous stage> instead of waiting for the unit before it.
// What keeps the sessions out of each other's way:
//   - each session gets its prompt from this file (the shared handoff, NEXT-SESSION.md, is not read
//     and not written), and writes its report to prep/reports/<unit>.md, not to prep/REPORT.md;
//   - nobody edits STATUS.md, NEXT-SESSION.md or prep/plan/units.tsv: merge-reports.js does that
//     after all of them have ended, in study order;
//   - prep/unit.sh and prep/look.sh hold a short lock, so two page builds never overlap;
//   - prep/stage.sh and prep/code/record-diff.js compare a stage with design/stages/<previous>.
// The environment variable SPINE_PARALLEL=1 tells prep/start.sh to print these rules.
// Like chain.js: no verify, every post-check is a warning, it waits for nothing but its own sessions.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');

const A = process.argv.slice(2);
const opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 || i + 1 >= A.length ? d : A[i + 1]; };
const has = n => A.includes('--' + n);
const ROOT = path.resolve(__dirname, '..');
const TRANSCRIPTS = path.join(os.homedir(), '.claude', 'projects', 'D--LLD-trial-cache-spine');
const COST = path.resolve(ROOT, '..', 'cost-tool', 'cost.js');
const OUT = path.join(ROOT, 'prep', 'chain');
const LOG = path.join(OUT, 'CHAIN-LOG.md');
const REPORTS = path.join(ROOT, 'prep', 'reports');
const CFG = {
  units: (opt('units', '') || '').split(',').filter(Boolean), dryRun: has('dry-run'),
  stagger: +opt('stagger', 60), perUnitCap: +opt('per-unit-cap', 25), model: opt('model', 'claude-opus-5-5'),
  effort: opt('effort', 'medium'), permissionMode: opt('permission-mode', 'auto'), maxHours: +opt('max-hours', 4),
  perPct: +opt('per-pct', 23.55), claude: opt('claude', 'claude'),
};
for (const jdk of [process.env.JAVA_HOME, path.join(os.homedir(), '.jdks', 'openjdk-26.0.2.1')].filter(Boolean)) {
  const bin = path.join(jdk, 'bin');
  if (fs.existsSync(path.join(bin, 'javac.exe')) || fs.existsSync(path.join(bin, 'javac'))) {
    process.env.PATH = bin + path.delimiter + process.env.PATH; break;
  }
}
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const word = n => n < 20 ? WORDS[n] : 'twenty' + (n % 10 ? '-' + WORDS[n % 10] : '');
const read = f => fs.readFileSync(f, 'utf8');
const now = () => new Date().toISOString();
const money = x => '$' + x.toFixed(2);
const say = s => { const l = '[par ' + now().slice(11, 19) + '] ' + s; console.log(l); if (!CFG.dryRun) fs.appendFileSync(path.join(OUT, 'console.log'), l + '\n'); };

const rows = read(path.join(ROOT, 'prep', 'plan', 'units.tsv')).replace(/\r/g, '').split('\n').slice(1).filter(Boolean).map(l => l.split('\t'));
const designStages = fs.readdirSync(path.join(ROOT, 'design', 'stages')).filter(n => n.startsWith('stage-')).sort();

function prompt(u) {
  const row = rows.find(r => r[0] === u);
  if (!row) throw new Error(u + ' is not in prep/plan/units.tsv');
  const [, title, stage] = row;
  const n = +u.slice(1), w = word(n);
  if (stage === '-') return promptNoStage(u, title, w);
  const i = designStages.indexOf(stage);
  if (i < 1) throw new Error(u + ': its stage ' + stage + ' has no previous stage in design/stages (unit one is built alone)');
  const prev = designStages[i - 1];
  const others = CFG.units.filter(x => x !== u).join(', ');
  return `Use the lld-prep skill, and only that skill. Run \`bash prep/start.sh ${u}\` first and state the three
hashes it prints in your first message.

Build unit ${w} of the cache spine, and only unit ${w}: "${title}", stage \`${stage}\`.
Other sessions are building ${others} at the same time (parallel mode, learner ruling 2026-10-03).
The rules marked PARALLEL below keep you out of each other's way; follow them exactly.

Read \`BRIEF.md\` whole (it is short), \`CORRECTIONS.md\` T8, T9 and T10, your row (${u}) in \`plan/PLAN.md\`
section 3 or 3b, the \`Main.java\` paragraph at the end of section 7, and in \`design/STAGES.md\` the heading
"### ${stage}". \`start.sh\` prints the rest.

**Where you start (PARALLEL).** The previous stage is \`design/stages/${prev}/\`. Copy its product into
\`prep/code/stages/${stage}/\`: \`Main.java\`, every \`*Main.java\` at its root, \`models/\`, \`services/\`,
\`strategies/\`, \`repository/\` if it has one, and \`lab/oracle/\`. Not its \`out/\` and not its \`lab/entries/\`.
Do NOT read or copy \`prep/code/stages/${prev}/\`: another session may still be building it. By T10 the
two are the same files.

**Where you end (T10).** Your stage must end as \`design/stages/${stage}/\`: read that folder before you
write anything. Those files are the RESULT your page arrives at, byte for byte: the same names, fields,
methods and signatures. You do not improve them and you never edit anything under \`design/\`. If growing
the stage honestly leads somewhere else, say so under "Wrong or unsure". For why each shape is what it is,
read the parts of \`design/DESIGN.md\` about your concern (sections 2 to 4 and 7).

**The page GROWS the stage; it never shows it finished first (T8).** Start from the previous stage as it
stands. For each new piece: a run under \`prep/code/stages/${stage}/lab/${u}/steps/\` (run by
\`lab/${u}/run-all.sh\`) that shows what the current code cannot do, then the ONE piece that serves it,
named at that moment, then the run again. Every name your stage adds must come out of a step that needed
it. The finished files come LAST: a file the stage adds shown whole, a file it changes shown whole with its
changed lines marked from the recorded diff. Then force each interaction in your plan row as a run; one
plausible wrong version run to failure beside the fixed one; the invariants your row adds on the sheet;
a stepper over a real recording with a prediction before each step that matters; the complexity said
before each method; the patterns and principles table (T9). Every recording a page quotes ends in a
VERDICT line and names its program. The reps: a rebuild from the previous stage, and the timed "absorb
it" rep in your row, each with a grader.

**PARALLEL rules.**
- Your report goes in its OWN file, \`prep/reports/${u}.md\`, headed "## Unit ${w}": what was built (files
  added and changed, with the diff's counts), the minutes the page states (read and rep), what
  stage.sh, unit.sh and look.sh printed in their SUMMARY lines, and the list "Wrong or unsure".
- Do NOT edit \`prep/REPORT.md\`, \`prep/plan/units.tsv\`, \`STATUS.md\` or \`NEXT-SESSION.md\`. Do not advance
  any handoff. The session that started the chains merges your report and minutes after all have ended.
- Do not touch another unit's files: its lesson, its page, its stage folder, its lab folder.
- \`prep/unit.sh\` and \`prep/look.sh\` take a short lock so two page builds never overlap; if one says it
  waited for the lock, that is expected. Their output covers every unit's page: report only the
  warnings about YOUR page, and say if another unit's page made the build throw.
- The browser tools are not given to you (four sessions would share one Chrome). The look pass is
  \`look.sh\`, which drives its own headless browser; say so under "Wrong or unsure".

At the end run each once: \`bash prep/stage.sh ${stage}\`, \`bash prep/unit.sh ${u}\`, \`bash prep/look.sh\`
(\`unit.sh\` as often as you like while writing). \`stage.sh\` prints a WARN for every file that differs
from the target: clear each one or report it. It is one main session: never launch an agent. Everything
stays local; publish nothing; no git commit. There is no verify, and write no self-test that plants a
defect in a checker. Nothing you run may run in the background. Then write your report file, and stop.

This session was launched unattended; nobody reads your messages until you stop. It has a hard dollar
cap; if you are many turns into one problem with no progress, write what you found under "Wrong or
unsure", finish the report, and end.`;
}

// A unit with no stage: the defence, the card reps, the rounds. It changes no product code.
function promptNoStage(u, title, w) {
  const others = CFG.units.filter(x => x !== u).join(', ');
  return `Use the lld-prep skill, and only that skill. Run \`bash prep/start.sh ${u}\` first and state the three
hashes it prints in your first message.

Build unit ${w} of the cache spine, and only unit ${w}: "${title}". This unit has NO stage: it changes no
product code and adds no folder under \`prep/code/stages/\`. Other sessions are building ${others || 'other units'}
at the same time (parallel mode, learner ruling 2026-10-03). The rules marked PARALLEL below keep you out of
each other's way; follow them exactly.

Read \`BRIEF.md\` whole, \`CORRECTIONS.md\` (every heading; T9 and T10 in full), your row (${u}) in \`plan/PLAN.md\`
(section 3, and sections 8 and 10 where they name ${u}), and \`design/DESIGN.md\`: the final solution
it stands on is \`design/final/\` (built and run; \`design/RUN.txt\`), and the built stage units' pages are
\`prep/u01.html\` onward. \`start.sh\` prints the rest.

What the unit is:
- The DEFENCE (u14): the design defended from \`design/DESIGN.md\` sections 6 and 7, every claim with a file,
  a line and a recorded diff from \`prep/code/stages/*/DIFF.json\`; the weak points owned; the thirty-second
  and two-minute defence spoken on a rubric, graded.
- CARD REPS (u15, u16): each card in your row as a timed rep on the running stack. Each card lands as
  \`design/DESIGN.md\` section 5 says. Build each card's reference answer as real code that compiles and runs,
  in \`prep/drills/${u}/<card>/\` (start from a copy of \`design/final/\`; never edit \`design/\`), with a grader that
  fails a wrong answer; the page shows the prompt, the hidden questions, the landing, and the graded rep.
- ROUNDS (u17, u18, u19, u24): the round in your row, cold, under its clock, in \`prep/rounds/${u}/\`: the
  prompt as the interviewer says it, the hidden questions behind reveals that open only after the learner
  has written them, the grader (an oracle per requirement line, and the rubric), and the model performance
  shown only AFTER the attempt. Never put a round's solution on a page the learner studies before it.
  Round craft is taught once, in the earlier prep (linked with \`c3()\`); do not re-teach it.
Every recording a page quotes ends in a VERDICT line and names its program. Patterns and principles are
named where the code earned them (T9).

**PARALLEL rules.**
- Your report goes in its OWN file, \`prep/reports/${u}.md\`, headed "## Unit ${w}": what was built, the
  minutes the page states (read and rep), what unit.sh and look.sh printed in their SUMMARY lines, and the
  list "Wrong or unsure".
- Do NOT edit \`prep/REPORT.md\`, \`prep/plan/units.tsv\`, \`STATUS.md\` or \`NEXT-SESSION.md\`. Advance no handoff.
- Do not touch another unit's files, and never anything under \`design/\` or \`prep/code/stages/\`.
- \`prep/unit.sh\` and \`prep/look.sh\` take a short lock; waiting for it is expected. Report only the warnings
  about YOUR page.
- No browser tools are given to you; the look pass is \`look.sh\`.

At the end run each once: \`bash prep/unit.sh ${u}\`, \`bash prep/look.sh\`. One main session: never launch an
agent. Everything stays local; publish nothing; no git commit; no verify; no planted-defect self-test; nothing
in the background. Then write your report file, and stop.

This session was launched unattended; nobody reads your messages until you stop. It has a hard dollar cap; if
you are many turns into one problem with no progress, write what you found under "Wrong or unsure", finish the
report, and end.`;
}

function launch(text, u) {
  return new Promise(resolve => {
    const args = ['-p', '--model', CFG.model, '--permission-mode', CFG.permissionMode,
      '--max-budget-usd', String(CFG.perUnitCap), '--output-format', 'json', '--effort', CFG.effort];
    let out = '', err = '', killed = false;
    const child = cp.spawn(CFG.claude, args, { cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true,
      env: Object.assign({}, process.env, { SPINE_PARALLEL: '1', SPINE_UNIT: u }) });
    const timer = setTimeout(() => { killed = true; say(u + ': wall clock cap reached; ending the session this driver started'); child.kill(); }, CFG.maxHours * 3600e3);
    const t0 = Date.now();
    const beat = setInterval(() => say('heartbeat: ' + u + ' running ' + ((Date.now() - t0) / 60e3).toFixed(0) + ' min'), 10 * 60e3);
    child.on('error', e => { clearTimeout(timer); clearInterval(beat); resolve({ error: e.message, out, err }); });
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('close', code => { clearTimeout(timer); clearInterval(beat); resolve({ code, killed, out, err }); });
    child.stdin.end(text);
  });
}

function price(sid) {
  const f = sid && path.join(TRANSCRIPTS, sid + '.jsonl');
  if (!f || !fs.existsSync(f)) return { cost: null, responses: 0, f: null };
  try {
    const t = cp.execFileSync('node', [COST, 'session', f], { encoding: 'utf8', maxBuffer: 1 << 26 })
      .split('\n').filter(l => l.startsWith('TOTAL')).pop() || '';
    const cost = parseFloat(t.trim().split(/\s+/).pop().replace('$', ''));
    return { cost: isNaN(cost) ? null : cost, responses: +(t.trim().split(/\s+/)[1] || 0), f };
  } catch { return { cost: null, responses: 0, f }; }
}

async function one(u, delayS) {
  await new Promise(r => setTimeout(r, delayS * 1000));
  const text = prompt(u);
  const startMs = Date.now();
  say('launch ' + u + ' (' + text.length + ' chars of prompt)');
  const r = await launch(text, u);
  fs.writeFileSync(path.join(OUT, u + '.stdout.json'), r.out || '');
  fs.writeFileSync(path.join(OUT, u + '.stderr.txt'), r.err || '');
  if (r.error) { say(u + ': could not start claude (' + r.error + ')'); return { u, cost: 0 }; }
  let res = null; try { res = JSON.parse(r.out); } catch { }
  const sid = res && res.session_id;
  const pr = price(sid);
  const cost = pr.cost || 0;
  const warn = [];
  if (r.killed) warn.push('wall clock cap');
  if (r.code !== 0) warn.push('claude exited ' + r.code);
  if (res && res.is_error) warn.push('claude reported is_error (' + (res.subtype || '') + ')');
  const rep = path.join(REPORTS, u + '.md');
  const repText = fs.existsSync(rep) ? read(rep) : '';
  if (!repText) warn.push('no report file prep/reports/' + u + '.md');
  else if (!/wrong or unsure/i.test(repText)) warn.push('the report has no "Wrong or unsure" list');
  if (!fs.existsSync(path.join(ROOT, 'prep', u + '.html'))) warn.push('no page prep/' + u + '.html');
  if (!fs.existsSync(path.join(ROOT, 'prep', 'build', 'lessons', u + '.js'))) warn.push('no lesson file');
  if (pr.cost == null) warn.push('could not price the transcript');
  if (/usage limit|rate limit|limit reached|out of credits/i.test((r.out || '') + (r.err || ''))) warn.push('claude reported a usage or rate limit');
  const cell = s => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ');
  fs.appendFileSync(LOG, '| ' + now() + ' | ' + u + ' (parallel) | ' + CFG.model + ' | ' + pr.responses + ' | ' + money(cost) + ' | ' +
    (cost / CFG.perPct).toFixed(2) + '% | ' + (res && res.total_cost_usd != null ? money(res.total_cost_usd) : '?') + ' | ' +
    (warn.length ? cell(warn.join('; ')) : 'none') + ' | see prep/reports/' + u + '.md |\n');
  fs.writeFileSync(path.join(OUT, u + '.json'), JSON.stringify({ unit: u, parallelWith: CFG.units, model: CFG.model, effort: CFG.effort,
    session: sid, transcript: pr.f, exit: r.code, killed: r.killed, claudeEstimate: res && res.total_cost_usd, priced: pr,
    weekSharePct: cost / CFG.perPct, warnings: warn, startedAt: new Date(startMs).toISOString(), endedAt: now() }, null, 2));
  say(u + ': ended after ' + ((Date.now() - startMs) / 60e3).toFixed(0) + ' min, ' + money(cost) + ' priced (' + (cost / CFG.perPct).toFixed(2) + '% of a week)' + (warn.length ? '; WARNINGS: ' + warn.join('; ') : ''));
  return { u, cost };
}

(async () => {
  if (!CFG.units.length) { console.log('usage: node prep/chain-par.js --units u03,u04,u05,u06 [--dry-run]'); process.exit(1); }
  for (const u of CFG.units) prompt(u);              // throws now, before anything starts, if a unit is wrong
  for (const u of CFG.units) {
    if (fs.existsSync(path.join(ROOT, 'prep', 'build', 'lessons', u + '.js'))) { console.log(u + ' already has a lesson file: not building it twice'); process.exit(1); }
  }
  fs.mkdirSync(REPORTS, { recursive: true });
  if (CFG.dryRun) {
    for (const u of CFG.units) { say('dry run: ' + u + ' would start ' + CFG.model + ' --effort ' + CFG.effort); }
    say('dry run: the prompt for ' + CFG.units[0] + ':\n' + prompt(CFG.units[0]));
    return;
  }
  fs.appendFileSync(LOG, '\n**PARALLEL ' + now() + ':** ' + CFG.units.join(', ') + ' at the same time (learner ruling 2026-10-03).\n');
  const results = await Promise.all(CFG.units.map((u, i) => one(u, i * CFG.stagger)));
  const total = results.reduce((s, r) => s + r.cost, 0);
  say('all ended: ' + results.map(r => r.u + ' ' + money(r.cost)).join(', ') + '; total ' + money(total) + ' (' + (total / CFG.perPct).toFixed(2) + '% of a week). Next: node prep/merge-reports.js');
})().catch(e => { console.error('[par] UNCAUGHT: ' + (e && e.stack || e)); process.exit(1); });
