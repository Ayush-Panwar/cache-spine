'use strict';
// Every gate reads the RENDERED page and the files on disk it points at — never the
// lesson source. A gate returns {ok, problems:[string]}. Each one is proved by
// selftest.js to FAIL on a defect planted on purpose; a check that cannot fail proves
// nothing, and the record of it failing is written to a file the learner can re-run.

const fs = require('fs');
const path = require('path');
const H = require('./htmlparse');
const termScan = require('./termscan');
const src = require('../src');
const units = require('../units');

const ROOT = path.resolve(__dirname, '..', '..');     // prep/
const PLAN = path.join(ROOT, 'plan');
const STAGES = path.join(ROOT, 'code', 'stages');

const readStageFile = (stage, file) => {
  const p = path.join(STAGES, stage, file);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') : null;
};

const tsv = name => fs.readFileSync(path.join(PLAN, name), 'utf8')
  .replace(/\r/g, '').split('\n').slice(1).filter(Boolean)
  .map(l => l.split('\t'));

const ok = problems => ({ ok: !problems.length, problems });

// ---------------------------------------------------------------- 1. stepper frames

// Every frame a page shows came out of a recording on disk, unchanged.
function frames(page) {
  const problems = [];
  const root = H.parse(page.html);
  // A figure the build does not recognise is the way round this check: call it
  // anything but a stepper and nothing asks where its frames came from. Every figure
  // is one of the kinds the build knows, or it is not a figure this page may carry.
  const KNOWN_FIGURES = ['fig', 'runout', 'stepper', 'diff', 'filebench'];
  for (const f of H.byTag(root, 'figure')) {
    const cls = String(f.attrs.class || '').split(/\s+/).filter(Boolean);
    if (!cls.some(c => KNOWN_FIGURES.includes(c))) {
      problems.push(`${page.id}: a figure of kind "${cls.join(' ') || '(none)'}" is `
        + `not a kind this build knows. If it shows state over time it is a stepper `
        + `with a recording behind it; nothing else may stand in for one.`);
    }
  }
  for (const fig of H.byClass(root, 'stepper')) {
    const recs = H.find(fig, n => n.tag === 'script' && n.attrs['data-rec']);
    if (!recs.length) {
      problems.push(`${page.id}: the stepper #${fig.attrs.id} has no recording`);
    }
    for (const s of recs) {
      const file = s.attrs['data-rec'], stage = s.attrs['data-stage'];
      const disk = readStageFile(stage, file);
      if (disk === null) {
        problems.push(`${page.id}: recording ${stage}/${file} is not on disk`);
        continue;
      }
      let a, b;
      try {
        a = JSON.stringify(JSON.parse(H.text(s).replace(/<\\\//g, '</')));
        b = JSON.stringify(JSON.parse(disk));
      } catch (e) {
        problems.push(`${page.id}: recording ${file} is not valid JSON (${e.message})`);
        continue;
      }
      if (a !== b) {
        problems.push(`${page.id}: the stepper #${fig.attrs.id} shows frames that `
          + `differ from ${stage}/${file}`);
      }
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 2. two code blocks

// Two blocks of code never sit back to back: between them is what happens in between.
function adjacentCode(page) {
  const problems = [];
  const root = H.parse(page.html);
  const isCode = n => H.hasClass(n, 'filebench') || H.hasClass(n, 'diff')
    || H.hasClass(n, 'completion') || H.hasClass(n, 'runout');
  // An empty paragraph between two code blocks is still nothing said between them,
  // so what sits between has to carry words, not merely exist.
  const SAYS_SOMETHING = 20;
  for (const parent of H.find(root, n => n.children && n.children.length)) {
    const kids = parent.children.filter(H.isEl);
    for (let i = 1; i < kids.length; i++) {
      if (!isCode(kids[i])) continue;
      let said = 0, j = i - 1;
      while (j >= 0 && !isCode(kids[j])) { said += H.text(kids[j]).trim().length; j--; }
      if (j < 0) continue;
      if (said < SAYS_SOMETHING) {
        problems.push(`${page.id}: two code blocks with nothing said between them `
          + `(${kids[j].attrs['data-file'] || kids[j].attrs.class} then `
          + `${kids[i].attrs['data-file'] || kids[i].attrs.class}`
          + (said ? `, only ${said} characters between` : '') + `)`);
      }
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 3. offline

// The page loads nothing. Fonts are files in this folder, embedded at build time.
function offline(page) {
  const problems = [];
  // A data: URI is the file itself, embedded. Anything with a host is a fetch.
  const stripped = page.html.replace(/data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+/g, '');
  const remote = stripped
    .match(/(?:https?:)?\/\/[A-Za-z0-9._-]+\.[A-Za-z]{2,}[^\s"'<>)]*/g) || [];
  for (const u of new Set(remote)) {
    problems.push(`${page.id}: the page refers to ${u}`);
  }
  if (/@import/.test(stripped)) {
    problems.push(`${page.id}: the stylesheet pulls in something from outside the page`);
  }
  // A host written as text is the easy case. The page can also build one at run time
  // out of pieces, and then nothing in the HTML looks like a fetch. What is checked is
  // the OUTCOME — that the page cannot reach the network at all.
  const REACHES_OUT = [
    /\bfetch\s*\(/, /XMLHttpRequest/, /navigator\.sendBeacon/, /\bEventSource\b/,
    /\bWebSocket\b/, /\bimport\s*\(/, /new\s+Image\s*\(/,
    /createElement\(\s*['"`](?:link|script|img|iframe|object|embed)['"`]\s*\)/,
  ];
  for (const re of REACHES_OUT) {
    if (re.test(page.html)) {
      problems.push(`${page.id}: the page can reach the network while it runs `
        + `(${re.source}) — a page that claims to work from a folder does not`);
    }
  }
  if (!/@font-face\{[^}]*data:font\/woff2;base64,/.test(page.html)) {
    problems.push(`${page.id}: no font is embedded — the page would fall back or fetch`);
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 4. numbers

// Every number the prose states is either a measurement that traces to a run file, or a
// given of the example it is part of. Nothing is typed from memory.
const NUMBER_OK = [
  /^(?:unit|stage|step|line|lines)$/i,
];
function numbers(page) {
  const problems = [];
  // The start page and the words page state no measurements: every number on them is
  // computed from the plan by the generator. This gate is about numbers a person typed.
  if (page.id === 'index' || page.id === 'terms') return ok(problems);
  const root = H.parse(page.html);
  const SKIP_TAG = new Set(['code', 'data', 'pre', 'script', 'style', 'title', 'h1',
    'svg', 'input', 'textarea', 'select', 'option']);
  const SKIP_CLASS = ['bench-head', 'counts', 'diff-marks', 'fl-key', 'st-legend',
    'rail', 'top', 'pager', 'units', 'toc', 'strip', 'crumb', 'src', 'log', 'cost',
    'ln', 'note-lines', 'runout', 'stepper', 'card', 'printable', 'timer', 'tag',
    // a provenance line is a citation — the digits in a path are not a measurement
    'prov', 'file'];
  const skipped = n => H.closest(n, e =>
    SKIP_TAG.has(e.tag) || SKIP_CLASS.some(c => H.hasClass(e, c))) !== null;

  for (const n of H.walk(root)) {
    if (H.isEl(n) || n.raw || skipped(n)) continue;
    const text = n.text;
    if (!/\d/.test(text)) continue;
    const re = /([A-Za-z]+)?\s*(\d[\d,.]*)/g;
    let m;
    while ((m = re.exec(text))) {
      const before = m[1] || '';
      if (NUMBER_OK.some(r => r.test(before))) continue;
      problems.push(`${page.id}: the number "${m[2]}" is in prose without a source `
        + `— in "${text.trim().slice(0, 70)}"`);
    }
  }
  // Inline <code> is skipped above, because a key or a call legitimately contains
  // digits. But a number with a UNIT is never a code literal here; it is a
  // measurement wearing code's clothes. k() refuses to build one, so this catches
  // hand-written markup. Residual blindness, stated rather than hidden:
  // "<code>78</code> per cent" splits the number from its unit and passes both.
  const UNIT = new RegExp('^\\s*[\\d.,]+\\s*(%|per ?cent|ms|sec|secs|seconds|MB|KB'
    + '|GB|x|times|hits|misses|entries|threads|nodes|calls|reads|writes)\\s*$', 'i');
  for (const c of H.byTag(root, 'code')) {
    if (H.closest(c, e => H.hasClass(e, 'printable'))) continue;
    if (UNIT.test(H.text(c))) {
      problems.push(`${page.id}: "${H.text(c).trim()}" is a measurement written as `
        + `inline code, so nothing ties it to a run`);
    }
  }

  // and every measurement must really be in the run file it names
  for (const d of H.find(root, e => e.tag === 'data' && H.hasClass(e, 'n'))) {
    const stage = d.attrs['data-stage'], file = d.attrs['data-run'];
    const disk = readStageFile(stage, file);
    if (disk === null) {
      problems.push(`${page.id}: a number points at ${stage}/${file}, which is not on disk`);
      continue;
    }
    const value = d.attrs.value;
    const bare = value.replace(/,/g, '');
    if (!disk.includes(value) && !disk.includes(bare)) {
      problems.push(`${page.id}: the number ${value} is not in ${stage}/${file}`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 5. words before use

// Every line the learner says out loud says where it came from. A sentence said in a
// room can be asked "how do you know?", and the three honest answers are different
// kinds of thing: a number this build produced, something the research says, or a
// convention of this preparation. The last is the one worth labelling, because
// unlabelled it passes as a fact.
function provenance(page) {
  const problems = [];
  const root = H.parse(page.html);
  const RESEARCH = path.resolve(__dirname, '..', '..', '..', 'research');
  for (const s of H.byClass(root, 'say')) {
    const first = H.text(s).replace(/^\s*Out loud\s*/, '').trim().slice(0, 40);
    const from = s.attrs['data-from'] || '';
    const ev = s.attrs['data-evidence'] || '';
    if (!['measured', 'sourced', 'kit practice'].includes(from)) {
      problems.push(`${page.id}: the line "${first}…" is said out loud and does not say `
        + `where it came from — measured, sourced, or this kit's practice`);
      continue;
    }
    if (from === 'measured') {
      const stage = s.attrs['data-evidence-stage'] || '';
      if (!ev || !stage || readStageFile(stage, ev) === null) {
        problems.push(`${page.id}: "${first}…" claims to be MEASURED and points at `
          + `"${stage || '?'}/${ev || '?'}", which is not a run on disk`);
      }
    }
    if (from === 'sourced') {
      if (!ev || !fs.existsSync(path.join(RESEARCH, ev.replace(/^research[\\/]/, '')))) {
        problems.push(`${page.id}: "${first}…" claims to be SOURCED and points at `
          + `"${ev || '?'}", which is not in research/`);
      }
    }
    // The cheap way round a label is to pick the category that needs no evidence. A
    // sentence carrying a measurement is a measured claim whatever it is filed under,
    // and the learner saying it will be asked for the number.
    // The SENTENCE, not the whole block: the block also holds the citation, and a
    // path like enum/01-source-log.md reads as a number to anything that does not
    // know better. Complexity literals live in <code> and are not measurements.
    const line = H.find(s, n => n.tag === 'p' && !H.hasClass(n, 'prov'))[0];
    const spokenText = line
      ? H.find(line, n => n.tag === 'code').reduce(
        (acc, c) => acc.split(H.text(c)).join(' '), H.text(line))
      : '';
    const measurement = /\d[\d,.]*\s*%|\b\d{2,}\b/.test(spokenText);
    if (measurement && from !== 'measured') {
      problems.push(`${page.id}: "${first}…" carries a measurement and is filed as `
        + `"${from}", which needs no evidence. A number said out loud is measured, or `
        + `it is not said`);
    }
    const shown = H.byClass(s, 'prov')[0];
    if (!shown || H.text(shown).trim().length < 8) {
      problems.push(`${page.id}: "${first}…" carries its provenance in an attribute and `
        + `not on the page, where the learner would see it`);
    }
  }
  return ok(problems);
}

// Every recording a page quotes names the program that produced it, and the claim is
// checked: the program is in that stage, and the stage's runner really sends its output
// to that file (or the program itself names the file it writes).
function producedBy(page) {
  const problems = [];
  const root = H.parse(page.html);
  const claims = [];
  for (const pre of H.find(root, n => n.tag === 'pre' && H.hasClass(n, 'run'))) {
    claims.push({ stage: pre.attrs['data-stage'], out: pre.attrs['data-run'],
      by: pre.attrs['data-by'], what: 'the run', node: pre });
  }
  for (const s of H.find(root, n => n.tag === 'script' && n.attrs['data-rec'])) {
    claims.push({ stage: s.attrs['data-stage'], out: s.attrs['data-rec'],
      by: s.attrs['data-by'], what: 'the recording', node: s });
  }
  for (const c of claims) {
    if (!c.stage || !c.out) continue;
    if (!c.by) {
      problems.push(`${page.id}: ${c.what} ${c.stage}/${c.out} is quoted and the page `
        + `does not name the program that produced it`);
      continue;
    }
    const prog = readStageFile(c.stage, c.by);
    if (prog === null) {
      problems.push(`${page.id}: ${c.what} ${c.stage}/${c.out} says it came from `
        + `${c.by}, which is not in ${c.stage}`);
      continue;
    }
    const base = path.basename(c.out).replace(/[.]/g, '[.]');
    const cls = c.by.replace(/\.java$/, '').split('/').join('.').replace(/[.]/g, '[.]');
    // Every runner in the stage, found rather than guessed from the program path —
    // the entry file sits at the stage root and has no lab unit in its name at all.
    let runner = '';
    const labDir = path.join(STAGES, c.stage, 'lab');
    if (fs.existsSync(labDir)) {
      for (const u of fs.readdirSync(labDir)) {
        runner += readStageFile(c.stage, `lab/${u}/run-all.sh`) || '';
      }
    }
    // "Named on that page, beside the recording" — an attribute is not naming it to
    // anyone. The figure the recording sits in has to say the program out loud.
    const fig = H.closest(c.node, e => e.tag === 'figure');
    if (!fig || !H.text(fig).includes(c.by)) {
      problems.push(`${page.id}: ${c.stage}/${c.out} names ${c.by} in an attribute and `
        + `nowhere the reader can see it — it is named BESIDE the recording or not at all`);
    }
    const redirected = new RegExp(cls + '[^\\n]*' + base).test(runner);
    const writesItself = new RegExp(base).test(prog);
    if (!redirected && !writesItself) {
      problems.push(`${page.id}: the page says ${c.stage}/${c.out} was produced by `
        + `${c.by}, and neither the stage's runner nor that program's own source says `
        + `so — the claim is decoration`);
    }
  }
  return ok(problems);
}

function terms(pages) {
  // The scan walks these in the order they are given and counts a term as taught only
  // once its dfn has gone past, so handing it the pages in READING order is the whole
  // of what is needed. It is given them in that order by the runner.
  const order = ['index', ...units.map(u => u.id), 'terms'];
  const sorted = pages.slice().sort((a, b) => {
    const ia = order.indexOf(a.id), ib = order.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const { defects } = termScan.scan(sorted);
  return ok(defects.map(d => `${d.page} · ${d.section}: "${d.term}" is used before `
    + `anything teaches it — in "${d.context}"`));
}

// ---------------------------------------------------------------- 6. drills

// Every unit that ends in a rep has a completion step, a cold attempt on a clock, a
// grader that exists, and a recorded run showing that grader failing on a planted defect.
function drills(page) {
  const problems = [];
  const root = H.parse(page.html);
  const unit = units.find(u => u.id === page.id);
  if (!unit) return ok(problems);
  if (!H.byClass(root, 'completion').length) {
    problems.push(`${page.id}: no completion step — the reader goes from reading `
      + `straight to a cold attempt`);
  }
  // A completion step that is present and empty is still a reader going from reading
  // straight to a cold attempt. It has to have something to complete.
  for (const c of H.byClass(root, 'completion')) {
    if (!H.byClass(c, 'blank').length || !c.attrs['data-answers']) {
      problems.push(`${page.id}: a completion step with nothing in it to complete`);
    }
  }
  const colds = H.byClass(root, 'cold');
  if (!colds.length) {
    problems.push(`${page.id}: no cold rep`);
  }
  for (const c of colds) {
    if (!H.byClass(c, 'timer').length) {
      problems.push(`${page.id}: a cold rep with no clock`);
    }
    if (!H.byClass(c, 'printable').length) {
      problems.push(`${page.id}: a cold rep with no printable prompt`);
    }
    const grader = c.attrs['data-grader'], selftest = c.attrs['data-selftest'];
    // A unit that changes no product code has no stage; its grader lives in the lab
    // of the stage it studies, and the block on the page says which one that is.
    const stage = c.attrs['data-stage'] || unit.stage;
    if (!stage) {
      problems.push(`${page.id}: a cold rep whose grader belongs to no stage, so `
        + `nothing can check that the grader exists or that it can fail`);
      continue;
    }
    if (!grader || !readStageFile(stage, grader)) {
      problems.push(`${page.id}: the grader ${grader} is not in ${stage}`);
    }
    if (!selftest || !readStageFile(stage, selftest)) {
      problems.push(`${page.id}: the grader's self-test ${selftest} is not in ${stage}`);
      continue;
    }
    const log = readStageFile(stage, selftest.replace(/drill\/selftest\.sh$/,
      'runs/grader-selftest.txt'));
    if (!log || !/VERDICT: .*PASS/.test(log)) {
      problems.push(`${page.id}: no recorded run proving the grader fails on a `
        + `planted defect`);
    } else if (!/-> FAIL, as expected/.test(log)) {
      problems.push(`${page.id}: the grader's self-test log records no planted defect `
        + `that it caught`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 7. bookkeeping

// The prep's own bookkeeping never appears on a page the learner reads.
const BUILDER_WORDS = [
  /\b[FVK]\d{2}\b/,                 // failure, value and capability ids (C01.. are the cards)
  /\bC-[a-z-]+\b/,                  // corpus claim ids
  /\bS[1-9]\b(?![\w-])/,            // standing follow-up ids (not S3-FIFO, a real name)
  /\b(?:DIRECTIONAL|VERIFIED COUNT|INTERPRETATION)\b/,
  /\bthe (?:BRIEF|FLOOR|scorecard|capability table)\b/i,
  // "Say the plan, not the framework" is advice to the learner. "Revisit it once the
  // plan is approved" is a note to whoever builds this. The word on its own cannot
  // tell them apart, so the sentence has to carry something builder-shaped with it.
  /\bthe plan\b[\s\S]{0,120}?\b(approved|coverage|requirement|builder)\b/i,
  /\b(approved|coverage requirement|builder)\b[\s\S]{0,120}?\bthe plan\b/i,
  /\b(?:rule \d+|skill rule|the builder|this cycle|stop [12])\b/i,
  /\bcovers?:\s*[FVK]\d/,
];
function bookkeeping(page) {
  const problems = [];
  const root = H.parse(page.html);
  const SKIP_TAG = new Set(['script', 'style', 'title', 'code', 'pre']);
  for (const n of H.walk(root)) {
    if (H.isEl(n) || n.raw) continue;
    if (H.closest(n, e => SKIP_TAG.has(e.tag))) continue;
    const text = n.text;
    if (!text.trim()) continue;
    for (const re of BUILDER_WORDS) {
      if (re.test(text)) {
        problems.push(`${page.id}: a sentence written for whoever builds this, not for `
          + `the learner — "${text.trim().slice(0, 80)}"`);
        break;
      }
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 8. reading level

const GRADE_CEILING = 7.2;
function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const cut = w.replace(/(?:es|ed|e)$/, '');
  const groups = cut.match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}
function readability(page) {
  const root = H.parse(page.html);
  const SKIP = ['bench-head', 'counts', 'diff-marks', 'fl-key', 'st-legend', 'rail',
    'top', 'pager', 'units', 'toc', 'strip', 'crumb', 'src', 'log', 'printable',
    'note-lines'];
  // Prose does not stop being prose because it sits in a list. Reading only <p> let a
  // twelfth-grade paragraph through by moving it into <li>.
  let text = '';
  for (const tag of ['p', 'li', 'dd']) {
    for (const el of H.byTag(root, tag)) {
      if (H.closest(el, e => SKIP.some(c => H.hasClass(e, c)))) continue;
      if (H.closest(el, e => e.tag === 'figcaption' || e.tag === 'pre')) continue;
      // A list item that wraps a paragraph would otherwise be counted twice; a
      // paragraph is never skipped for containing itself.
      if (tag !== 'p' && H.find(el, n => n !== el && n.tag === 'p').length) continue;
      text += ' ' + H.text(el);
    }
  }
  const sentences = text.split(/[.!?]+(?=\s|$)/).filter(s => s.trim().length > 3);
  const words = text.split(/\s+/).filter(w => /[a-zA-Z]/.test(w));
  if (!sentences.length || !words.length) return ok([]);
  const syl = words.reduce((a, w) => a + syllables(w), 0);
  const grade = 0.39 * (words.length / sentences.length)
    + 11.8 * (syl / words.length) - 15.59;
  const rounded = Math.round(grade * 10) / 10;
  return ok(rounded > GRADE_CEILING
    ? [`${page.id}: the prose reads at grade ${rounded}, above the ${GRADE_CEILING} `
      + `this prep holds itself to (${words.length} words, `
      + `${(words.length / sentences.length).toFixed(1)} per sentence)`]
    : []);
}

// ---------------------------------------------------------------- 9. orientation

function orientation(page) {
  const problems = [];
  const root = H.parse(page.html);
  if (!H.byClass(root, 'crumb').length) problems.push(`${page.id}: nothing says where you are`);
  if (!H.byClass(root, 'strip').length) problems.push(`${page.id}: no unit list`);
  if (!H.byClass(root, 'railbtn').length) {
    problems.push(`${page.id}: the unit list cannot be folded away from itself`);
  }
  if (!H.byClass(root, 'rail-handle').length) {
    problems.push(`${page.id}: once folded away, nothing brings the unit list back`);
  }
  // The handle existing is not the handle being reachable. It only matters in the
  // state where the list is gone, so check the rules for that state.
  const css = fs.readFileSync(path.join(ROOT, 'build', 'style.css'), 'utf8');
  const folded = css.match(/body\.rail-off\s+\.rail-handle\s*\{[^}]*\}/g) || [];
  if (!folded.some(r => /display:\s*(inline-flex|flex|block|inline-block)/.test(r))) {
    problems.push(`${page.id}: with the unit list folded away, the handle that brings `
      + `it back is never shown, so the fold is one-way`);
  }
  if (folded.some(r => /display:\s*none/.test(r))) {
    problems.push(`${page.id}: the handle that brings the unit list back is hidden `
      + `exactly when it is needed`);
  }
  if (!H.byClass(root, 'theme').length) problems.push(`${page.id}: no theme control`);
  if (page.id !== 'index' && page.id !== 'terms' && !H.byClass(root, 'pager').length) {
    problems.push(`${page.id}: no way onward`);
  }
  if (!/name="viewport"/.test(page.html)) problems.push(`${page.id}: no viewport meta`);
  return ok(problems);
}

// ---------------------------------------------------------------- 10. headings

// A heading is the reader's own question, never the name of a move out of the method
// this prep was built with. Otherwise the page becomes a checklist of the method.
const METHOD_PHRASES = [
  'the names first', 'the names, first', 'one concrete case', 'the arithmetic',
  'what this is not', 'the trade, both ways', 'the trade both ways',
  'the failure, walked step by step', 'the same idea, a second way',
  'what carries', 'what reverses', 'the rule', 'the walk', 'the spoken line',
  'say it in the room', 'check yourself', 'predict', 'retrieval', 'the completion step',
  'the cold rep', 'the mechanism walk', 'limits', 'what the run does not prove',
];
function headings(page) {
  const problems = [];
  const root = H.parse(page.html);
  for (const tag of ['h2', 'h3', 'h4']) {
    for (const h of H.byTag(root, tag)) {
      if (H.closest(h, e => H.hasClass(e, 'rail') || H.hasClass(e, 'log'))) continue;
      const text = H.text(h).trim().toLowerCase().replace(/[?.!:]+$/, '');
      // An exact list of phrases is a list of the wordings someone thought of. The
      // same move, reworded, walked straight past it. So the DISTINCTIVE words of the
      // method are matched instead, and two of them in one heading is a checklist
      // item however it is phrased. One is not: "the same thing, said another way" is
      // a real heading on a real page and says "way" innocently.
      const METHOD_WORDS = [
        /\btrade[- ]?offs?\b|\btrade\b/, /\bboth (?:ways|directions|sides)\b/,
        /\bthe rule\b/, /\bthe walk\b/, /\barithmetic\b/, /\bretrieval\b/,
        /\bcompletion\b/, /\bcold rep\b/, /\bspoken line\b/, /\bpredict\b/,
        /\bcheck yourself\b/, /\bwhat (?:this|it) is not\b/,
        /\bstep by step\b/, /\bcarries\b/, /\breverses\b/,
        /\bsecond way\b|\banother way\b/, /\blimits\b/,
        /\bnames,? first\b/, /\bconcrete case\b/,
      ];
      const hits = METHOD_WORDS.filter(re => re.test(text)).length;
      if (METHOD_PHRASES.includes(text) || hits >= 2) {
        problems.push(`${page.id}: the heading "${H.text(h).trim()}" is the name of a `
          + `move out of the method, so the page reads as a checklist`);
      }
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 11. round craft

// The craft of the round is taught in one place. A unit that teaches a mechanism states
// the decisions its code embodies and points at that place; it does not run a clarify,
// a scope contract or a requirements list of its own.
const ROUND_BEATS = [
  /\bclarif(?:y|ying) (?:questions?|first)\b/i,
  /\bscope contract\b/i,
  /\bnon-functional requirements?\b/i,
  /\bthe questions? to ask (?:first|before)\b/i,
  /\bbefore you write a line\b/i,
  /\bwhat do you ask\b/i,
  /\bthe demo as an audit\b/i,
];
const ROUND_UNITS = new Set(['u10', 'u42', 'u43', 'u44', 'u45', 'u46', 'u47', 'u48', 'u49', 'u50']);
function roundCraft(page) {
  if (ROUND_UNITS.has(page.id) || page.id === 'index' || page.id === 'terms') {
    return ok([]);
  }
  const problems = [];
  const root = H.parse(page.html);
  // Headings were the only place this looked, so the way round it was to teach the
  // beat in a sentence. The round is taught in one place whatever element it is in.
  const main = H.find(root, n => n.tag === 'main')[0];
  // Joined with SPACES, not run together. H.text concatenates, so the end of a
  // heading butts straight against the start of the next paragraph — "to ask
  // firstEvery operation" — and a pattern ending in a word boundary never matches.
  const parts = [];
  if (main) {
    for (const n of H.walk(main)) {
      if (H.isEl(n) || n.raw) continue;
      if (H.closest(n, x => H.hasClass(x, 'rail') || H.hasClass(x, 'log'))) continue;
      const t = String(n.text || '').trim();
      if (t) parts.push(t);
    }
  }
  const body = parts.join(' ');
  for (const re of ROUND_BEATS) {
    const m = re.exec(body);
    if (m) {
      const at = Math.max(0, m.index - 40);
      problems.push(`${page.id}: "${m[0]}" teaches a beat of the round beside a `
        + `mechanism — in "${body.slice(at, m.index + 60).replace(/\s+/g, ' ').trim()}". `
        + `The round is taught in one place.`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 12. coverage

// Every section names what it is there for, and every value, failure and standing
// follow-up in the plan has a unit. Nothing on a page serves nothing.
function coverage(pages) {
  const problems = [];
  const homes = new Set();
  for (const p of pages) {
    const root = H.parse(p.html);
    for (const s of H.byTag(root, 'section')) {
      const covers = (s.attrs['data-covers'] || '').split(',').filter(Boolean);
      if (!covers.length) {
        problems.push(`${p.id} · ${s.attrs.id}: this section serves nothing in the plan`);
      }
      covers.forEach(c => homes.add(c));
    }
  }
  for (const [id, , , , home] of tsv('values.tsv')) {
    if (!home) problems.push(`the value ${id} has no unit`);
  }
  for (const [id, , , , home] of tsv('failures.tsv')) {
    if (!home) problems.push(`the failure ${id} has no unit`);
  }
  for (const [id, , , home] of tsv('standing.tsv')) {
    if (!home) problems.push(`the standing follow-up ${id} has no unit`);
  }
  // A section can claim something real that it never teaches, and then the plan looks
  // covered while the unit it was homed in says nothing about it. So: every row the
  // plan homes in a unit that HAS a page must be claimed by a section on that page.
  const claimedOn = new Map();
  for (const p of pages) {
    const r = H.parse(p.html);
    const set = new Set();
    for (const s of H.byTag(r, 'section')) {
      for (const c of (s.attrs['data-covers'] || '').split(',')) {
        if (c.trim()) set.add(c.trim());
      }
    }
    claimedOn.set(p.id, set);
  }
  const homed = [
    ...tsv('values.tsv').map(r => [r[0], r[4]]),
    ...tsv('failures.tsv').map(r => [r[0], r[4]]),
    ...tsv('capabilities.tsv').map(r => [r[0], r[3]]),
  ];
  for (const [id, home] of homed) {
    const page = (home || '').trim();
    if (!claimedOn.has(page)) continue;        // that unit is not built yet
    if (!claimedOn.get(page).has(id)) {
      problems.push(`${id} is homed in ${page}, which is built, and no section there `
        + `claims it — the plan says it is taught and the page does not`);
    }
  }

  // anything a built page claims to cover must exist in the plan
  const known = new Set([
    ...tsv('values.tsv').map(r => r[0]),
    ...tsv('failures.tsv').map(r => r[0]),
    ...tsv('standing.tsv').map(r => r[0]),
    ...tsv('capabilities.tsv').map(r => r[0]),
  ]);
  for (const c of homes) {
    if (!known.has(c)) {
      problems.push(`a section claims to serve "${c}", which is not in the plan`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 13. file equality

// Nothing that exists in a file is retyped onto a page. Every code line and every line
// of run output shown equals the file it names.
function fileEquality(page) {
  const problems = [];
  const root = H.parse(page.html);

  for (const b of H.byClass(root, 'filebench')) {
    const stage = b.attrs['data-stage'], file = b.attrs['data-file'];
    const disk = readStageFile(stage, file);
    if (disk === null) {
      problems.push(`${page.id}: ${stage}/${file} is not on disk`);
      continue;
    }
    const lines = disk.replace(/\n$/, '').split('\n');
    const shown = new Set();
    for (const pre of H.byTag(b, 'pre')) {
      for (const line of H.byClass(pre, 'fl')) {
        const numEl = H.byClass(line, 'ln')[0];
        if (!numEl) continue;
        const no = +H.text(numEl);
        const rest = H.text(line).slice(String(no).length);
        if ((lines[no - 1] || '') !== rest) {
          problems.push(`${page.id}: ${file} line ${no} on the page differs from disk`);
        }
        shown.add(no);
      }
    }
    // Every line can match the line of that number on disk while the lines are shown
    // in the wrong order, and a set does not notice. They are read top to bottom.
    const order = [];
    for (const pre of H.byTag(b, 'pre')) {
      for (const line of H.byClass(pre, 'fl')) {
        const numEl = H.byClass(line, 'ln')[0];
        if (numEl) order.push(+H.text(numEl));
      }
    }
    for (let k = 1; k < order.length; k++) {
      if (order[k] <= order[k - 1]) {
        problems.push(`${page.id}: ${file} is shown out of order — line ${order[k]} `
          + `comes after line ${order[k - 1]}`);
        break;
      }
    }
    if (shown.size !== lines.length) {
      problems.push(`${page.id}: ${file} is shown as ${shown.size} of its `
        + `${lines.length} lines — a file is shown whole`);
    }
  }

  for (const pre of H.find(root, n => n.tag === 'pre' && H.hasClass(n, 'run'))) {
    const stage = pre.attrs['data-stage'], file = pre.attrs['data-run'];
    const disk = readStageFile(stage, file);
    if (disk === null) {
      problems.push(`${page.id}: run output points at ${stage}/${file}, not on disk`);
      continue;
    }
    const lines = disk.replace(/\n$/, '').split('\n');
    const from = +pre.attrs['data-from'] - 1, to = +pre.attrs['data-to'];
    if (H.text(pre) !== lines.slice(from, to).join('\n')) {
      problems.push(`${page.id}: the run output shown differs from ${stage}/${file}`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 14. the stage diff

// Every file the stage's recorded diff names appears on that unit's page — shown whole,
// or named where it is only pointed at — marked new or changed, with counts equal to the
// diff; and nothing is marked that the diff does not contain.
function stageDiff(page) {
  const problems = [];
  const unit = units.find(u => u.id === page.id);
  if (!unit || !unit.stage) return ok(problems);
  let diff;
  try {
    diff = src.readDiff(unit.stage);
  } catch (e) {
    return ok([`${page.id}: ${e.message}`]);
  }
  const root = H.parse(page.html);
  const shown = new Map();
  for (const b of H.byClass(root, 'filebench')) {
    if (b.attrs['data-stage'] !== unit.stage) continue;
    // lab/ files are this stage's wrong versions and drivers, not the product; they
    // are not in the recorded diff and the page does not claim they are
    if (b.attrs['data-status'] === 'lab') continue;
    // WHICH lines are marked, not how many. The counts can be right and the marks on
    // the wrong lines, and then the page points the reader at code that did not change.
    const mark = { add: [], chg: [] };
    for (const pre of H.byTag(b, 'pre')) {
      for (const line of H.byClass(pre, 'fl')) {
        const numEl = H.byClass(line, 'ln')[0];
        if (!numEl) continue;
        const cls = String(line.attrs.class || '');
        if (/\badd\b/.test(cls)) mark.add.push(+H.text(numEl));
        else if (/\bchg\b/.test(cls)) mark.chg.push(+H.text(numEl));
      }
    }
    shown.set(b.attrs['data-file'], {
      status: b.attrs['data-status'],
      added: +b.attrs['data-added'],
      changed: +b.attrs['data-changed'],
      mark,
    });
  }
  const pointed = new Set();
  for (const block of H.find(root, n => n.attrs && n.attrs['data-pointed-at'])) {
    for (const c of H.byTag(block, 'code')) pointed.add(H.text(c).trim());
  }
  for (const [file, rec] of Object.entries(diff.files)) {
    const s = shown.get(file);
    if (!s) {
      if (!pointed.has(file)) {
        problems.push(`${page.id}: ${file} changed in ${unit.stage} but the page neither `
          + `shows it nor says where it is`);
      }
      continue;
    }
    if (s.status !== rec.status) {
      problems.push(`${page.id}: ${file} is marked "${s.status}" but the recorded diff `
        + `says "${rec.status}"`);
    }
    if (s.added !== rec.added.length || s.changed !== rec.changed.length) {
      problems.push(`${page.id}: ${file} is marked ${s.added} added and ${s.changed} `
        + `changed; the recorded diff has ${rec.added.length} and ${rec.changed.length}`);
    }
    const same = (a, b2) => a.length === b2.length
      && a.slice().sort((x, y) => x - y).join() === b2.slice().sort((x, y) => x - y).join();
    if (s.mark && (s.mark.add.length || s.mark.chg.length)) {
      if (!same(s.mark.add, rec.added)) {
        problems.push(`${page.id}: ${file} marks lines [${s.mark.add.join(', ')}] as `
          + `added; the recorded diff says [${rec.added.join(', ')}]`);
      }
      if (!same(s.mark.chg, rec.changed)) {
        problems.push(`${page.id}: ${file} marks lines [${s.mark.chg.join(', ')}] as `
          + `changed; the recorded diff says [${rec.changed.join(', ')}]`);
      }
    }
  }
  for (const file of shown.keys()) {
    if (!diff.files[file]) {
      problems.push(`${page.id}: the page marks ${file}, which is not in `
        + `${unit.stage}'s recorded diff`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 15. verdicts

// Every run a page quotes ends in one line the verifier can check, so a run whose exact
// numbers depend on timing is still checkable.
function verdicts(page) {
  const problems = [];
  const root = H.parse(page.html);
  for (const pre of H.find(root, n => n.tag === 'pre' && H.hasClass(n, 'run'))) {
    const stage = pre.attrs['data-stage'], file = pre.attrs['data-run'];
    const disk = readStageFile(stage, file);
    if (disk === null) continue;
    const line = (disk.match(/^VERDICT: .+$/m) || [])[0];
    if (!line) {
      problems.push(`${page.id}: ${stage}/${file} has no VERDICT line, so nothing can `
        + `re-check it`);
      continue;
    }
    // A verdict that says the run failed is not a verdict a page may quote.
    if (/\bFAIL(ED|URE)?\b/.test(line)) {
      problems.push(`${page.id}: ${stage}/${file} is quoted on the page and its own `
        + `verdict says it failed — "${line.trim()}"`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 16. the sitting

// What the page is, not what the list says it is. Reading the claim off the index
// means a page can grow without limit as long as nobody updates the claim.
function measuredReadMin(html) {
  const main = /<main[\s\S]*?<\/main>/.exec(html);
  if (!main) return null;
  const text = main[0]
    .replace(/<(script|style|svg|pre)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/g, ' ');
  const n = (text.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
  return Math.max(5, Math.round(n / 180));
}

function sitting(page, meta) {
  const unit = units.find(u => u.id === page.id);
  if (!unit || !meta) return ok([]);
  const measured = measuredReadMin(page.html);
  const SLACK = 5;
  if (measured !== null && measured > meta.read + SLACK) {
    return ok([`${page.id}: the unit list says ${meta.read} minutes of reading and the `
      + `page is about ${measured} minutes of it. The cost is what the page is, not `
      + `what the list claims — correct the minutes in plan/units.tsv.`]);
  }
  // No sitting limit (learner ruling 2026-09-25: time does not matter for a unit, and a
  // unit is never split for length). The minutes are shown so the learner can plan; the
  // check above keeps them true.
  return ok([]);
}

// ---------------------------------------------------------------- 17. colour

function colour(page) {
  const problems = [];
  const root = H.parse(page.html);
  // A file is shown as several rows so its notes can sit beside the lines they explain;
  // the file is what has to be coloured, not every row of it.
  const blocks = [...H.byClass(root, 'filebench'), ...H.byClass(root, 'diff'),
    ...H.byClass(root, 'completion')];
  // One highlighted word in ninety lines is not a coloured block. Java carries several
  // keywords or types per line; a floor of one marked token per four lines is far below
  // anything real and still catches a block that has been stripped.
  const FLOOR = 0.25;
  for (const b of blocks) {
    const spans = H.find(b, n =>
      ['kw', 'ty', 'st', 'cm', 'nu', 'an'].some(c => H.hasClass(n, c))).length;
    const lines = H.byTag(b, 'pre')
      .reduce((a, pre) => a + H.text(pre).split('\n').length, 0) || 1;
    if (spans / lines < FLOOR) {
      problems.push(`${page.id}: a block of code is not coloured — ${spans} marked `
        + `${spans === 1 ? 'token' : 'tokens'} across ${lines} lines`
        + (b.attrs['data-file'] ? ` (${b.attrs['data-file']})` : ''));
    }
  }
  for (const pre of H.find(root, n => n.tag === 'pre' && !H.hasClass(n, 'run'))) {
    if (!H.closest(pre, e => blocks.includes(e))) {
      problems.push(`${page.id}: a block of code sits outside any coloured block`);
    }
  }
  return ok(problems);
}

// ------------------------------------------------------- 17a. note anchors

// A note sits beside the lines it explains. When a file is edited and the note's line
// range is not, the range slides quietly: it opens on a blank line, on a stray closing
// brace, or runs on into the line that OPENS the next method. Fourteen of the
// twenty-four ranges on the first four pages had drifted that way with every check
// green, because nothing read the lines a note was actually pointing at. This reads
// them — off the rendered page, which is where the reader meets them.
//
// It asks only about the ENDS of a slice. Whether a note may cover part of a class
// body is a judgment (a note about two fields legitimately stops inside the class), so
// a brace-balance rule was tried and dropped: it flagged five sound anchors.
function noteAnchors(page) {
  const problems = [];
  const root = H.parse(page.html);
  for (const row of H.find(root, n => H.hasClass(n, 'bench-row')
    && H.hasClass(n, 'has-note'))) {
    const pre = H.byTag(row, 'pre')[0];
    if (!pre) continue;
    const lines = H.find(pre, n => n.tag === 'span' && H.hasClass(n, 'fl')).map(fl => {
      const ln = H.find(fl, n => n.tag === 'span' && H.hasClass(n, 'ln'))[0];
      const whole = H.text(fl);
      const num = ln ? H.text(ln) : '';
      return whole.startsWith(num) ? whole.slice(num.length) : whole;
    });
    if (!lines.length) continue;
    const label = H.byClass(row, 'note-lines')[0];
    const where = label ? H.text(label).trim() : 'a note';
    const owner = H.closest(row, e => e.attrs && e.attrs['data-file']);
    const name = owner ? owner.attrs['data-file'] : page.id;
    const first = lines[0].trim();
    const last = lines[lines.length - 1].trim();
    const say = why => problems.push(`${page.id} · ${name}: "${where}" ${why}, so it `
      + `is not beside the lines it explains`);
    if (!first) say('opens on a blank line');
    else if (/^[}\])]+;?$/.test(first)) say('opens on a closing brace');
    if (!last) say('stops on a blank line');
    else if (/\{$/.test(last)) say('runs on into the line that opens the next block');
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 18. figures

function figures(page) {
  const problems = [];
  const root = H.parse(page.html);
  for (const s of H.byTag(root, 'section')) {
    const hasFig = H.byClass(s, 'fig').length || H.byClass(s, 'stepper').length;
    if (!hasFig && !s.attrs['data-nofig']) {
      problems.push(`${page.id} · ${s.attrs.id}: no picture, and no reason given for `
        + `not having one`);
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 19. retrieval

// Per TAUGHT MECHANISM, so a longer unit earns nothing: at least one question the reader
// answers before opening the answer, and at least three points where they produce
// something before being shown it.
function retrieval(page) {
  const problems = [];
  const root = H.parse(page.html);
  const mechanisms = H.find(root, n => n.tag === 'section'
    && n.attrs['data-kind'] === 'mechanism');
  if (!mechanisms.length) return ok(problems);
  for (const s of mechanisms) {
    // A box that asks nothing is not a place where the reader produces anything.
    const A_QUESTION = 25;
    const asks = el => {
      const q = H.byClass(el, 'q')[0];
      if (!q) return false;
      return H.text(q).replace(/Your answer first|Answer it, then open/g, '')
        .trim().length >= A_QUESTION;
    };
    const checks = H.byClass(s, 'check').filter(asks).length;
    const predicts = H.byClass(s, 'predict')
      .filter(n => n.tag === 'div' && asks(n)).length;
    // The stepper says how many questions it asks in an attribute. Counting the
    // attribute counts a promise; the questions live in the recording beside it, so
    // read those and count the ones that actually ask something.
    const stepperPredicts = H.byClass(s, 'stepper').reduce((total, fig) => {
      const script = H.find(fig, n => n.tag === 'script'
        && H.hasClass(n, 'predicts'))[0];
      if (!script) return total;
      let asked = {};
      try { asked = JSON.parse(H.text(script).replace(/<\//g, '</')); } catch (e) { }
      return total + Object.values(asked)
        .filter(q => q && String(q.q || '').trim().length >= A_QUESTION).length;
    }, 0);
    const completions = H.byClass(s, 'completion').length;
    const points = predicts + stepperPredicts + completions;
    if (checks < 1) {
      problems.push(`${page.id} · ${s.attrs.id}: no question the reader answers before `
        + `opening the answer`);
    }
    if (points < 3) {
      problems.push(`${page.id} · ${s.attrs.id}: ${points} points where the reader `
        + `produces something before being shown it; this prep holds itself to 3`);
    }
  }
  return ok(problems);
}

// ------------------------------------------------------- 19a. prediction anchors

// A stepper asks a question BEFORE frame K, counting from zero. Every question on the
// first six steppers was keyed one step early, or further, because the key is easy to
// write as the 1-based operation number, and nothing compared a question to the step it
// was about: all thirty-six checks were green and a person found it by pressing Next.
//
// So each question now says which operation it is about, in a field the reader never
// sees, and this reads the recordings and compares. It cannot know that the words of a
// question describe that operation; what it holds is that the author STATED which one,
// and that the stated one is the frame the key points at, on every track that has it.
function predictAnchors(page) {
  const problems = [];
  const root = H.parse(page.html);
  const unescape = s => s.replace(/<\\\//g, '</');
  for (const fig of H.byClass(root, 'stepper')) {
    const pscript = H.find(fig, n => n.tag === 'script' && H.hasClass(n, 'predicts'))[0];
    if (!pscript) continue;
    const where = `${page.id} · #${fig.attrs.id}`;
    let asked = {};
    try {
      asked = JSON.parse(unescape(H.text(pscript)));
    } catch (e) {
      problems.push(`${where}: the questions are not valid JSON (${e.message})`);
      continue;
    }
    const tracks = H.find(fig, n => n.tag === 'script' && n.attrs['data-rec'])
      .map(s => {
        let frames = [];
        try { frames = JSON.parse(unescape(H.text(s))).frames || []; } catch (e) { }
        return { label: s.attrs['data-label'] || s.attrs['data-rec'], frames };
      });
    for (const [key, ask] of Object.entries(asked)) {
      const at = Number(key);
      if (!ask || typeof ask.about !== 'string' || !ask.about.trim()) {
        problems.push(`${where}: the question keyed ${key} does not say which operation `
          + `it is about, so nothing can check that it is attached to the right step`);
        continue;
      }
      const seen = tracks.filter(t => t.frames[at]);
      if (!seen.length) {
        problems.push(`${where}: the question keyed ${key} points at a frame no track has`);
        continue;
      }
      for (const t of seen) {
        if (t.frames[at].op !== ask.about) {
          problems.push(`${where}: the question keyed ${key} is about "${ask.about}" but `
            + `frame ${at} of "${t.label}" is "${t.frames[at].op}". The key is the frame `
            + `index counting from zero, and the question is asked before that frame runs`);
        }
      }
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 20. say and defend

// The two things that stay inside a teaching unit because they are the mechanism spoken.
function spoken(page) {
  const problems = [];
  const root = H.parse(page.html);
  const mechanisms = H.find(root, n => n.tag === 'section'
    && n.attrs['data-kind'] === 'mechanism');
  const A_SENTENCE = 40;
  for (const s of mechanisms) {
    const says = H.byClass(s, 'say');
    if (!says.length) {
      problems.push(`${page.id} · ${s.attrs.id}: no one sentence to say in the room`);
      continue;
    }
    // An empty box is not a sentence. Measure the words, not the element — and
    // measure the SENTENCE, not the block: the block now also carries the provenance
    // line, which is seventy characters of citation and would pass this on its own
    // while the thing to say in the room was blank.
    for (const say of says) {
      const line = H.find(say, n => n.tag === 'p' && !H.hasClass(n, 'prov'))[0];
      const words = (line ? H.text(line) : '')
        .replace(/^\s*Out loud\s*/, '').trim();
      if (words.length < A_SENTENCE) {
        problems.push(`${page.id} · ${s.attrs.id}: the sentence to say in the room is `
          + `${words.length} characters long — there is nothing there to say`);
      }
    }
  }
  if (mechanisms.length && !H.byClass(root, 'defend').length) {
    problems.push(`${page.id}: nowhere the reader defends aloud what has been decided `
      + `so far`);
  }
  return ok(problems);
}

// ---------------------------------------------------------------- 30. rendered

// A template that reads a field the lesson did not give prints the word "undefined"
// where a heading should be. Six section headings shipped that way across three
// units — past every check, past the browser look, and past a person stepping the
// page — because every check reads the heading's TEXT for what it says and none
// asked whether it was a word at all. So: no text on the page may be one of the
// words a template emits for a missing value. Code and program output are not
// skipped, because a heading written as code would be the same defect.
function rendered(page) {
  const problems = [];
  const root = H.parse(page.html);
  const main = H.find(root, n => n.tag === 'main')[0] || root;
  // The whole page, not only <main>: the "On this page" list sits in the rail, and
  // five units printed "undefined" there for a day after this check first shipped.
  for (const n of H.walk(root)) {
    if (H.isEl(n) || n.raw) continue;
    if (H.closest(n, e => e.tag === 'script' || e.tag === 'style')) continue;
    const m = /(?<![A-Za-z0-9_.])(undefined|NaN|\[object Object\])(?![A-Za-z0-9_])/
      .exec(n.text);
    if (m) {
      problems.push(`${page.id}: "${m[1]}" is rendered as text — a template read a `
        + `field the lesson did not give, in "${n.text.trim().slice(0, 60)}"`);
    }
  }
  // The same failure wearing nothing: a template that prints an empty string for a
  // missing field leaves a heading with no words in it, and that reaches the reader
  // as a gap where a question should be.
  for (const tag of ['h1', 'h2', 'h3', 'h4']) {
    for (const h of H.byTag(main, tag)) {
      if (!H.text(h).trim()) {
        problems.push(`${page.id}: an empty <${tag}> — a template read a field the `
          + `lesson did not give, and printed nothing for it`);
      }
    }
  }
  // And a link in the "On this page" list with no words in it.
  for (const list of H.byClass(root, 'toc')) {
    for (const a of H.byTag(list, 'a')) {
      if (!H.text(a).trim()) {
        problems.push(`${page.id}: a link in the "On this page" list has no words — `
          + `a template read a section label the lesson did not give`);
      }
    }
  }
  return ok(problems);
}

// ---------------------------------------------------------------- cache3 links
// Every reference to the earlier prep is a relative link that opens its page.
//   1. the link resolves to a file that exists on disk
//   2. its #fragment is an id present in that file
//   3. a visible mention of a cache3 unit or stage sits inside such a link
//   4. no link into cache3 is absolute
const C3_ROOT = path.resolve(ROOT, '..', '..', 'cache3', 'prep');
function cache3Links(page) {
  const problems = [];
  const root = H.parse(page.html);
  for (const a of H.byTag(root, 'a')) {
    const href = a.attrs.href || '';
    if (!/cache3/.test(href)) continue;
    if (/^(?:[a-z]+:|\/)/i.test(href)) {
      problems.push(page.id + ': a link into cache3 is absolute (' + href + '); write it with c3()');
      continue;
    }
    const m = href.match(/^\.\.\/\.\.\/cache3\/prep\/([^#]+)(?:#(.+))?$/);
    if (!m) {
      problems.push(page.id + ': a link into cache3 has an unexpected form (' + href + ')');
      continue;
    }
    const file = path.join(C3_ROOT, m[1]);
    if (!fs.existsSync(file)) {
      problems.push(page.id + ': ' + href + ' — no such file in cache3');
      continue;
    }
    if (m[2] && !fs.readFileSync(file, 'utf8').includes(' id="' + m[2] + '"')) {
      problems.push(page.id + ': ' + href + ' — cache3\'s ' + m[1]
        + ' has no element with id "' + m[2] + '"');
    }
  }
  const SKIP_TAG = new Set(['script', 'style', 'title', 'code', 'pre']);
  for (const n of H.walk(root)) {
    if (H.isEl(n) || n.raw) continue;
    if (H.closest(n, e => SKIP_TAG.has(e.tag))) continue;
    if (H.closest(n, e => e.tag === 'a' && /cache3/.test(e.attrs.href || ''))) continue;
    const t = n.text || '';
    if (/\bcache3\b/i.test(t) || /\bstage-(?:2[0-9]|3[0-7])-[a-z0-9]+\b/.test(t)) {
      problems.push(page.id + ': the earlier prep is named in plain words, not as a link — "'
        + t.trim().slice(0, 80) + '"');
    }
  }
  return ok(problems);
}

module.exports = {
  perPage: {
    cache3Links,
    frames, adjacentCode, offline, numbers, drills, bookkeeping, readability,
    orientation, headings, roundCraft, fileEquality, stageDiff, verdicts, colour,
    figures, retrieval, spoken, provenance, producedBy, noteAnchors, predictAnchors,
    rendered,
  },
  perPageWithMeta: { sitting },
  allPages: { terms, coverage },
  GRADE_CEILING,
};
