'use strict';
// The components every page is made of. Each returns an HTML string.
//
// Nothing here fetches anything. Source, run output and recordings are read from the
// stage folders at build time, so what a page shows is what is on disk — and a gate
// checks that, rather than trusting it.

const src = require('./src');

const esc = s => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------------------------------------------------------------- inline helpers

/** A term taught here. The term ledger is generated from these, never hand-kept. */
const t = (term, shown) => `<dfn data-term="${esc(term)}">${esc(shown || term)}</dfn>`;
/**
 * A literal: a name from the code, a method, a value.
 *
 * It refuses to render a measurement. A number with a unit is a claim about a run, not
 * a literal, and inline code is the one place the numbers check cannot see. Making the
 * component refuse is better than catching it afterwards: the defect cannot be built.
 */
const MEASUREMENT = new RegExp('^\\s*[\\d.,]+\\s*(%|per ?cent|ms|sec|secs|seconds'
  + '|MB|KB|GB|x|times|hits|misses|entries|threads|nodes|calls|reads|writes)\\s*$', 'i');
const k = s => {
  if (MEASUREMENT.test(String(s))) {
    throw new Error(`k(${JSON.stringify(s)}) is a measurement, not a literal — use `
      + `n(value, stage, runFile) so it traces to the run that produced it`);
  }
  return `<code>${esc(s)}</code>`;
};
/** A number that came out of a run. The gate checks it is really in that file. */
const n = (value, stage, file) =>
  `<data class="n" data-stage="${esc(stage)}" data-run="${esc(file)}"`
  + ` value="${esc(value)}">${esc(value)}</data>`;
