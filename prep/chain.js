#!/usr/bin/env node
// chain.js - run the fresh-session-per-unit flow unattended, one unit at a time (the cache spine).
//
// Each iteration: read the next unit from the handoff, launch ONE fresh `claude -p` session with
// the prompt from NEXT-SESSION.md, wait for it to end, look at what it left, price it with
// cost-tool/cost.js, log one row, go on. Costs zero tokens itself.
//
// LEARNER RULING 2026-10-02 (START-HERE-NEW-PROBLEM.md section 3): no verify and no blocking
// process. So, unlike the cache3 chain this was rewritten from:
//   - it runs no verify and asks the session for none
//   - it never waits for, looks for, or stops any other process
//   - every post-check is WARN-ONLY: logged in CHAIN-LOG.md and uNN.json, then the next unit starts
// What still stops it (none is a post-check on a unit's work):
//   - claude cannot be started
//   - the run budget, or the per-unit cap inside the session, is reached
//   - the handoff was not advanced (the next prompt names a unit whose report section already
//     exists, or the same unit again): going on would build one unit twice
//   - claude reports a usage or rate limit: every further session would fail the same way
//
//   node prep/chain.js [--dry-run] [--units N] [--pause N] [--budget 400] [--per-unit-cap 25]
//                      [--model claude-opus-5-5] [--effort medium] [--permission-mode auto]
//                      [--max-hours 4] [--per-pct 23.55] [--claude <path to claude.exe>]
//                      [--think <word>]   (appended to every prompt; default none)
//                      [--no-chrome]      (default passes --chrome so the session can look at pages)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');

const A = process.argv.slice(2);
const opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 || i + 1 >= A.length ? d : A[i + 1]; };
const has = n => A.includes('--' + n);
const ROOT = path.resolve(__dirname, '..');                       // D:/LLD-trial/cache-spine
const PROJ = path.join(os.homedir(), '.claude', 'projects');
const TRANSCRIPTS = path.join(PROJ, 'D--LLD-trial-cache-spine');
const COST = path.resolve(ROOT, '..', 'cost-tool', 'cost.js');
const OUT = path.join(ROOT, 'prep', 'chain');
const LOG = path.join(OUT, 'CHAIN-LOG.md');
const CFG = {
  dryRun: has('dry-run'), units: +opt('units', 23), pause: +opt('pause', 1), budget: +opt('budget', 400),
  perUnitCap: +opt('per-unit-cap', 25), model: opt('model', 'claude-opus-5-5'),
  permissionMode: opt('permission-mode', 'auto'),
  maxHours: +opt('max-hours', 4), perPct: +opt('per-pct', 23.55), claude: opt('claude', 'claude'),
  think: opt('think', ''),            // rulings 2026-09-22 / 09-24: medium effort, no ultrathink
  effort: opt('effort', 'medium'),
  chrome: !has('no-chrome'),
};
// After a reboot the shell's PATH may not include the JDK; put the known JDK first for every child.
for (const jdk of [process.env.JAVA_HOME, path.join(os.homedir(), '.jdks', 'openjdk-26.0.2.1')].filter(Boolean)) {
  const bin = path.join(jdk, 'bin');
  if (fs.existsSync(path.join(bin, 'javac.exe')) || fs.existsSync(path.join(bin, 'javac'))) {
    process.env.PATH = bin + path.delimiter + process.env.PATH; break;
  }
}
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = { 2: 'twenty', 3: 'thirty', 4: 'forty', 5: 'fifty', 6: 'sixty', 7: 'seventy' };
const word = n => n < 20 ? WORDS[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '[- ]' + WORDS[n % 10] : '');
const read = f => fs.readFileSync(f, 'utf8');
const now = () => new Date().toISOString();
const money = x => '$' + x.toFixed(2);