/** A number that is a GIVEN of the example — capacity 3, key 1 — not a measurement. */
const g = value => `<data class="given" value="${esc(value)}">${esc(value)}</data>`;
const p = (...parts) => `<p>${parts.join(' ')}</p>`;
const ul = items => `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const ol = items => `<ol>${items.map(i => `<li>${i}</li>`).join('')}</ol>`;
/** A numbered walk. Each step is one grid cell, so inline code never breaks the grid. */
const steps = items =>
  `<ol class="steps">${items.map(i => `<li><span>${i}</span></li>`).join('')}</ol>`;
const table = (head, rows) =>
  `<div class="tablewrap"><table class="t"><thead><tr>`
  + head.map(h => `<th>${h}</th>`).join('')
  + `</tr></thead><tbody>`
  + rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')
  + `</tbody></table></div>`;

// ---------------------------------------------------------------- Java colouring

const KW = new Set(('abstract assert boolean break byte case catch char class const '
  + 'continue default do double else enum extends final finally float for goto if '
  + 'implements import instanceof int interface long native new package private '
  + 'protected public return short static strictfp super switch synchronized this '
  + 'throw throws transient try void volatile while var record sealed permits yield '
  + 'null true false').split(' '));

function highlightJava(line) {
  let out = '', i = 0;
  const N = line.length;
  while (i < N) {
    const c = line[i], d = line[i + 1];
    if (c === '/' && (d === '/' || d === '*')) {
      out += `<span class="cm">${esc(line.slice(i))}</span>`; break;
    }
    if (c === '*' && /^\s*\*/.test(line)) {
      out += `<span class="cm">${esc(line.slice(i))}</span>`; break;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < N && line[j] !== c) { if (line[j] === '\\') j++; j++; }
      j++;
      out += `<span class="st">${esc(line.slice(i, j))}</span>`; i = j; continue;
    }
    if (c === '@' && /[A-Za-z]/.test(d || '')) {
      let j = i + 1;
      while (j < N && /[A-Za-z0-9_]/.test(line[j])) j++;
      out += `<span class="an">${esc(line.slice(i, j))}</span>`; i = j; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i;
      while (j < N && /[A-Za-z0-9_$]/.test(line[j])) j++;
      const w = line.slice(i, j);
      if (KW.has(w)) out += `<span class="kw">${w}</span>`;
      else if (/^[A-Z]/.test(w)) out += `<span class="ty">${w}</span>`;
      else out += esc(w);
      i = j; continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < N && /[0-9_.xXa-fA-FlL]/.test(line[j])) j++;
      out += `<span class="nu">${esc(line.slice(i, j))}</span>`; i = j; continue;
    }
    out += esc(c); i++;
  }
  return out;
}

// A block comment spans lines, so colouring line by line needs to know it is inside one.
function highlightBlock(lines) {
  let inComment = false;
  return lines.map(line => {
    if (inComment) {
      const end = line.indexOf('*/');
      if (end < 0) return `<span class="cm">${esc(line)}</span>`;
      inComment = false;
      return `<span class="cm">${esc(line.slice(0, end + 2))}</span>`
        + highlightJava(line.slice(end + 2));
    }
    const open = line.indexOf('/*');
    if (open >= 0 && line.indexOf('*/', open) < 0) {
      inComment = true;
      return highlightJava(line.slice(0, open))
        + `<span class="cm">${esc(line.slice(open))}</span>`;
    }
    return highlightJava(line);
  });
}

// ---------------------------------------------------------------- a whole file

const anchor = s => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');

/**
 * ONE WHOLE FILE, with the lines this stage added or changed marked from the recorded
 * diff, and notes beside the lines they explain.
 *
 *   fileBench({ stage, file, unit, notes:[{lines:'12-19', text}], run })
 *
 * A new file is marked new and every line reads as added; a changed file is shown whole
 * with only its changed lines marked; an unchanged file carried from an earlier stage is
 * marked so and nothing in it is highlighted. The marks are COMPUTED — this function
 * cannot draw one the diff does not contain.
 */
function fileBench(o) {
  const text = src.readSource(o.stage, o.file);
  const lines = text.replace(/\n$/, '').split('\n');
  const diff = src.readDiff(o.stage);
  // A file under lab/ is not part of the product, so it is not in the recorded diff:
  // a wrong version, a driver, a reference answer. It is still shown whole where it
  // teaches — it just carries no marks, because there is nothing for a mark to mean.
  const isLab = o.file.startsWith('lab/');
  const record = diff.files[o.file] || (isLab
    ? { status: 'lab', lines: lines.length, added: [], changed: [], removed: 0 }
    : null);
  if (!record) {
    throw new Error(`${o.file} is not in ${o.stage}'s recorded diff`);
  }
  const added = new Set(record.added);
  const changed = new Set(record.changed);
  const coloured = highlightBlock(lines);
  // PATCH3-WAS: the line a changed line replaced, and the blocks removed outright, from the
  // recorded diff. Rendered hidden as SIBLINGS of the line (never inside it, so the line's own
  // text still equals the file); a click on the changed line or on the marker shows them.
  const wasOf = record.was || {};
  // PATCH4-FOLD: a removed block next to a changed line opens with that line, in the old order
  // (lines removed just above it first, then the line it replaced, then lines removed just
  // below). Only a block with no changed line beside it keeps a marker of its own.
  const oldOf = new Map();           // changed line number -> the old lines it stands for
  for (const no of Object.keys(wasOf)) oldOf.set(+no, [wasOf[no]]);
  const goneAfter = new Map();
  for (const g of (record.gone || [])) {
    if (oldOf.has(g.after + 1)) oldOf.set(g.after + 1, [...g.lines, ...oldOf.get(g.after + 1)]);
    else if (oldOf.has(g.after)) oldOf.set(g.after, [...oldOf.get(g.after), ...g.lines]);
    else goneAfter.set(g.after, g.lines);
  }
  const goneBlock = ls => `<span class="gone" tabindex="0" role="button" aria-expanded="false"`
    + ` title="click to see what was removed here">`
    + `<span class="gone-n">${ls.length} line${ls.length === 1 ? '' : 's'} left here</span>`
    + ls.map(l => `<span class="was">${esc(l)}</span>`).join('') + `</span>`;

  const notes = (o.notes || [])
    .map(nt => ({ ...nt, range: parseRange(nt.lines) }))
    .sort((a, b) => a.range[0] - b.range[0]);

  const rows = [];
  let cur = 1;
  const end = lines.length;
  for (const nt of notes) {
    if (nt.range[0] > cur) rows.push({ from: cur, to: nt.range[0] - 1, note: null });
    rows.push({ from: nt.range[0], to: Math.min(nt.range[1], end), note: nt });
    cur = Math.min(nt.range[1], end) + 1;
  }
  if (cur <= end) rows.push({ from: cur, to: end, note: null });

  // A file the stage ADDS is shown whole and left alone: the badge already says it is
  // new, and painting every one of its lines would be a wall of colour that says
  // nothing. Only a file the stage CHANGES carries marks, which is what they are for.
  const mark = record.status === 'changed';

  const body = rows.map(r => {
    const code = [];
    for (let no = r.from; no <= r.to; no++) {
      const cls = !mark ? ''
        : added.has(no) ? ' add' : changed.has(no) ? ' chg' : ' same';
      const hasWas = mark && changed.has(no) && oldOf.has(no);
      if (mark && no === 1 && goneAfter.has(0)) code.push(goneBlock(goneAfter.get(0)));
      code.push(`<span class="fl${cls}"`
        + (hasWas ? ` tabindex="0" role="button" aria-expanded="false"`
          + ` title="click to see what was here before"` : '')
        + `><span class="ln" data-n="${no}">${no}</span>`
        + `${coloured[no - 1]}</span>`);
      if (hasWas) code.push(`<span class="was-grp">`
        + oldOf.get(no).map(l => `<span class="was">${esc(l)}</span>`).join('') + `</span>`);
      if (mark && goneAfter.has(no)) code.push(goneBlock(goneAfter.get(no)));
    }
    // Each line is its own block; the newlines between them collapse because the
    // surrounding pre has its white-space normalised. Keeping them means the file
    // still copies out of the page with its line breaks intact.
    return `<div class="bench-row${r.note ? ' has-note' : ''}">`
      + `<pre class="code" tabindex="0"><code>${code.join('\n')}</code></pre>`
      + (r.note
        ? `<div class="note"><span class="note-lines">lines ${r.from}`
          + `${r.to > r.from ? '–' + r.to : ''}</span>${r.note.text}</div>`
        : '<div class="note note-empty" aria-hidden="true"></div>')
      + `</div>`;
  }).join('');

  const badge = record.status === 'new' ? 'new'
    : record.status === 'changed' ? 'modified'
      : record.status === 'lab' ? 'lab' : 'unchanged';
  const counts = record.status === 'new'
    ? `${record.lines} lines, all of it new here`
    : record.status === 'changed'
      ? `${record.added.length} added, ${record.changed.length} changed, `
        + `${record.removed} gone · `
        + `${record.lines - record.added.length - record.changed.length} lines as before`
      : record.status === 'lab'
        ? `${record.lines} lines, in this stage's lab — not part of what you hand over`
        : `not touched since ${diff.previous}`;
  // The key only means something where there is something to key: a file that was
  // added carries no marks, so it gets no legend either.
  const key = record.status !== 'changed' ? ''
    : `<p class="fl-key"><span class="k-add">added in this stage</span>`
      + `<span class="k-chg">changed in this stage</span>`
      + `<span class="k-same">as it was before</span>`
      + (Object.keys(wasOf).length || goneAfter.size
        ? `<span class="k-was">click a changed line to see what was there before`
          + (goneAfter.size ? `; “lines left here” marks lines removed with no changed line beside them` : '')
          + ` (all shown when printed)</span>` : '')
      + `</p>`;
  const receipt = o.run
    ? `<a class="receipt" href="#run-${anchor(o.stage + '-' + o.run)}">`
      + `compiled and run · javac ${javacVersion(o.stage, o.run)}</a>`
    : '';

  return `<div class="filebench" data-stage="${esc(o.stage)}" data-file="${esc(o.file)}"`
    + ` data-status="${record.status}" data-added="${record.added.length}"`
    + ` data-changed="${record.changed.length}">`
    + `<div class="bench-head"><span class="file">${esc(o.stage)}/${esc(o.file)}</span>`
    + `<span class="badge ${badge}">${badge === 'lab' ? 'not the product' : badge}</span>`
    + `<span class="counts">${counts}</span>${receipt}</div>`
    + body + key + `</div>`;
}