const CONSOLE_LOG = path.join(OUT, 'console.log');
function say(s) {
  const line = '[chain ' + now().slice(11, 19) + '] ' + s;
  console.log(line);
  if (CFG.dryRun) return;   // a dry run never touches the shared files
  try { fs.mkdirSync(OUT, { recursive: true }); fs.appendFileSync(CONSOLE_LOG, line + '\n'); } catch { }
}
function writeState(patch) {
  if (CFG.dryRun) return;
  const p = path.join(OUT, 'STATE.json');
  try {
    let s = {}; try { s = JSON.parse(read(p)); } catch { }
    Object.assign(s, patch, { updatedAt: now() });
    fs.writeFileSync(p, JSON.stringify(s, null, 2));
  } catch { }
}
function stop(reason, code) {
  say('STOP: ' + reason);
  if (!CFG.dryRun) { try { fs.appendFileSync(LOG, '\n**STOP ' + now() + ':** ' + reason + '\n'); } catch { } }
  writeState({ type: code === 0 ? 'done' : 'stopped', reason });
  process.exit(code == null ? 1 : code);
}

// ---- the study order, from the plan table (ids are NOT in numeric order: u13 is followed by u21) --
function order() {
  return read(path.join(ROOT, 'prep', 'plan', 'units.tsv')).replace(/\r/g, '').split('\n').slice(1)
    .filter(Boolean).map(l => l.split('\t')[0]);
}

// ---- the handoff --------------------------------------------------------------------------
function handoff() {
  const ns = read(path.join(ROOT, 'NEXT-SESSION.md'));
  const parts = ns.split(/^---$/m);
  if (parts.length < 3) throw new Error('NEXT-SESSION.md has no prompt block between two --- lines');
  const prompt = parts[1].trim();
  const m = /start\.sh (u\d\d)/.exec(prompt);
  if (!m) throw new Error('the prompt block names no start.sh uNN');
  const unit = m[1], n = +unit.slice(1);
  const st = read(path.join(ROOT, 'STATUS.md'));
  const at = st.search(/^## Next\s*$/m);
  const rest = at < 0 ? '' : st.slice(at + 7), end = rest.search(/^## /m);
  const nx = end < 0 ? rest : rest.slice(0, end);
  const statusAgrees = new RegExp('\\b' + unit + '\\b|\\bunit ' + word(n) + '\\b', 'i').test(nx);
  return { n, unit, prompt, statusAgrees };
}
function reportHas(n) {
  const f = path.join(ROOT, 'prep', 'REPORT.md');
  return fs.existsSync(f) && new RegExp('^## Unit ' + word(n) + '\\b', 'im').test(read(f));
}
// The "Wrong or unsure" list of a unit's report section, so the log gathers them in one place.
function wrongOrUnsure(n) {
  const f = path.join(ROOT, 'prep', 'REPORT.md');
  if (!fs.existsSync(f)) return null;
  const rep = read(f), at = rep.search(new RegExp('^## Unit ' + word(n) + '\\b', 'im'));
  if (at < 0) return null;
  const rest = rep.slice(at + 3), end = rest.search(/^## Unit /m);
  const sec = end < 0 ? rest : rest.slice(0, end);
  const w = sec.search(/wrong or unsure/i);
  if (w < 0) return null;
  const items = sec.slice(w).split('\n').slice(1).filter(l => /^\s*[-*\d]/.test(l)).map(l => l.trim());
  return items;
}

const ADDENDUM = unit => [
  'This session was launched unattended by `prep/chain.js`; nobody reads your messages until you stop.',
  'LEARNER RULING 2026-10-02: no verify and no blocking process. Do not run or write any verify.',
  'Do not write planted-defect or evasion trials for checks. Do not start anything in the background.',
  'Do not wait for, look for, or stop any other process on this machine.',
  'At the end, run each of these ONCE and read what it prints: `bash prep/stage.sh <your stage>`',
  '(units without a stage skip it), `bash prep/unit.sh ' + unit + '`, `bash prep/look.sh`. None of them can',
  'fail your unit; they print WARN lines. Clear the warnings you can. Every warning you leave, every',
  'run that surprised you and anything you could not finish goes into your report section under the',
  'heading "Wrong or unsure", one line each. If nothing is wrong, write "Wrong or unsure: nothing".',
  'For the browser pass the Claude-in-Chrome tools are available: start `node prep/build/out/serve.js`',
  '(port 8732, root D:/LLD-trial), open http://127.0.0.1:8732/cache-spine/prep/' + unit + '.html with',
  'tabs_create_mcp (the first tabs_context_mcp call needs createIfEmpty: true), press Next on every',
  'stepper, click one link into the earlier prep to see it open, read each section as the learner',
  'would, then close the tab and stop the server YOU started. If the browser tools do not respond',
  'after two tries, skip the browser pass and say so under "Wrong or unsure".',
  'Then write the report section and advance the handoff (STATUS.md "## Next" and the prompt block in',
  'NEXT-SESSION.md) to the next unit in study order. Do not start the next unit.',
  'This session has a hard dollar cap; if it is hit mid-action you are cut off with nothing saved. If',
  'you are many turns into the same problem with no progress, stop that line of work, write what you',
  'found under "Wrong or unsure", finish the report and the handoff, and end.'].join(' ');

// ---- one session -------------------------------------------------------------------------
function findTranscript(sessionId, startMs) {
  if (!fs.existsSync(TRANSCRIPTS)) return null;
  if (sessionId) { const f = path.join(TRANSCRIPTS, sessionId + '.jsonl'); if (fs.existsSync(f)) return f; }
  let best = null;
  for (const f of fs.readdirSync(TRANSCRIPTS)) {
    if (!f.endsWith('.jsonl')) continue;
    const p = path.join(TRANSCRIPTS, f), s = fs.statSync(p);
    if (s.mtimeMs > startMs && (!best || s.mtimeMs > best.m)) best = { p, m: s.mtimeMs };
  }
  return best && best.p;
}
function launch(prompt, unit) {
  return new Promise(resolve => {
    const args = ['-p', '--model', CFG.model, '--permission-mode', CFG.permissionMode,
      '--max-budget-usd', String(CFG.perUnitCap), '--output-format', 'json']
      .concat(CFG.chrome ? ['--chrome'] : []).concat(CFG.effort ? ['--effort', CFG.effort] : []);
    say('launch: ' + CFG.claude + ' ' + args.join(' ') + '   (prompt ' + prompt.length + ' chars on stdin)');
    let out = '', err = '', killed = false;
    const child = cp.spawn(CFG.claude, args, { cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    const timer = setTimeout(() => { killed = true; say('wall clock cap ' + CFG.maxHours + ' h reached; ending the session this chain started'); child.kill(); }, CFG.maxHours * 3600e3);
    const t0 = Date.now();
    const beat = setInterval(() => {
      const tf = findTranscript(null, t0);
      if (!tf) { say('heartbeat: no transcript yet'); return; }
      const s = fs.statSync(tf);
      say('heartbeat: ' + unit + ' running ' + ((Date.now() - t0) / 60e3).toFixed(0) + ' min, transcript ' + (s.size / 1024).toFixed(0) + ' KB, last write ' + ((Date.now() - s.mtimeMs) / 60e3).toFixed(0) + ' min ago');
    }, 5 * 60e3);
    child.on('error', e => { clearTimeout(timer); clearInterval(beat); resolve({ error: e.message, out, err }); });
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('close', code => { clearTimeout(timer); clearInterval(beat); resolve({ code, killed, out, err }); });
    child.stdin.end(prompt);
  });
}
function priceTranscript(f) {
  try {
    const out = cp.execFileSync('node', [COST, 'session', f], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const t = out.split('\n').filter(l => l.startsWith('TOTAL')).pop() || '';
    const cost = parseFloat(t.trim().split(/\s+/).pop().replace('$', ''));
    return { cost: isNaN(cost) ? null : cost, responses: +(t.trim().split(/\s+/)[1] || 0) };
  } catch { return { cost: null, responses: 0 }; }
}

// ---- main ---------------------------------------------------------------------------------
(async () => {
  if (!CFG.dryRun) {
    fs.mkdirSync(OUT, { recursive: true });
    if (!fs.existsSync(LOG)) fs.writeFileSync(LOG, '# Chain log\n\nOne row per session the chain launched. Cost is priced tokens from cost-tool/cost.js, not a bill; week share = cost / $' + CFG.perPct + ' (calibrated 2026-09-23). Post-checks are warnings only (ruling 2026-10-02); each unit\'s own "Wrong or unsure" list is copied into the last column.\n\n| when | unit | model | responses | priced | week share | claude\'s estimate | chain warnings | the unit\'s "Wrong or unsure" |\n|---|---|---|---|---|---|---|---|---|\n');
  }
  const ORDER = order();
  let spent = 0, done = 0;
  for (let i = 0; i < CFG.units; i++) {
    let h; try { h = handoff(); } catch (e) { stop('handoff unreadable: ' + e.message); }
    if (!ORDER.includes(h.unit)) stop('NEXT-SESSION.md names ' + h.unit + ', which is not a unit in prep/plan/units.tsv');
    if (reportHas(h.n)) stop('prep/REPORT.md already has "Unit ' + word(h.n) + '"; the handoff was not advanced after the last build, and going on would build ' + h.unit + ' twice');
    if (!h.statusAgrees) say('WARNING: NEXT-SESSION.md says ' + h.unit + ' but STATUS.md "## Next" does not mention it');
    say('next unit: ' + h.unit + ' (position ' + (ORDER.indexOf(h.unit) + 1) + ' of ' + ORDER.length + ' in study order; no report section yet)');
    const prompt = h.prompt + '\n\n' + ADDENDUM(h.unit) + (CFG.think ? '\n\n' + CFG.think : '');
    if (CFG.dryRun) {
      say('dry run: would launch ' + CFG.model + ' --effort ' + CFG.effort + ' for ' + h.unit + ', report heading "## Unit ' + word(h.n).replace('[- ]', '-') + '"');
      say('dry run: prompt starts: ' + JSON.stringify(prompt.slice(0, 110)));
      say('dry run: transcripts folder ' + TRANSCRIPTS + (fs.existsSync(TRANSCRIPTS) ? ' (exists)' : ' (MISSING)'));
      say('dry run: cost tool ' + COST + (fs.existsSync(COST) ? ' (exists)' : ' (MISSING)'));
      say('dry run: study order ' + ORDER.join(' '));
      say('dry run: unit names reach ' + ORDER.map(u => word(+u.slice(1)).replace('[- ]', '-')).join(', '));
      return;
    }

    const startMs = Date.now();
    writeState({ type: 'running', unit: h.unit, startedAt: new Date(startMs).toISOString() });
    const r = await launch(prompt, h.unit);
    fs.writeFileSync(path.join(OUT, h.unit + '.stdout.json'), r.out || '');
    fs.writeFileSync(path.join(OUT, h.unit + '.stderr.txt'), r.err || '');
    if (r.error) stop('could not start claude (' + r.error + '); pass --claude <full path to claude.exe>');
    let res = null; try { res = JSON.parse(r.out); } catch { }
    const sid = res && res.session_id, own = res && res.total_cost_usd;
    say('session ended: exit ' + r.code + (r.killed ? ' (wall clock cap)' : '') + ', session ' + (sid || '?') + ', claude\'s estimate ' + (own != null ? money(own) : '?') + ', ' + ((Date.now() - startMs) / 60e3).toFixed(0) + ' min');

    const tf = findTranscript(sid, startMs);
    const pr = tf ? priceTranscript(tf) : { cost: null, responses: 0 };
    const cost = pr.cost == null ? 0 : pr.cost; spent += cost;

    // ---- post-checks: every one is a WARNING. None stops the chain.
    const warn = [];
    if (r.killed) warn.push('session hit the wall clock cap');
    if (r.code !== 0) warn.push('claude exited ' + r.code);
    if (res && res.is_error) warn.push('claude reported is_error (' + (res.subtype || '') + ')');
    if (!reportHas(h.n)) warn.push('no "## Unit ' + word(h.n).replace('[- ]', '-') + '" section in prep/REPORT.md');
    if (!fs.existsSync(path.join(ROOT, 'prep', h.unit + '.html'))) warn.push('no page prep/' + h.unit + '.html');
    if (!fs.existsSync(path.join(ROOT, 'prep', 'build', 'lessons', h.unit + '.js'))) warn.push('no lesson file');
    const lk = path.join(ROOT, 'prep', 'build', 'out', 'look.txt');
    if (!fs.existsSync(lk) || fs.statSync(lk).mtimeMs < startMs) warn.push('look.sh was not run in this session');
    else if (!/;\s*0 broken/.test(read(lk))) warn.push('look found something broken');
    const rp = path.join(ROOT, 'prep', 'build', 'out', 'report.txt');
    if (fs.existsSync(rp) && fs.statSync(rp).mtimeMs >= startMs) {
      const m = /^SUMMARY: (\d+) of \d+ checks warned/m.exec(read(rp));
      if (m) warn.push(m[1] + ' page check(s) warned');
    } else warn.push('unit.sh was not run in this session');
    if (pr.cost == null) warn.push('could not price the transcript' + (tf ? ' ' + tf : ' (none found)'));
    const wrong = wrongOrUnsure(h.n);
    if (wrong == null) warn.push('the report section has no "Wrong or unsure" list');

    const cell = s => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ');
    const row = '| ' + now() + ' | ' + h.unit + ' | ' + CFG.model + ' | ' + pr.responses + ' | ' + money(cost) + ' | ' + (cost / CFG.perPct).toFixed(2) + '% | ' + (own != null ? money(own) : '?') + ' | ' + (warn.length ? cell(warn.join('; ')) : 'none') + ' | ' + (wrong && wrong.length ? cell(wrong.join(' ; ')) : wrong ? 'nothing' : '?') + ' |\n';
    fs.appendFileSync(LOG, row);
    fs.writeFileSync(path.join(OUT, h.unit + '.json'), JSON.stringify({ unit: h.unit, model: CFG.model, effort: CFG.effort, session: sid, transcript: tf, exit: r.code, killed: r.killed, claudeEstimate: own, priced: pr, weekSharePct: cost / CFG.perPct, warnings: warn, wrongOrUnsure: wrong, startedAt: new Date(startMs).toISOString(), endedAt: now() }, null, 2));
    say(h.unit + ': ' + money(cost) + ' priced (' + (cost / CFG.perPct).toFixed(2) + '% of a week), ' + pr.responses + ' responses; run total ' + money(spent) + (warn.length ? '; WARNINGS: ' + warn.join('; ') : '; no chain warnings'));
    writeState({ type: 'unit-done', unit: h.unit, warnings: warn, spent });
    done++;

    // ---- the four stops that are not post-checks on a unit's work
    const chatter = (r.out || '') + (r.err || '');
    if (/usage limit|rate limit|limit reached|out of credits/i.test(chatter)) stop('claude reported a usage or rate limit after ' + h.unit + '; every further session would fail the same way. Check /usage, then rerun.');
    if (spent >= CFG.budget) stop('run budget ' + money(CFG.budget) + ' reached after ' + done + ' unit(s)', 0);
    if (ORDER.indexOf(h.unit) === ORDER.length - 1) stop('the last unit in study order (' + h.unit + ') is built', 0);
    let next = null; try { next = handoff(); } catch { }
    if (!next || next.unit === h.unit) stop('the handoff still names ' + h.unit + ' after its session; going on would build it again. Advance STATUS.md and NEXT-SESSION.md by hand, then rerun.');
    const want = ORDER[ORDER.indexOf(h.unit) + 1];
    if (want && next.unit !== want) say('WARNING: the handoff now names ' + next.unit + '; study order expected ' + want);
    if (!want) stop('the last unit in study order (' + h.unit + ') is built', 0);
    if (done >= CFG.pause) stop(done + ' unit(s) built. Pause for the learner: open D:/LLD-trial/cache-spine/prep/' + h.unit + '.html (or node prep/build/out/serve.js, then http://127.0.0.1:8732/cache-spine/prep/' + h.unit + '.html), read prep/chain/CHAIN-LOG.md, then rerun node prep/chain.js --pause N to continue.', 0);
  }
  say('done: ' + done + ' unit(s), ' + money(spent) + ' priced this run');
})().catch(e => {
  const msg = 'UNCAUGHT: ' + (e && e.stack || e);
  console.error('[chain] ' + msg);
  try { fs.appendFileSync(CONSOLE_LOG, '[chain ' + now().slice(11, 19) + '] ' + msg + '\n'); } catch { }
  try { fs.appendFileSync(LOG, '\n**CRASH ' + now() + ':** ' + msg + '\n'); } catch { }
  process.exit(1);
});