function parseRange(r) {
  const [a, b] = String(r).split('-').map(Number);
  return [a, b || a];
}

/** The compiler that actually built this stage, read out of its own compile record. */
function javacVersion(stage, file) {
  const m = src.readRun(stage, file).match(/javac (?:javac )?(\d+)/);
  return m ? m[1] : '?';
}

/** The sentence between two files: what happens after this one, before the next. */
const flow = text => `<p class="flow">${text}</p>`;

/** A file this unit only points at, because it is plumbing rather than teaching. */
function pointedAt(stage, items) {
  return `<div class="flow" data-pointed-at="${esc(stage)}">`
    + `<p><b>Also in this stage, not shown here:</b></p>`
    + `<ul>${items.map(i => `<li><code>${esc(i.file)}</code> — ${i.why}</li>`).join('')}</ul>`
    + `</div>`;
}

// ---------------------------------------------------------------- broken beside fixed

function diffLines(a, b) {
  const n1 = a.length, m = b.length;
  const L = [];
  for (let i = 0; i <= n1; i++) L.push(new Int32Array(m + 1));
  for (let i = n1 - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1
        : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n1 && j < m) {
    if (a[i] === b[j]) { ops.push(['same', i, j]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { ops.push(['del', i, -1]); i++; }
    else { ops.push(['add', -1, j]); j++; }
  }
  while (i < n1) ops.push(['del', i++, -1]);
  while (j < m) ops.push(['add', -1, j++]);
  return ops;
}

function slice(stage, file, from, to) {
  const all = src.readSource(stage, file).replace(/\n$/, '').split('\n');
  const a = from ? from - 1 : 0, b = to || all.length;
  return { lines: all.slice(a, b), start: a + 1 };
}

/** The broken version beside the fixed one, with only the differing lines marked. */
function diffBench(o) {
  const A = slice(o.broken.stage, o.broken.file, o.broken.from, o.broken.to);
  const B = slice(o.fixed.stage, o.fixed.file, o.fixed.from, o.fixed.to);
  const B2 = B;
  const ops = diffLines(A.lines, B.lines);
  const left = [], right = [], changedL = [], changedR = [];
  const row = (l, num, cls) =>
    `<span class="dl ${cls}"><span class="ln">${num}</span>${highlightJava(l)}</span>`;
  for (const [op, i, j] of ops) {
    if (op === 'same') {
      left.push(row(A.lines[i], A.start + i, ''));
      right.push(row(B.lines[j], B.start + j, ''));
    } else if (op === 'del') {
      left.push(row(A.lines[i], A.start + i, 'del'));
      right.push('<span class="dl pad"> </span>');
      changedL.push(A.start + i);
    } else {
      left.push('<span class="dl pad"> </span>');
      right.push(row(B.lines[j], B.start + j, 'add'));
      changedR.push(B.start + j);
    }
  }
  const marks = `<p class="diff-marks">Marked: `
    + `${changedL.length ? `${o.broken.word || 'broken'} ${compact(changedL)}` : 'nothing removed'}; `
    + `${changedR.length ? `${o.fixed.word || 'fixed'} ${compact(changedR)}` : 'nothing added'}. `
    + `Every other line is the same code.</p>`;
  // Side by side, a column holds 65 characters; the target's lines run to 84. A pair with any
  // wider line is stacked, broken above fixed, each at the full width, so nothing scrolls.
  const DIFF_COLUMN = 65;
  const widest = Math.max(0, ...A.lines.map(l => l.length), ...B.lines.map(l => l.length));
  const layout = widest > DIFF_COLUMN ? 'diff stacked' : 'diff';
  return `<div class="${layout}" data-broken="${esc(o.broken.file)}"`
    + ` data-broken-stage="${esc(o.broken.stage)}"`
    + ` data-broken-from="${A.start}" data-broken-to="${A.start + A.lines.length - 1}"`
    + ` data-fixed-from="${B2.start}" data-fixed-to="${B2.start + B2.lines.length - 1}"`
    + ` data-fixed-stage="${esc(o.fixed.stage)}"`
    + ` data-fixed="${esc(o.fixed.file)}">`
    + `<div class="diff-col diff-broken"><div class="bench-head"><span class="file">`
    + `${esc(o.broken.label || 'broken')} · ${esc(o.broken.file)}</span></div>`
    + `<pre class="code" tabindex="0"><code>${left.join('\n')}</code></pre></div>`
    + `<div class="diff-col diff-fixed"><div class="bench-head"><span class="file">`
    + `${esc(o.fixed.label || 'fixed')} · ${esc(o.fixed.file)}</span></div>`
    + `<pre class="code" tabindex="0"><code>${right.join('\n')}</code></pre></div>`
    + `</div>${marks}`;
}

function compact(xs) {
  const out = [];
  let s = xs[0], e = xs[0];
  for (let i = 1; i <= xs.length; i++) {
    if (xs[i] === e + 1) { e = xs[i]; continue; }
    out.push(s === e ? `${s}` : `${s}–${e}`);
    s = e = xs[i];
  }
  return out.join(', ');
}

// ---------------------------------------------------------------- a run, verbatim

function run(o) {
  const text = src.readRun(o.stage, o.file).replace(/\n$/, '');
  const lines = text.split('\n');
  const from = o.from ? o.from - 1 : 0;
  const to = o.to || lines.length;
  const shown = lines.slice(from, to).join('\n');
  return `<figure class="runout" id="run-${anchor(o.stage + '-' + o.file)}">`
    + `<figcaption>what ${o.by ? '<span class="file">' + esc(o.by) + '</span>' : 'the program'}`
    + ` printed · <span class="file">${esc(o.stage)}/${esc(o.file)}</span>`
    + `${o.caption ? ' · ' + o.caption : ''}</figcaption>`
    + `<pre class="run" data-stage="${esc(o.stage)}" data-run="${esc(o.file)}"`
    + ` data-by="${esc(o.by || '')}"`
    + ` data-from="${from + 1}" data-to="${to}">${esc(shown)}</pre></figure>`;
}

// ---------------------------------------------------------------- stepper

/** State over time, stepped one change at a time, drawn from a real recording. */
function stepper(o) {
  const tracks = o.tracks.map(tr =>
    `<script type="application/json" data-rec="${esc(tr.rec)}"`
    + ` data-stage="${esc(tr.stage)}" data-by="${esc(tr.by || '')}"`
    + ` data-label="${esc(tr.label)}">`
    + src.readRun(tr.stage, tr.rec).replace(/<\//g, '<\\/') + `</script>`).join('');
  // Named on the page, beside the recording — not only in an attribute nobody reads.
  const producedBy = `<p class="prov">recorded by `
    + o.tracks.map(tr => `<span class="file">${esc(tr.by || '?')}</span>`
      + ` (${esc(tr.label)})`).join(', ') + `</p>`;
  const predicts = o.predicts || {};
  return `<figure class="stepper" id="${esc(o.id)}"`
    + ` data-predicts="${Object.keys(predicts).length}" tabindex="0">`
    + producedBy
    + tracks
    + `<script type="application/json" class="predicts">`
    + JSON.stringify(predicts).replace(/<\//g, '<\\/') + `</script>`
    + `<figcaption>${o.caption || ''} <span class="muted">Step with the buttons, or `
    + `with the left and right arrow keys.</span></figcaption>`
    + `<div class="stepper-ui" role="group" aria-label="stepper"></div></figure>`;
}

// ---------------------------------------------------------------- retrieval

/** Answer before the reveal. */
const predict = o =>
  `<div class="predict"><p class="q"><span class="tag">Your answer first</span> ${o.q}</p>`
  + `<label class="guess">Type it <input type="text" id="${esc(o.id)}"`
  + ` autocomplete="off"></label><button type="button" class="reveal">Show mine</button>`
  + `<div class="a" hidden data-keys="${esc(o.keys || '')}">`
  + `<span class="tag">Mine</span> ${o.a}</div></div>`;

/** A question the reader answers before opening the answer. */
const check = o =>
  `<div class="check"><p class="q"><span class="tag">Answer it, then open</span> ${o.q}</p>`
  + `<button type="button" class="reveal">Open the answer</button>`
  + `<div class="a" hidden>${o.a}</div></div>`;

/** The one sentence for this mechanism, in the register the room hears.
 *
 * It carries where it came from, because the learner SAYS this in a room and can be
 * asked "how do you know?". Three answers are allowed and they are not the same kind
 * of thing: MEASURED rests on a number this build produced and names the run; SOURCED
 * rests on the research and names the file; KIT PRACTICE is how this preparation says
 * it, which is worth saying plainly rather than letting it pass as a fact.
 */
const SAY_FROM = ['measured', 'sourced', 'kit practice'];
const say = (text, prov) => {
  const p = prov || {};
  const from = p.from || '';
  const ev = p.run || p.source || '';
  const label = from === 'measured'
    ? `Measured — <span class="file">${esc(p.stage || '')}/${esc(ev)}</span>`
    : from === 'sourced'
      ? `Sourced — <span class="file">${esc(ev)}</span>`
      : from === 'kit practice'
        ? 'Kit practice — how this preparation puts it, not a finding about the world'
        : '';
  return `<div class="say" data-part="say" data-from="${esc(from)}"`
    + ` data-evidence="${esc(ev)}" data-evidence-stage="${esc(p.stage || '')}">`
    + `<span class="tag">Out loud</span><p>${text}</p>`
    + `<p class="prov">${label}</p></div>`;
};

/** Everything decided so far, defended aloud before reading on. */
const defend = o =>
  `<div class="defend" data-part="defend"><p><span class="tag">Before you read on</span>`
  + `${o.lead}</p>${ul(o.items)}`
  + `<p class="muted">${o.note || 'Say them out loud, in full sentences, before '
    + 'you look at anything below. If one will not come, that is the one to re-read.'}</p></div>`;

/** The decisions this code embodies, each with its value and the run that shows it. */
function decisions(o) {
  return `<div class="decisions" data-part="decisions"><h4>${o.title}</h4>`
    + table(['the question this code answers', 'what it decided', 'and you can see it in'],
      o.rows)
    + `<p class="where">${o.where}</p></div>`;
}

// ---------------------------------------------------------------- figure

const figure = o =>
  `<figure class="fig" data-part="figure"><div class="fig-body">${o.svg}</div>`
  + `<figcaption>${o.caption}</figcaption></figure>`;

// ---------------------------------------------------------------- drills

/** The same code with some lines blanked, to be filled from memory. */
function completion(o) {
  const { lines, start } = slice(o.stage, o.file, o.from, o.to);
  const blank = new Set(o.blank);
  const answers = {};
  const coloured = highlightBlock(lines);
  const rows = lines.map((l, idx) => {
    const num = start + idx;
    if (blank.has(num)) {
      answers[num] = l.trim();
      const indent = l.match(/^\s*/)[0];
      return `<span class="ln">${num}</span>${indent}<input class="blank"`
        + ` data-n="${num}" type="text" spellcheck="false" autocomplete="off"`
        + ` aria-label="line ${num}">`;
    }
    return `<span class="ln">${num}</span>${coloured[idx]}`;
  }).join('\n');
  const enc = Buffer.from(JSON.stringify(answers)).toString('base64');
  return `<div class="completion" data-answers="${enc}" data-file="${esc(o.file)}"`
    + ` data-stage="${esc(o.stage)}">`
    + `<div class="bench-head"><span class="file">${esc(o.file)} · lines ${start}–`
    + `${start + lines.length - 1} · ${blank.size} lines left blank</span></div>`
    + `<pre class="code" tabindex="0"><code>${rows}</code></pre>`
    + `<div class="drill-bar"><button type="button" class="grade">Check my lines</button>`
    + `<span class="result" aria-live="polite"></span>`
    + `${o.hint ? `<span class="hint">${o.hint}</span>` : ''}</div></div>`;
}

/** The cold attempt: a clock, a prompt you can print, and a grader that can fail. */
function cold(o) {
  // A unit that changes no product code has no stage of its own, and its grader
  // lives in the lab of the stage it studies. The block says which, so nothing has
  // to infer it from the unit.
  return `<div class="cold" data-grader="${esc(o.grader)}"`
    + (o.stage ? ` data-stage="${esc(o.stage)}"` : '')
    + ` data-selftest="${esc(o.selftest || '')}">`
    + `<p class="q"><span class="tag">Cold, on the clock · ${g(o.minutes)} min</span>`
    + ` ${o.prompt}</p>`
    + `<div class="timer" data-minutes="${o.minutes}">`
    + `<span class="clock" aria-live="off">${String(o.minutes).padStart(2, '0')}:00</span>`
    + `<button type="button" class="start">Start</button>`
    + `<button type="button" class="pause" hidden>Pause</button>`
    + `<button type="button" class="reset">Reset</button></div>`
    + `<p>Then grade it: ${k('bash ' + o.grader)} — it compiles your file against the `
    + `checks and prints either every check that passed or the first one that did not.`
    // No self-test sentence when a unit has none (ruling 2026-10-02: no planted defects).
    + (o.selftest ? ` The grader is itself tested: ${k('bash ' + o.selftest)} runs it `
      + `against the reference answer, which must pass, and against deliberately broken `
      + `ones, which must fail.` : '') + `</p>`
    + `<details class="print"><summary>The prompt on its own, to print</summary>`
    + `<div class="printable">${ul(o.print)}</div>`
    + `<button type="button" class="doprint">Print this</button></details></div>`;
}

/** The three rungs, named, so the reader knows where they are. */
const ladder = rungs =>
  `<div class="ladder">${rungs.map(r => `<div><b>${r.name}</b>${r.text}</div>`).join('')}</div>`;

// ---------------------------------------------------------------- rehearsal

function dialogue(turns) {
  return `<div class="dialogue">` + turns.map(x => {
    if (x.beat) return `<p class="beat">${esc(x.beat)}</p>`;
    if (x.code) return `<div class="turn code">${x.code}</div>`;
    const me = x.who === 'you';
    return `<div class="turn${me ? ' c' : ''}"><span class="who">`
      + `<b>${me ? 'you' : 'them'}</b>`
      + `${x.at ? `<time>${esc(x.at)}</time>` : ''}</span>`
      + `<p>${x.text}</p></div>`;
  }).join('') + `</div>`;
}

const rubric = items =>
  `<ul class="rubric">${items.map((i, idx) =>
    `<li><input type="checkbox" id="rb-${idx}"><label for="rb-${idx}">${i}</label></li>`)
    .join('')}</ul><p class="rubric-score"></p>`;

// ---------------------------------------------------------------- unit end

const card = o =>
  `<aside class="card" data-part="card"><h3>Take this with you</h3><dl>`
  + `<dt>The one thing</dt><dd>${o.one}</dd>`
  + `<dt>Say it</dt><dd>${o.say}</dd>`
  + `<dt>Carries forward</dt><dd>${o.carries}</dd>`
  + `<dt>Reverses</dt><dd>${o.reverses}</dd></dl></aside>`;

/**
 * A link that opens a page of the earlier cache prep (cache3), at one of its sections.
 *   c3('u35', 'tiers', 'the two-tier cache')
 * A file of its code: c3file('stage-30-tiers/services/TieredCache.java', 'TieredCache').
 * Never hand-type such a link; the cache3Links check reads the data-c3 mark.
 */
const c3 = (unit, section, words) =>
  `<a class="c3" data-c3="${esc(unit)}" href="../../cache3/prep/${esc(unit)}.html`
  + `${section ? '#' + esc(section) : ''}">${esc(words)}</a>`;
const c3file = (file, words) =>
  `<a class="c3" data-c3="file" href="../../cache3/prep/code/stages/${esc(file)}">`
  + `${esc(words || file)}</a>`;

module.exports = {
  c3, c3file,
  esc, t, k, n, g, p, ul, ol, steps, table, highlightJava, highlightBlock,
  fileBench, flow, pointedAt, diffBench, run, stepper, predict, check, say, defend,
  decisions, figure, completion, cold, ladder, dialogue, rubric, card, anchor,
};
