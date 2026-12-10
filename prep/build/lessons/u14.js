'use strict';
// Unit 14: the stack, defended. No stage: no product code changes. Every claim the
// defence makes is checked by prep/drills/u14/receipts.js against the sixteen stage
// folders and their recorded diffs (runs/receipts.txt), and four weak points are made
// to show themselves by prep/drills/u14/lab/Owned.java (runs/owned.txt). Every number
// and every file:line on this page is read from those runs at build time; none is
// typed here. The written rep is graded by prep/drills/u14/grade.js.

const fs = require('fs');
const path = require('path');
const src = require('../src');
const {
  c3, esc, t, k, n, g, p, ul, table, highlightBlock, flow, run, stepper, predict, check,
  say, defend, figure, completion, ladder, dialogue,
} = require('../dsl');

const D = '../../drills/u14';
const ROOT = path.resolve(__dirname, '..', '..', 'drills', 'u14');
const S = 'stage-16-durable';
const CACHE = 'services/Cache.java';
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'runs', 'receipts.json'), 'utf8'));
const T = R.totals;

// What the reader sees is the path from the prep's root, not from the stage folders.
const vis = html => html.replace(/class="file">\.\.\/\.\.\/drills\//g,
  'class="file">prep/drills/');
const text = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')
  .replace(/\n$/, '').split('\n');

/** Part of a recorded run: from the line that starts with `a` to just before `b`. */
function drun(file, by, a, b) {
  const ls = text('runs/' + file);
  let from = 1, to = ls.length;
  if (a) {
    from = ls.findIndex(l => l.startsWith(a)) + 1;
    if (!from) throw new Error(`u14: ${file} has no line starting "${a}"`);
  }
  if (b) {
    const end = ls.findIndex((l, i) => i >= from && l.startsWith(b));
    if (end < 0) throw new Error(`u14: ${file} has no line starting "${b}" after "${a}"`);
    to = end;
  }
  while (to > from && !ls[to - 1].trim()) to--;
  return vis(run({ stage: D, file: 'runs/' + file, by, from, to }));
}
const BY = 'receipts.js';
const OWNED = 'lab/Owned.java';
/** A number out of receipts.txt (or another run of this unit). */
const N = (value, file) => n(String(value), D, 'runs/' + (file || 'receipts.txt'));
const MEASURED = { from: 'measured', stage: D, run: 'runs/receipts.txt' };
const SEEN = { from: 'measured', stage: D, run: 'runs/owned.txt' };
const SOURCED = { from: 'sourced', source: 'research/DELTA.md' };
const KIT = { from: 'kit practice' };
const said = (t, prov) => vis(say(t, prov));
/** The file and line that carries a decision, as receipts.js found it. */
const at = id => {
  if (!R.where[id]) throw new Error(`u14: receipts.json has no ${id}`);
  return k(R.where[id].cite);
};
const weakAt = id => k(R.weak[id].cite);

// The 1-based number of the first line, at or after `from`, that holds the needle.
const FINAL = src.readSource(S, CACHE).replace(/\n$/, '').split('\n');
// A needle that starts with "=" must be the whole line.
function lineAt(lines, needle, from) {
  const whole = needle.startsWith('=');
  const want = whole ? needle.slice(1) : needle;
  const i = lines.findIndex((l, idx) => idx >= (from || 0)
    && (whole ? l === want : l.includes(want)));
  if (i < 0) throw new Error(`u14: no line holds "${needle}"`);
  return i + 1;
}

/**
 * A method of the last stage's Cache.java, as it stands on disk, with notes beside
 * the lines they are about. `from` and `to` and each note are found by their text, so
 * a note cannot slide off its line.
 */
function slice(o) {
  const lines = o.file ? src.readSource(S, o.file).replace(/\n$/, '').split('\n') : FINAL;
  const file = o.file || CACHE;
  const from = lineAt(lines, o.from);
  const to = lineAt(lines, o.to, from);
  const coloured = highlightBlock(lines.slice(from - 1, to));
  const notes = (o.notes || []).map(nt => {
    const a = lineAt(lines, nt.from, from - 1);
    return { a, b: nt.to ? lineAt(lines, nt.to, a - 1) : a, text: nt.text };
  }).sort((x, y) => x.a - y.a);
  const rows = [];
  let cur = from;
  for (const nt of notes) {
    if (nt.a > cur) rows.push({ a: cur, b: nt.a - 1 });
    rows.push(nt);
    cur = nt.b + 1;
  }
  if (cur <= to) rows.push({ a: cur, b: to });
  const body = rows.map(r => {
    const code = [];
    for (let no = r.a; no <= r.b; no++) {
      code.push(`<span class="dl"><span class="ln">${no}</span>${coloured[no - from]}</span>`);
    }
    return `<div class="bench-row${r.text ? ' has-note' : ''}">`
      + `<pre class="code" tabindex="0"><code>${code.join('\n')}</code></pre>`
      + (r.text ? `<div class="note"><span class="note-lines">lines ${r.a}`
        + `${r.b > r.a ? '–' + r.b : ''}</span>${r.text}</div>`
        : '<div class="note note-empty" aria-hidden="true"></div>')
      + `</div>`;
  }).join('');
  return `<div class="diff stacked" data-fixed="${esc(file)}" data-fixed-stage="${S}"`
    + ` data-fixed-from="${from}" data-fixed-to="${to}"><div class="diff-col">`
    + `<div class="bench-head"><span class="file">${S}/${esc(file)} · lines ${from}–${to}`
    + `</span><span class="counts">as it stands in the last stage</span></div>`
    + `${body}</div></div>`;
}

/** A timed rep. `seconds` is what the clock starts at. */
function rep(o) {
  const mm = String(Math.floor(o.seconds / 60)).padStart(2, '0');
  const ss = String(o.seconds % 60).padStart(2, '0');
  return `<div class="cold" data-grader="grade.sh" data-stage="${D}" data-selftest="">`
    + `<p class="q"><span class="tag">${o.tag}</span> ${o.prompt}</p>`
    + `<div class="timer" data-minutes="${o.seconds / 60}">`
    + `<span class="clock" aria-live="off">${mm}:${ss}</span>`
    + `<button type="button" class="start">Start</button>`
    + `<button type="button" class="pause" hidden>Pause</button>`
    + `<button type="button" class="reset">Reset</button></div>`
    + o.how
    + `<details class="print"><summary>The prompt on its own, to print</summary>`
    + `<div class="printable">${ul(o.print)}</div>`
    + `<button type="button" class="doprint">Print this</button></details></div>`;
}

/** A list the reader ticks after a spoken take. It counts itself. */
const ticks = (prefix, items) =>
  `<ul class="rubric">${items.map((i, idx) =>
    `<li><input type="checkbox" id="${prefix}-${idx}"><label for="${prefix}-${idx}">${i}`
    + `</label></li>`).join('')}</ul><p class="rubric-score"></p>`;

/** What is opened only after the attempt. */
const after = (title, html) => `<details class="after"><summary style="cursor:pointer;`
  + `font-weight:600">${title}</summary>${html}</details>`;

// ---------------------------------------------------------------- the drawings

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;
const line = (x1, y1, x2, y2, id, extra) => `<line x1="${x1}" y1="${y1}" x2="${x2}"
 y2="${y2}" stroke="currentColor" ${id ? `marker-end="url(#${id})"` : ''} ${extra || ''}/>`;

const figReceipt = figure({
  svg: `<svg viewBox="0 0 720 210" role="img" aria-label="Four boxes in a row joined by
 arrows: the claim, a file and a line, the recorded diff, the price. Under them, the same
 four filled in for the claim that a new eviction rule is one new class.">${ARROW('mk-receipt')}
${SVG_G}
${box(10, 20, 150, 60)}<text x="85" y="45" text-anchor="middle" font-weight="600">the claim</text>
<text x="85" y="65" text-anchor="middle">one sentence</text>
${line(160, 50, 195, 50, 'mk-receipt')}
${box(197, 20, 150, 60)}<text x="272" y="45" text-anchor="middle" font-weight="600">a file and a line</text>
<text x="272" y="65" text-anchor="middle">you can open it</text>
${line(347, 50, 382, 50, 'mk-receipt')}
${box(384, 20, 150, 60)}<text x="459" y="45" text-anchor="middle" font-weight="600">the recorded diff</text>
<text x="459" y="65" text-anchor="middle">what did NOT change</text>
${line(534, 50, 569, 50, 'mk-receipt')}
${box(571, 20, 140, 60, 'stroke-dasharray="5 4"')}<text x="641" y="45" text-anchor="middle" font-weight="600">the price</text>
<text x="641" y="65" text-anchor="middle">said by you, first</text>
<text x="85" y="120" text-anchor="middle">"A new rule is</text>
<text x="85" y="138" text-anchor="middle">one new class."</text>
<text x="272" y="120" text-anchor="middle" ${MONO} font-size="12">EvictionPolicy</text>
<text x="272" y="138" text-anchor="middle">four methods</text>
<text x="459" y="120" text-anchor="middle">the rule files:</text>
<text x="459" y="138" text-anchor="middle">"same" in every later diff</text>
<text x="641" y="120" text-anchor="middle">a new CONCERN</text>
<text x="641" y="138" text-anchor="middle">still opens the cache</text>
<text x="10" y="185">An adjective stops at the first box. A defence walks all four, and the last one is the</text>
<text x="10" y="203">one that earns trust: you named the cost before you were asked for it.</text>
</g></svg>`,
  caption: 'The shape of one defended claim. The second row is the first claim of this'
    + ' page, filled in.',
});

const figPut = figure({
  svg: `<svg viewBox="0 0 720 300" role="img" aria-label="A put drawn left to right in
 three zones. Before the lock: the caller's weigher and cost function. Under the lock:
 first decide, where a write can be refused, then mutate, where entries leave through
 one method and the new one enters. After the lock: the listener, the store, the
 recompute.">${ARROW('mk-put')}
${SVG_G}
<text x="10" y="18" font-weight="600">put(key, value), left to right</text>
${box(10, 40, 130, 150, 'stroke-dasharray="5 4"')}
<text x="75" y="62" text-anchor="middle" font-weight="600">before the lock</text>
<text x="75" y="92" text-anchor="middle">the caller's code:</text>
<text x="75" y="112" text-anchor="middle">weigher</text>
<text x="75" y="132" text-anchor="middle">cost function</text>
<text x="75" y="166" text-anchor="middle" ${MONO} font-size="12">newNode</text>
${line(140, 115, 168, 115, 'mk-put')}
${box(170, 40, 390, 150, 'stroke-width="2.5"')}
<text x="365" y="62" text-anchor="middle" font-weight="600">under the one lock</text>
${box(185, 75, 170, 100)}
<text x="270" y="96" text-anchor="middle" font-weight="600">DECIDE</text>
<text x="270" y="118" text-anchor="middle">too heavy? victims?</text>
<text x="270" y="138" text-anchor="middle">admitted?</text>
<text x="270" y="162" text-anchor="middle">a "no" returns here</text>
${line(355, 125, 378, 125, 'mk-put')}
${box(380, 75, 165, 100)}
<text x="462" y="96" text-anchor="middle" font-weight="600">MUTATE</text>
<text x="462" y="118" text-anchor="middle">victims leave: exit()</text>
<text x="462" y="138" text-anchor="middle">insert or update</text>
<text x="462" y="162" text-anchor="middle">nothing here can fail</text>
${line(560, 115, 588, 115, 'mk-put')}
${box(590, 40, 120, 150, 'stroke-dasharray="5 4"')}
<text x="650" y="62" text-anchor="middle" font-weight="600">after the lock</text>
<text x="650" y="92" text-anchor="middle">the caller's code:</text>
<text x="650" y="112" text-anchor="middle">listener</text>
<text x="650" y="132" text-anchor="middle">store</text>
<text x="650" y="152" text-anchor="middle">recompute</text>
<text x="650" y="176" text-anchor="middle" ${MONO} font-size="12">afterUnlock</text>
<text x="10" y="222">1. The lock is INSIDE: the dashed boxes are why. Only the cache can put the caller's</text>
<text x="26" y="240">code on the outside of its own lock.</text>
<text x="10" y="262">2. ONE way out: every arrow out of the map goes through exit(), whatever the cause.</text>
<text x="10" y="284">3. DECIDE, then MUTATE: every "no" is said in the left box, so a refusal changes nothing.</text>
</g></svg>`,
  caption: 'One put, and the three decisions that carry the design, each where it shows.',
});

const figLock = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="The lock drawn as a thick box.
 Inside it: the map, the rule's order, the heap, the graph, and one disk write, the
 journal. Outside it, behind a second thin box that is the flusher's lock: the store.">
${ARROW('mk-lock')}${SVG_G}
${box(10, 30, 400, 150, 'stroke-width="2.5"')}
<text x="210" y="52" text-anchor="middle" font-weight="600">the cache's lock</text>
${box(25, 70, 110, 40)}<text x="80" y="95" text-anchor="middle">the map</text>
${box(150, 70, 110, 40)}<text x="205" y="95" text-anchor="middle">the rule's order</text>
${box(275, 70, 120, 40)}<text x="335" y="95" text-anchor="middle">heap, graph</text>
${box(25, 125, 370, 40, 'stroke-dasharray="5 4"')}
<text x="210" y="150" text-anchor="middle">the journal: a write to DISK, in here (owned)</text>
${line(410, 105, 468, 105, 'mk-lock')}
<text x="439" y="96" text-anchor="middle" font-size="12">queue</text>
${box(470, 30, 240, 150)}
<text x="590" y="52" text-anchor="middle" font-weight="600">the flusher's lock</text>
${box(490, 85, 200, 50)}
<text x="590" y="106" text-anchor="middle">the store: one call</text>
<text x="590" y="124" text-anchor="middle">at a time (owned)</text>
<text x="10" y="210">Memory work is under the thick lock. The store is outside it, behind its own. The journal</text>
<text x="10" y="228">is the one input or output under the thick lock, and that is a choice with a price.</text>
</g></svg>`,
  caption: 'What each lock holds. Two of the weak points are in this picture.',
});

// Drawn from receipts.json: one bar per stage, as tall as the lines that stage added to
// Cache.java, with the lines it rewrote written under it. No number is typed here.
const figGrowth = (() => {
  const top = Math.max(...R.cache.map(c => c.stage === 1 ? c.lines : c.added));
  const H = 150, base = 190, w = 30, gap = 13, x0 = 22;
  const bars = R.cache.map((c, i) => {
    const v = c.stage === 1 ? c.lines : c.added;
    const h = Math.round(H * v / top);
    const x = x0 + i * (w + gap);
    return (v ? `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="currentColor"`
      + ` fill-opacity="${c.stage === 1 ? 0.15 : 0.45}" stroke="currentColor"/>` : '')
      + `<text x="${x + w / 2}" y="${base - h - 6}" text-anchor="middle" font-size="11">`
      + `${c.stage === 1 ? c.lines : c.status === 'same' ? 'shut' : '+' + c.added}</text>`
      + `<text x="${x + w / 2}" y="${base + 16}" text-anchor="middle" font-size="11">`
      + `${c.stage}</text>`
      + `<text x="${x + w / 2}" y="${base + 34}" text-anchor="middle" font-size="11">`
      + `${c.stage === 1 ? '' : c.changed}</text>`;
  }).join('');
  return figure({
    svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Sixteen bars, one per stage:
 the lines each stage added to Cache.java. Under each bar, the lines that stage rewrote.
 The bars are tall; the numbers under them are small.">${SVG_G}
${line(x0 - 6, base, 710, base)}
${bars}
<text x="${x0 - 6}" y="${base + 16}" text-anchor="end" font-size="11"></text>
<text x="10" y="${base + 54}" font-size="12">Bars: lines each stage ADDED to Cache.java (stage 1 wrote it: the pale bar). Under the stage</text>
<text x="10" y="${base + 70}" font-size="12" dy="0">number: lines of an earlier stage that it REWROTE. "shut": the stage did not open the class.</text>
</g></svg>`,
    caption: 'The large class grew by adding. Drawn from the recorded diffs.',
  });
})();

// ---------------------------------------------------------------- lines for the reps

const EXIT_FROM = lineAt(FINAL, 'private void exit(');
const EXIT_TO = lineAt(FINAL, '=    }', EXIT_FROM);
const EXIT_BLANK = ['map.remove(node.key);', 'policy.onRemove(node);',
  'if (node.dirty) flushDue = true;', 'tell(node, cause);',
  'if (journal != null && logged(cause)) journal.delete(node.key);']
  .map(nd => lineAt(FINAL, nd, EXIT_FROM - 1));

const grewList = R.claims.A6.grew.map(x => `stage ${x.stage}`).join(', ');

// ---------------------------------------------------------------- the decisions table

const others = [
  ['D01', 'The rule links the cache\'s own node',
    'the rule keeps a map from key to its own node',
    'Two lookups for every hit, and a second node class.'],
  ['D02', 'The list is a class',
    'the head, the tail, link and unlink written inside the cache',
    'They would have had to move out the day the rule became pluggable.'],
  ['D03', 'The rule offers candidates, coldest first',
    'an evict method on the rule, the textbook shape',
    'The rule would remove before the cache knew the put could go ahead. It could not'
      + ' skip a pinned entry or give two victims for one heavy value.'],
  ['D04', 'One plain lock',
    'a read-write lock; or a lock per stripe',
    'Under least-recently-used a read reorders the list, so every read is a write.'
      + ' Stripes would each need their own budget, heap and graph.'],
  ['D08', 'put returns nothing; a refusal is counted',
    'return a flag, or throw',
    'A put that returns nothing is the shape the room expects. The price is in the'
      + ' weak points below.'],
  ['D09', 'A miss is null; a null value is refused',
    'an optional, or a marker value',
    'One meaning for null. A remembered absence is a flag on the node.'],
  ['D10', 'Expiry: on read, a bounded purge on write, a sweep',
    'a timer per key; a timer wheel',
    'A timer per key is a task per entry. A wheel is coarse; it would be one class in'
      + ' place of the heap.'],
  ['D11', 'Heap pairs are left to go stale',
    'a heap that finds and removes a pair',
    'Finding a pair is a walk of the heap, or an index kept in step with it. A stale'
      + ' pair costs one pop.'],
  ['D12', 'Events are told after the lock, by the calling thread',
    'under the lock; or by a thread pool',
    'Under the lock a listener that calls back deadlocks. A pool loses "told before'
      + ' the put returns", which the levels rely on.'],
  ['D13', 'get itself loads',
    'a loading class around the cache',
    'The miss and the registering of the load must be one hold of the lock. A class'
      + ' outside cannot do that.'],
  ['D14', 'Store writes are queued under the lock, flushed by one flusher',
    'call the store after unlocking',
    'Two writers could reach the store in the other order, and the cache and the'
      + ' store would disagree for good.'],
  ['D15', 'A write the store refuses takes its entry out',
    'keep the entry and retry',
    'The cache must not claim what the store refused.'],
  ['D16', 'A cycle is refused when the edge is added',
    'find it later, when computing an order',
    'Refused at the door, the graph has no cycle, ever, and the ordering never fails.'],
  ['D17', 'Protection and admission are questions the cache asks the rule',
    'a wrapper that picks its own victim',
    'Then the result depends on the order of the wrappers. Here the contest sees the'
      + ' real victims.'],
  ['D19', 'Levels are whole caches behind one more lock',
    'one cache with a level number on each node',
    'A level has its own capacity and rule. That is what a cache is.'],
  ['D20', 'A transaction is layers outside the cache, applied once',
    'hold locks while the transaction is open',
    'A client that never commits would hold them for ever.'],
  ['D21', 'First commit wins, by version',
    'last write wins',
    'A transaction that read a value and wrote from it must not overwrite a newer one.'],
  ['D22', 'Undo is the write-set that came back',
    'a class per kind of command, each with a hand-written inverse',
    'One class covers a set, a delete and a whole transaction.'],
  ['D24', 'The journal holds values and deadlines only',
    'also log pins, edges and the rule\'s order',
    'Those are working state. The price: after a restart there are no pins and no'
      + ' edges.'],
  ['D27', 'The audit is a public method',
    'reflection from the test',
    'The sheet must read the inside in one consistent copy, under the lock.'],
  ['D28', 'A time to live set in a transaction counts from the set',
    'count from the commit',
    'A deadline is one absolute number from the moment it is said: in the layer, in'
      + ' the cache, in the undo and in the log.'],
];

const whereRow = ([id, decision, alt, why]) => [decision, alt, why, at(id),
  `stage ${R.where[id].stage}, ${R.where[id].how}`];

// ---------------------------------------------------------------- the lesson

module.exports = {
  repMinutes: 20,
  lede: `The cache is built: sixteen stages on one product. Now someone asks why it is
built this way, and whether it is any good. This unit is the answer, with something to
point at for every sentence: a file, a line, and a recorded diff. It ends with the
weak points said before anyone asks, and the whole defence spoken in thirty seconds
and in two minutes.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'receipt', kind: 'mechanism', covers: ['K17', 'S9'],
      short: 'From an adjective to a receipt',
      question: '"Is it extensible?" What do you answer, and what do you point at?',
      parts: [
        p(`The room has watched you build. Then it asks about the whole thing. Here`
          + ` is the exchange as it usually goes.`),
        dialogue([
          { who: 'them', text: `Is this design clean? Modular? Extensible?` },
          { who: 'you', text: `Yes. I used a strategy and a factory, and it follows the`
            + ` usual design principles, so it is easy to extend.` },
          { who: 'them', text: `Show me.` },
        ]),
        p(`The answer was three adjectives and two names. Nothing in it can be`
          + ` opened. "Show me" has no reply, because the answer never pointed`
          + ` anywhere. That is the version most people give, and it is not a lie.`
          + ` It is only empty.`),
        said(`The newer question-bank rows grade the round on this by name:`
          + ` modularity and extensibility are on the list of what the PhonePe`
          + ` brief scores, and the Flipkart row asks you to explain the design as`
          + ` a strategy and a factory.`, SOURCED),

        { part: 'one', title: 'Step 1: one claim, and what it would take to check it',
          html:
          p(`Take the smallest true thing behind "extensible". In stage two you`
            + ` wrote four eviction rules and a factory. Fourteen stages came after,`
            + ` from expiry and threads to transactions, undo and the journal.`)
          + predict({ id: 'u14-p1', keys: 'none|zero|0|no',
            q: `Of those fourteen later stages, how many opened ${k('LruPolicy.java')}`
              + ` to change it? Say a number before you look.`,
            a: `None. Each stage recorded a diff against the one before it. In`
              + ` every one of those diffs the four rule files and the factory are`
              + ` marked "same". The program below counted it.` })
          + p(`A program read all sixteen stage folders and the fifteen diffs`
            + ` recorded between them. This is what it printed for the first three`
            + ` claims.`)
          + drun('receipts.txt', BY, '  A1', '  A4')
          + p(`Read the first one as numbers:`
            + ` ${N(R.claims.A1.files)} files, ${N(R.claims.A1.later)} later diffs,`
            + ` ${N(R.claims.A1.same)} of ${N(R.claims.A1.total)} marked "same". And`
            + ` the files in the last stage are the same bytes as in stage 2. That`
            + ` is what "a new requirement did not touch the rules" looks like when`
            + ` it can be checked.`) },

        { part: 'shape', title: 'Step 2: the four parts of a defended claim',
          html:
          p(`So the claim grew three things it did not have: a place, a record,`
            + ` and a price.`)
          + figReceipt
          + table(['the adjective', 'the same claim with a receipt'], [
            [`"It is extensible."`,
              `"A new rule is one new class behind ${k('EvictionPolicy')}. Fourteen`
              + ` stages came after the rules and none opened a rule file. A new`
              + ` concern is different: it adds lines to the cache."`],
            [`"It is modular."`,
              `"The list is a class, ${at('D02')}. It stopped changing at stage 2`
              + ` and ${N(R.claims.A3.users)} rules use it."`],
            [`"It is thread-safe."`,
              `"One private lock, ${at('D04')}. No method hands it out, and the`
              + ` caller's code never runs under it."`],
          ])
          + check({
            q: `The fourth box is the price. Why say a cost nobody asked about?`,
            a: `Because the interviewer already sees it. A design with no stated`
              + ` cost reads as a design its author has not looked at. When you`
              + ` name the weak point first, the next question is about your`
              + ` reasoning. When they find it, the next question is about what`
              + ` else you missed.` }) },

        { part: 'tower', title: 'Step 3: the fifteen changes, one at a time',
          html:
          p(`The same record, stepped. Each step is one stage. The boxes are the`
            + ` product classes that stage opened, with the lines it added. The row`
            + ` below holds the strategy classes that no stage has opened since the`
            + ` one that wrote them. Watch what drops out of that row, and when.`)
          + stepper({
            id: 'st-tower',
            caption: 'Fifteen recorded diffs: what each stage opened, and what stayed shut.',
            tracks: [{ label: 'the tower', stage: D, rec: 'runs/tower.json', by: BY }],
            predicts: {
              2: { about: 'stage 4: threads', keys: 'cache|one|two|2',
                q: 'Thread safety is next. It is not a seam: it goes through every'
                  + ' method. Which classes will this stage open, and will it add'
                  + ' a class?',
                a: 'It opens Cache and the builder, and adds no class. The lock'
                  + ' went inside the one class that owns the map. It is the'
                  + ' largest single change to Cache in the whole tower.' },
              8: { about: 'stage 10: depevict', keys: 'no|none|default|interface',
                q: 'Eviction must now skip a parent. That needs a new question on'
                  + ' the rule: protects. No strategy class has been reopened so'
                  + ' far. Which of them does this stage open?',
                a: 'Only the interface, EvictionPolicy. The new method has a body'
                  + ' that answers "no", so the four rules and the factory are not'
                  + ' touched. The interface drops out of the row; they stay.' },
              9: { about: 'stage 11: levels', keys: 'no|not|none|same',
                q: 'Levels are next: a first level, a second, as many as it takes,'
                  + ' with entries moving down. Does this stage open Cache?',
                a: 'No. A level is a whole cache, and the new class has a list of'
                  + ' them. One model class, the removal event, gains lines. Cache is'
                  + ' marked "same".' },
              10: { about: 'stage 12: wrappers', keys: 'wrapper|PolicyWrapper|interface',
                q: 'Admission needs a second new question on the rule: admit. The'
                  + ' wrapper base class passes every question through. Predict'
                  + ' what drops out of the row this time.',
                a: 'PolicyWrapper: it must pass admit through too, so it is opened'
                  + ' for the first time. This is the one place a wrapper was'
                  + ' reopened, and it is worth saying aloud.' },
            },
          })
          + p(`Three things to take from stepping it. The four rules never leave`
            + ` the row. ${k('Cache')} is opened by almost every stage. And the`
            + ` stages that did not open it are the two built from whole caches or`
            + ` beside them: levels and the assembly.`) },

        { part: 'cost', title: 'What a receipt costs, and what it does not prove',
          html:
          table(['', 'the adjective', 'the receipt'], [
            ['time to say', 'three seconds', 'ten to fifteen seconds'],
            ['can be opened', 'no', 'yes: a file, a line, a diff'],
            ['survives "show me"', 'no', 'yes'],
            ['can be wrong', 'not in any way you can test', 'yes, and that is its value'],
          ])
          + p(`A receipt is slower. In thirty seconds you have room for three or`
            + ` four, so you choose. It is also not proof that the design is good.`
            + ` The diffs show that these fifteen changes were cheap. They say`
            + ` nothing about the sixteenth. A change the seams did not foresee,`
            + ` such as splitting the lock, would open ${k('Cache')} from top to`
            + ` bottom.`)
          + p(`A second way to hold the same idea: an adjective is a grade you give`
            + ` yourself. A receipt is the working that lets someone else give`
            + ` it.`)
          + p(`The earlier preparation taught this move on separate classes:`
            + ` ${c3('u46', 'receipts', 'a design claim with its receipt')}. Here`
            + ` every receipt is on one product.`)
          + check({
            q: `"${N(R.claims.A1.same)} of ${N(R.claims.A1.total)} marked same."`
              + ` What exactly is that a count of, and what would make it`
              + ` smaller?`,
            a: `Five files, each looked up in the fourteen diffs after stage 2.`
              + ` Any stage that changed one line of a rule or of the factory`
              + ` would have made it smaller. A rule interface that grew by a`
              + ` method WITHOUT a body would have done it: every rule would have`
              + ` had to add that method.` }) },

        said(`A new eviction rule is one new class. Fourteen stages came after the`
          + ` rules were written, and none of them opened a rule file:`
          + ` ${N(R.claims.A1.same)} of ${N(R.claims.A1.total)} file checks say`
          + ` "same". A new concern is the other case: it adds lines to the cache`
          + ` class.`, MEASURED),
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'three', kind: 'mechanism', covers: ['K17', 'K13'],
      short: 'The three decisions that carry it',
      question: 'Why is the lock inside, why is there one way out, and why decide before changing?',
      parts: [
        p(`Three decisions hold the whole stack up. Every later stage leaned on`
          + ` them. If you can defend only three things, defend these. Here they`
          + ` are on one put.`),
        figPut,

        { part: 'lock', title: 'The lock is inside the cache',
          html:
          p(`The alternative is a class that wraps a plain cache and locks around`
            + ` each call. It is the first thing most people reach for, and it`
            + ` works for ${k('get')} and ${k('put')}.`)
          + predict({ id: 'u14-p2', keys: 'weigher|listener|loader|putIfAbsent|caller|outside|two',
            q: `A wrapper takes the lock, calls the inner cache, and releases it.`
              + ` Name one thing the finished cache does that such a wrapper`
              + ` cannot do.`,
            a: `Two things. It cannot make ${k('putIfAbsent')} one step: it would`
              + ` hold its lock across a ${k('get')} and a ${k('put')}. And it`
              + ` cannot keep the caller's code outside the lock. The weigher and`
              + ` the listener are called from inside the inner cache, so the`
              + ` wrapper's lock is held around them.` })
          + p(`This is ${k('put')} in the last stage. The whole decision is in the`
            + ` order of four lines.`)
          + slice({ from: 'public void put(K key, V value, long ttl) {', to: '=    }',
            notes: [
              { from: 'Node<K, V> fresh = newNode(key, value, ttl);',
                text: `Before the lock. ${k('newNode')} calls the weigher and the`
                  + ` cost function: the caller's code.` },
              { from: 'lock.lock();', to: 'write(fresh);',
                text: `Under the lock, only the cache's own work.` },
              { from: 'lock.unlock();', to: 'afterUnlock();',
                text: `After it: the listener, the store, the recompute. Again the`
                  + ` caller's code.` },
            ] })
          + flow(`The program checked each call to the caller's code, and counted`
            + ` the holds of the lock around it in its own method.`)
          + drun('receipts.txt', BY, '  A4', '  A6')
          + p(`What it gave up: the lock cannot be swapped from outside, and there`
            + ` is no unlocked cache for a single-threaded caller. Every caller`
            + ` pays for the lock.`) },

        { part: 'funnel', title: 'One way out',
          html:
          p(`An entry leaves for many reasons: evicted, expired, removed, cleared,`
            + ` invalidated, dragged out by what it depends on. The alternative is`
            + ` that each path removes the entry itself. It is less code on day`
            + ` one.`)
          + predict({ id: 'u14-p3', keys: 'one|1|single|exit',
            q: `Stage sixteen added a journal, and every delete must be logged.`
              + ` The cache has ${N(R.claims.A6.callers)} places that make an entry`
              + ` leave. How many lines did the journal add for deletes?`,
            a: `One, inside ${k('exit')}. Every leaving path already went through`
              + ` it. With a removal on each path it would have been one line per`
              + ` path, and the path you forget is the bug.` })
          + slice({ from: 'private void exit(Node<K, V> node, RemovalCause cause) {',
            to: '=    }',
            notes: [
              { from: 'map.remove(node.key);', to: 'policy.onRemove(node);',
                text: `Stage 5. The only ${k('map.remove')} in the class.` },
              { from: 'weight -= node.weight;',
                text: `Stage 6: the byte budget gets its weight back.` },
              { from: 'overtake(node.key);',
                text: `Stage 7: a load in flight must not bring it back.` },
              { from: 'if (node.dirty) flushDue = true;',
                text: `Stage 8: an unsaved entry asks for a flush.` },
              { from: 'tell(node, cause);',
                text: `Stage 5: counted, and queued for the listener.` },
              { from: 'if (journal != null && logged(cause)) journal.delete(node.key);',
                text: `Stage 16: the one line the journal added.` },
              { from: 'for (K child : graph.remove(node.key)) {', to: '=        }',
                text: `Stage 9: what was computed from it leaves the same way.` },
            ] })
          + flow(`The count behind "one way out", and the stages that added a line`
            + ` to it.`)
          + drun('receipts.txt', BY, '  A6', '  A7')
          + p(`What it gave up: ${k('exit')} is a method that five concerns have`
            + ` written into (${grewList}). Its order matters, and a reader must`
            + ` hold all of it in mind.`) },

        { part: 'decide', title: 'Decide, then mutate',
          html:
          p(`The alternative is to store the value and then evict until it fits.`
            + ` It reads naturally. Its flaw shows when eviction says no: the rule`
            + ` protects every candidate, and the cache is now over its budget`
            + ` with the new value already in.`)
          + slice({ from: 'private boolean write(Node<K, V> fresh) {',
            to: '=    }',
            notes: [
              { from: 'expireDue(PURGE);', to: 'Node<K, V> node = find(key);',
                text: `Dead entries are cleared first. They are free room, and`
                  + ` they were already gone to any reader.` },
              { from: 'long need = node == null', to: ': selectVictims(need, node);',
                text: `DECIDE. Too heavy for the whole cache, or the victims that`
                  + ` would have to leave. ${k('selectVictims')} changes nothing.` },
              { from: 'if (victims == null) {', to: '=        }',
                text: `The first "no". Nothing has changed.` },
              { from: 'if (node == null && !policy.admit(key, victims)) {',
                text: `The second "no": the newcomer lost to the real victims.` },
              { from: 'for (Node<K, V> victim : victims) {',
                to: '=        }',
                text: `MUTATE starts here. From this line on, nothing can refuse.` },
              { from: 'if (node != null) {', to: 'dependentsChanged(key);',
                text: `An update: the same node keeps its place in the rule's`
                  + ` order. The old value is told as replaced.` },
              { from: 'node = fresh;', to: 'stats.inserts++;',
                text: `An insert: the node built before the lock goes in.` },
              { from: 'if (node.expiresAt < earlier) heap.add(node);',
                to: 'journal.set(key, value, node.expiresAt);',
                text: `One line per later concern: the heap, a load in flight,`
                  + ` the store queue, the version, the journal.` },
            ] })
          + predict({ id: 'u14-p4', keys: 'expired|dead|purge|deadline',
            q: `"A refused put changes nothing." Look at the first two lines of`
              + ` the method again. Is that sentence exactly true?`,
            a: `Not exactly, and say so. A refused put may still clear entries`
              + ` that were past their deadline. Those were already invisible to`
              + ` every reader. The true sentence is: a refused put changes no`
              + ` LIVE entry.` })
          + drun('receipts.txt', BY, '  A7', '  A8')
          + p(`What it gave up: the victims are worked out and held in a list`
            + ` before any leaves. That is a walk and an allocation that`
            + ` "evict one, look again" would not need.`) },

        defend({
          lead: ` Three decisions, and each one turned an alternative down. Say`
            + ` each aloud, with what lost and why:`,
          items: [
            `Why the lock is inside the cache and not in a wrapper around it.`,
            `Why every exit goes through one method.`,
            `Why a write chooses its victims before it changes anything.`,
            `For each: the one thing it gave up.`,
          ],
        }),
        check({
          q: `The three are not independent. Which one do the other two need?`,
          a: `The lock inside. One way out is only "told once" because the exit`
            + ` and the queuing of its event happen in one hold of the lock.`
            + ` Decide-then-mutate only holds because nobody else can change the`
            + ` cache between the decision and the change. A wrapper's lock would`
            + ` give you neither.` }),
        said(`The lock is a private field, taken in ${N(R.claims.A4.locks)} places,`
          + ` all in one class. Every entry leaves through one method, called from`
          + ` ${N(R.claims.A6.callers)} places. A write can say no in`
          + ` ${N(R.claims.A7.refusals)} places, and both come before the first`
          + ` line that changes a live entry.`, MEASURED),
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'others', kind: 'result', covers: ['K17', 'S9'],
      short: 'Every other decision, and what lost',
      nofig: 'the section is one table of decisions against the lines that carry them, and the run that located those lines',
      question: 'What else will they push on, and what did each choice turn down?',
      parts: [
        p(`An interviewer picks any line and asks "why not the other way?". Each`
          + ` row below is one such line: the decision, what it turned down, why`
          + ` that lost, and where to point. The last two columns were found by`
          + ` the program, in the last stage and in the recorded diffs.`),
        table(['the decision', 'the alternative', 'why it lost', 'where',
          'the diff that brought it'], others.map(whereRow)),
        p(`Cover the third column and say it for each row. The rows you cannot`
          + ` say are the ones to open in the code. This is the run that located`
          + ` every line in the table, and in the table of names further down.`),
        drun('receipts.txt', BY, 'B. Where', 'C. The weak'),
        p(`Read the last line of that block. ${N(T.cited)} decisions were located,`
          + ` and no later stage rewrote the line that carries any of them. That`
          + ` is the claim "the stages grew by adding", for the lines that`
          + ` matter most. The whole run ends in its verdict:`),
        drun('receipts.txt', BY, 'VERDICT'),
        check({
          q: `Two rows name the same file and nearly the same line:`
            + ` ${at('D17')} and ${at('D18')}. They arrived in different stages.`
            + ` What does that pair show?`,
          a: `That the rule's interface was opened twice, in the stages that`
            + ` brought those lines, and both times by a method with a body. That`
            + ` is how it grew without reopening a rule. It is also the honest`
            + ` limit: a wrapper that needs a NEW question does open the`
            + ` interface.` }),
        check({
          q: `Pick the row you would least like to be asked about. What is the`
            + ` first sentence of your answer?`,
          a: `There is no single right row. A good first sentence has the shape`
            + ` "I chose X over Y because of Z here", with Z a property of THIS`
            + ` cache, such as "a read reorders the list". If your sentence would`
            + ` be true of any cache, it is not yet a reason.` }),
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'weak', kind: 'mechanism', covers: ['K17'],
      short: 'The weak points, said first',
      question: 'Where is this design weak, and can you say it before they do?',
      parts: [
        p(`Every design pays for what it chose. Five prices here are large enough`
          + ` that an interviewer will find them. A program makes four of them`
          + ` show; the fifth is a count. For each one: what you will see, where`
          + ` it is, and the answer you have ready.`),
        figLock,

        { part: 'update', title: 'A refused update keeps the old value',
          html:
          p(`A cache with room for ten bytes holds ${k('a')} with a small value.`
            + ` The caller writes a new value for ${k('a')} that is larger than`
            + ` the whole cache.`)
          + predict({ id: 'u14-p5', keys: 'old|small|still|same',
            q: `${k('put')} returns nothing. What does the next ${k('get(a)')}`
              + ` return, and how would the caller find out what happened?`,
            a: `The old value. The write was refused before anything changed, so`
              + ` the old entry is untouched. The caller is told by nothing but a`
              + ` counter in the statistics.` })
          + drun('owned.txt', OWNED, '1. A refused', '2. CLOCK')
          + p(`Where: ${weakAt('W4')}. The answer ready: "It is the price of two`
            + ` choices together: a put that returns nothing, and a refusal that`
            + ` changes nothing. Caffeine takes the other side and evicts the old`
            + ` value. If the caller must know, I return a flag from`
            + ` ${k('put')}; that is one signature and no other change."`) },

        { part: 'clock', title: 'CLOCK changes bits while it only looks',
          html:
          p(`Under CLOCK a read sets a bit, and the sweep clears a set bit`
            + ` instead of evicting: a second chance. The cache asks every rule`
            + ` for its candidates the same way, with ${k('coldFirst()')}. For`
            + ` CLOCK, producing candidates IS the sweep.`)
          + predict({ id: 'u14-p6', keys: 'yes|different|evicted|c|second chance',
            q: `Two caches get the same puts and gets. On one, somebody calls`
              + ` ${k('keys()')} once in the middle. It only lists the keys. Can`
              + ` the two caches end up holding different entries?`,
            a: `Yes. ${k('keys()')} walks ${k('coldFirst()')}, the walk clears`
              + ` the bit, and the entry that had a second chance has spent it`
              + ` on a listing.` })
          + drun('owned.txt', OWNED, '2. CLOCK', '3. Serial')
          + p(`Where: ${weakAt('W5')}. The answer ready: "It breaks substitution`
            + ` in one place: every other rule's ${k('coldFirst()')} is a pure`
            + ` read. I kept it because CLOCK is defined by its sweep. The fix is`
            + ` a second method that lists without sweeping; one default method`
            + ` on the interface, overridden by CLOCK alone."`) },

        { part: 'serial', title: 'Write-through is serial',
          html:
          p(`Store writes are queued under the lock, in the cache's own order,`
            + ` and one flusher at a time empties the queue. That is what keeps`
            + ` the store in the same order as the cache.`)
          + predict({ id: 'u14-p7', keys: 'one|1|single',
            q: `Four threads put distinct keys through a store that takes a`
              + ` moment for each write. What is the largest number of store`
              + ` calls in flight at one time?`,
            a: `One. A writer whose put has returned from the cache waits for`
              + ` the flusher's lock. The store sees the writes one after`
              + ` another.` })
          + drun('owned.txt', OWNED, '3. Serial', '4. The journal')
          + p(`Where: ${weakAt('W3')}. The answer ready: "Correct order was worth`
            + ` more than parallel writes. If the store is the bottleneck I use`
            + ` write-behind, which is built: the same queue, flushed in`
            + ` batches. Its own price is that a refused write is found late."`) },

        { part: 'journal', title: 'The journal is written under the lock',
          html:
          p(`A record must be on disk before the change is visible to anyone`
            + ` else, and the records must be in commit order. The simplest way`
            + ` to get both is to write the record while still holding the`
            + ` lock.`)
          + drun('owned.txt', OWNED, '4. The journal', 'VERDICT')
          + p(`The program started a reader while a record was being encoded. The`
            + ` reader did not come back until the put returned. The same probe`
            + ` inside a store write came back at once: the store is outside the`
            + ` lock, the log is inside.`)
          + p(`Where: ${weakAt('W2')}. The answer ready: "A slow disk stalls`
            + ` every reader. The next step is group commit: queue the records`
            + ` under the lock, write them outside it, and hold back each`
            + ` caller's return until its record is on disk. That is a second`
            + ` flusher, shaped like the store's."`) },

        { part: 'size', title: 'The cache is one large class',
          html:
          p(`The last one is a count. This is ${k('Cache.java')} through the`
            + ` tower, from each stage's recorded diff.`)
          + drun('receipts.txt', BY, 'D. Cache.java', 'VERDICT')
          + p(`The same table as a picture. Look at how tall the bars are, and how`
            + ` small the numbers under them.`)
          + figGrowth
          + p(`And where each weak point is in the code:`)
          + drun('receipts.txt', BY, 'C. The weak', 'D. Cache.java')
          + p(`${N(T.size)} lines of ${N(T.total)}: about ${N(T.share)} in every`
            + ` hundred lines of the product are in one class, and`
            + ` ${N(T.opened)} of ${N(T.steps)} stages opened it. That bends`
            + ` single responsibility, and you say so. What stands against it:`
            + ` after stage 1 those stages ADDED ${N(T.added)} lines and`
            + ` rewrote ${N(T.rewritten)}.`)
          + check({
            q: `"Split it into collaborators." Why did that lose here?`,
            a: `Every concern reads and writes state that one lock guards: the`
              + ` map, the weight, the heap, the graph. Split into classes, each`
              + ` part would need the others' insides and the lock passed`
              + ` between them. What varies is already out, behind the`
              + ` strategies. What is left in the class is the sequence, and the`
              + ` sequence is one thing.` }) },

        { part: 'more', title: 'Smaller ones, told and not run',
          html:
          table(['the weak point', 'where', 'what you say'], [
            [`The levels are serial`, weakAt('W6'),
              `"One more lock around a move between two whole caches. It keeps a`
              + ` key from being in neither level; it costs parallel reads."`],
            [`Write-behind can lose a write`, at('D15'),
              `"A write the store refuses takes its entry out. Under write-behind`
              + ` the caller has long since returned. That is what write-behind`
              + ` costs."`],
            [`A restart forgets pins and edges`, at('D24'),
              `"The log holds values and deadlines. Pins and dependencies are`
              + ` working state and are set again by the caller."`],
            [`Least-frequently-used sorts, sometimes`, at('D26'),
              `"After a removal empties the lowest list, the next eviction sorts`
              + ` the counts once."`],
            [`A conflict can be an expiry`, at('D21'),
              `"A transaction also conflicts when an entry it saw has since`
              + ` expired or been evicted. First commit wins is by version, and a`
              + ` gone entry has none."`],
          ])
          + p(`These five have no run on this page. Each is a sentence from the`
            + ` design, with the line that carries it.`) },

        p(`What the runs above do not show. The journal probe waits a fixed time`
          + ` for a reader; it shows the reader was held, not for how long a real`
          + ` disk would hold it. The store count shows that calls never overlap;`
          + ` it does not measure what that costs in a second. And each run is`
          + ` one scripted case, not every schedule.`),
        said(`Four weak points were made to show themselves:`
          + ` ${n('4 of 4', D, 'runs/owned.txt')} behaved as the design says. A`
          + ` refused update keeps the old value. A listing under CLOCK spends a`
          + ` second chance. Write-through sends one store call at a time. And the`
          + ` journal is the one disk write under the lock.`, SEEN),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'names', kind: 'result', covers: ['S9', 'K17'],
      short: 'Patterns and principles, with lines',
      nofig: 'two tables of names against the lines that carry them; the classes are drawn in the units that built them',
      question: '"Which patterns did you use, and which principles does it follow?"',
      parts: [
        p(`Each name below was earned in an earlier unit, by code. Here they are`
          + ` in one place, each with the line to point at, the sentence to say,`
          + ` what it bought, and where it would be the wrong choice. The earlier`
          + ` preparation has the same table for separate classes:`
          + ` ${c3('u46', 'roles', 'patterns by the role they play')}.`),
        table(['pattern', 'where', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          ['Strategy', at('D03'),
            `"The cache does not know how a victim is chosen. It tells the rule`
            + ` what happened and asks which node is coldest."`,
            `four rules; ${N(R.claims.A1.same)} of ${N(R.claims.A1.total)} later`
            + ` file checks "same"`,
            `a choice that never varies: then it is a field, not an interface`],
          ['Factory method', at('D29'),
            `"One place knows which names exist, so a rule chosen from`
            + ` configuration is one line there."`,
            `a rule by name; the factory was never reopened`,
            `when callers build rules with their own arguments; a name cannot`
            + ` carry those`],
          ['Builder', at('D30'),
            `"The third constructor argument was the signal. Every option has a`
            + ` default that changes nothing, and a configuration that means`
            + ` nothing is refused before a cache exists."`,
            `every later concern is one more option, not one more constructor`,
            `an object with two fields`],
          [t('decorator', 'Decorator'), at('D35'),
            `"A wrapper is a rule around a rule. Pinning overrides one question`
            + ` and passes the rest through."`,
            `pinning works over any rule: ${at('D36')}`,
            `when the wrappers must not be reordered; then say the order in one`
            + ` place`],
          ['Observer', at('D12'),
            `"Events are queued under the lock and delivered after it, so a`
            + ` listener can call the cache back."`,
            `the levels are built on it: a level's exit feeds the next`,
            `state a read must agree with at once; that belongs under the lock`],
          ['Command', at('D38'),
            `"A change is an object that can take itself back. Undo is two`
            + ` stacks. The command line is a table of handlers."`,
            `one class undoes a set, a delete and a whole transaction:`
            + ` ${at('D22')}`,
            `a change that cannot be reversed, such as a sent message`],
          ['Memento', at('D22'),
            `"Applying a write-set returns what it overwrote. That returned set`
            + ` is the undo."`,
            `no hand-written inverse per command`,
            `when the saved state is as large as the store itself`],
          ['Unit of work', at('D20'),
            `"A transaction collects its writes and hands them over once; the`
            + ` cache applies all of them or none."`,
            `no lock is held while a transaction is open`,
            `one write at a time: it is only overhead`],
          ['Iterator', at('D03'),
            `"The rule exposes its order without exposing its lists."`,
            `the cache can skip a protected entry and take two victims`,
            `CLOCK, where iterating has an effect: ${weakAt('W5')}`],
          ['Null object', at('D32'),
            `"No weigher means weight one. The count-based cache is the`
            + ` byte-based cache with a trivial weigher: one code path."`,
            `one code path for a count and for bytes`,
            `when "absent" must be told apart from "the default"`],
          ['Registry', at('D34'),
            `"Get-or-create by name, in one atomic step."`,
            `two callers asking for one name get one cache`,
            `as a hidden global; see Singleton below`],
          ['Sentinel', at('D33'),
            `"One dummy node makes the list a ring, so insert and unlink have no`
            + ` empty-list case."`,
            `the list class has no branch for an empty list`,
            `a structure where a fake element could be mistaken for a real one`],
          ['Write-ahead log', at('D24'),
            `"A record is on disk before the change is visible to anyone else,`
            + ` and a transaction is one record."`,
            `a restart comes back as committed`,
            `a cache that may forget: then the log is pure cost`],
          ['Singleton, NOT used', at('D31'),
            `"A static instance would make two tests share one cache. I pass the`
            + ` manager in."`,
            `${N(R.claims.A8.single)} static instances in the product`,
            `it is the right call for nothing in this design`],
        ]),
        p(`The principles, the same way. Two of them are bent, and the table`
          + ` says where.`),
        table(['principle', 'where', 'the line to say', 'the receipt',
          'where it bends'], [
          ['Single responsibility', weakAt('W1'),
            `"The rule orders, the heap times, the graph relates, the journal`
            + ` persists. The cache coordinates, and holds the lock."`,
            `${N(T.product)} product files; the next largest after the cache is`
            + ` ${N(T.nextLines)} lines`,
            `the cache class itself: ${N(T.size)} lines. Owned.`],
          ['Open / closed', at('D03'),
            `"A rule, a wrapper, a write policy, a commit rule is a new class."`,
            `${N(R.claims.A1.identical)} of ${N(R.claims.A1.files)} rule files`
            + ` byte-identical from stage 2 to the end`,
            `a new concern opens the cache: ${N(T.opened)} of ${N(T.steps)}`
            + ` stages did`],
          ['Liskov substitution', at('D35'),
            `"Any rule works in the cache; a wrapped rule works wherever a rule`
            + ` does."`,
            `the rule can be switched on a live cache`,
            `CLOCK's ${k('coldFirst()')} is not a pure read. Owned.`],
          ['Interface segregation', at('D17'),
            `"A plain rule implements four methods. It never sees admit."`,
            `${N(R.claims.A2.abstractCount)} methods without a body, as stage 2`
            + ` wrote them`,
            `nowhere yet; a third new question would be the time to ask`],
          ['Dependency inversion', at('D37'),
            `"The cache depends on a clock, a store, a loader it is handed. That`
            + ` is why the tests run on a clock moved by hand."`,
            `the expiry demo and the oracle never sleep; they move the clock`,
            `nowhere here`],
          ['Composition over inheritance', at('D19'),
            `"No class extends the cache."`,
            `${N(R.claims.A8.ext)} classes extend it; levels did not open it`,
            `nowhere here`],
          ['Encapsulation', at('D04'),
            `"There is no way to get an unlocked cache, and the node never`
            + ` leaves."`,
            `${N(R.claims.A4.leaks)} public methods return or take a lock`,
            `the node's fields are public, across three packages`],
          ['Tell, don\'t ask', at('D01'),
            `"The cache does not read the rule's lists to keep them right. It`
            + ` tells the rule what happened."`,
            `a hit is one map lookup and one call`,
            `${k('coldFirst()')} is an ask, on purpose: the cache decides`],
          ['Fail fast', at('D16'),
            `"A bad input is refused where it enters, with nothing changed."`,
            `a cycle, a null, a configuration that means nothing: ${at('D30')}`,
            `a refused put is silent. Owned.`],
          ['YAGNI', at('D04'),
            `"No striping, no timer wheel. Each is one class at a named seam. I`
            + ` would add it when a measurement asks for it."`,
            `one lock, taken in ${N(R.claims.A4.locks)} places`,
            `if the measurement has already asked`],
        ]),
        drun('receipts.txt', BY, '  A8', 'B. Where'),
        p(`The earlier preparation walks the five SOLID letters on separate`
          + ` classes: ${c3('u46', 'solid', 'the principles, with what each bent')}.`),
        check({
          q: `"Which pattern is the eviction rule?" is easy. "Which pattern did`
            + ` you decide NOT to use, and why?" What do you say?`,
          a: `Singleton. The manager hands out caches by name, and a static`
            + ` instance of it would be a hidden global: two tests would share`
            + ` one cache. It is an object you create and pass in. Then offer a`
            + ` second: no inheritance from the cache, anywhere.` }),
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'spoken', kind: 'practice', covers: ['K17', 'K13', 'S9'],
      short: 'Thirty seconds, then two minutes',
      nofig: 'three timed reps and their grading; the picture of a put that the defence walks is in the second section',
      question: 'Can you say it in thirty seconds, and then in two minutes?',
      parts: [
        ladder([
          { name: 'First, fill it in', text: ` The one way out, with five of its lines`
            + ` blanked.` },
          { name: 'Then, from memory', text: ` Your receipts, written cold and`
            + ` checked against the code.` },
          { name: 'Then, aloud', text: ` Thirty seconds, then two minutes, each`
            + ` ticked on a list.` },
        ]),
        p(`The defence points at ${k('exit')} more than at any other method. Fill`
          + ` in the five blanked lines.`),
        completion({ stage: S, file: CACHE, from: EXIT_FROM, to: EXIT_TO,
          blank: EXIT_BLANK,
          hint: 'Each blank is one concern hearing of an exit.' }),

        { part: 'written', title: 'Your receipts, from memory',
          html:
          p(`Close the code. On a sheet, write six decisions at least, among them`
            + ` the three that carry the design, and three weak points. For each:`
            + ` the file, a name in it you would point at, and for a decision the`
            + ` stage whose diff brought that name in, and what it turned down.`)
          + rep({ seconds: 600, tag: `Cold, on the clock · ${g(10)} min`,
            prompt: `Your defence, with receipts, written from memory.`,
            how: `<p>A fresh sheet: ${k('bash prep/drills/u14/start.sh')}. Write in`
              + ` ${k('prep/drills/u14/my/defence.txt')}. Then grade it:`
              + ` ${k('bash prep/drills/u14/grade.sh')}. It looks each line up in the`
              + ` code and the recorded diffs, prints every block as passed or`
              + ` wrong, and ends in one verdict line.</p>`,
            print: [
              'Six decisions at least. Among them: the lock, the one way out, decide then mutate.',
              'For each: the file; a name in it; the stage that brought it in; what lost.',
              'Three weak points at least. For each: the file; a name in it.',
              'From memory. The code stays closed until the clock ends.',
            ] })
          + after('After your attempt: a sheet with the usual mistakes, and the model sheet',
            p(`First a sheet that has the right ideas pointed at the wrong`
              + ` places: the lock dated to stage 1, the victims looked for in the`
              + ` rule's file, a method the design turned down. The grader refuses`
              + ` every block.`)
            + drun('grade-wrong.txt', 'grade.js')
            + p(`And the model sheet, ${k('prep/drills/u14/reference/defence.txt')},`
              + ` graded by the same program:`)
            + drun('grade-reference.txt', 'grade.js')) },

        { part: 'thirty', title: 'Thirty seconds',
          html:
          p(`"Walk me through your design." You have half a minute before the`
            + ` next question. The shape this preparation uses: the whole picture`
            + ` in one sentence, the three decisions with one reason each, one`
            + ` weak point. How the short defence sits in the round is taught`
            + ` once, in the earlier preparation:`
            + ` ${c3('u46', 'short', 'the defence in thirty seconds and in two minutes')}.`)
          + rep({ seconds: 30, tag: `Aloud, on the clock · ${g(30)} seconds`,
            prompt: `Say the design. Record yourself if you can. Then tick the`
              + ` list below from the recording, not from memory.`,
            how: `<p>There is no program for this one. The list below is the`
              + ` grade.</p>`,
            print: [
              '"Walk me through your design." Thirty seconds.',
              'One sentence for the whole. Three decisions, a reason each. One weak point.',
            ] })
          + ticks('rb30', [
            'One sentence said who owns the map and the lock.',
            'The lock inside, with the reason: the caller\'s code stays outside it.',
            'One way out, with the reason: every exit counted and told once.',
            'Decide then mutate, with the reason: a refused write changes nothing live.',
            'One weak point, named by you.',
            'No adjective without something to point at.',
            'Done inside the thirty seconds.',
          ])
          + p(`This list is this preparation's own practice. It is not a finding`
            + ` about how any company scores the round.`) },

        { part: 'two', title: 'Two minutes',
          html:
          p(`"Go on." Now each decision gets what it turned down and one receipt,`
            + ` and the weak points get their answers.`)
          + rep({ seconds: 120, tag: `Aloud, on the clock · ${g(2)} min`,
            prompt: `The same defence at full length. Record it, then tick the`
              + ` list.`,
            how: `<p>Again the list is the grade. Do it twice; the second take is`
              + ` the one to tick.</p>`,
            print: [
              '"Go on." Two minutes.',
              'Each of the three decisions: what lost, and one receipt (a file, a count).',
              'Two patterns by what they do, then by name. One you did not use.',
              'Three weak points, each with what you would do next and its price.',
            ] })
          + ticks('rb120', [
            'The whole picture in one sentence, first.',
            'For the lock: the wrapper named as what lost, and why.',
            'For the one way out: a count or a line as the receipt.',
            'For decide then mutate: the store-then-evict version named as what lost.',
            'At least one receipt was a number from a recorded diff.',
            'Two patterns named by role before name.',
            'One pattern or principle named as NOT used, or bent.',
            'Three weak points, each with the next step and its price.',
            'Nothing claimed that the code does not have.',
            'Done inside the two minutes.',
          ])
          + p(`Kit practice again: the list is how this preparation grades the`
            + ` talk.`)
          + after('After both takes: one way to say each',
            p(`These are one way to say it. The numbers are from the runs on this`
              + ` page.`)
            + dialogue([
              { beat: 'thirty seconds' },
              { who: 'you', text: `One class owns the map and one lock. Everything`
                + ` that varies is behind an interface it is handed, and everything`
                + ` per entry is a field on one node. Three decisions carry it. The`
                + ` lock is inside, so the caller's code never runs under it. Every`
                + ` entry leaves through one method, so every exit is counted and`
                + ` told once. A write decides before it changes anything, so a`
                + ` refused write changes no live entry. The weak point: that class`
                + ` is large, because every concern shares the lock.` },
              { beat: 'two minutes' },
              { who: 'you', text: `One class owns the map and one lock; what varies`
                + ` is behind interfaces; what is per entry is a field on the node.` },
              { who: 'you', text: `The lock is inside. A wrapper around a plain cache`
                + ` lost: it cannot make put-if-absent one step, and it would hold`
                + ` its lock around my weigher and listener. Here the lock is a`
                + ` private field, and the weigher, the loader, the store and the`
                + ` listener all run with it released.` },
              { who: 'you', text: `Every exit goes through one method. Each path`
                + ` removing its own entry lost: the path that forgets the byte`
                + ` count is the classic bug. That method is called from`
                + ` ${N(R.claims.A6.callers)} places, and when the journal arrived`
                + ` it added one line there.` },
              { who: 'you', text: `A write decides, then mutates. Store-then-evict`
                + ` lost: when the rule refuses, the cache is left over budget. The`
                + ` test compares the cache before and after every refusal.` },
              { who: 'you', text: `The eviction rule is something the cache is`
                + ` handed and asks for its coldest node: a strategy. Pinning is a`
                + ` rule around a rule that answers one question: a decorator.`
                + ` After stage 2, no stage opened a rule file. I did not use a`
                + ` singleton; the manager is an object I pass in.` },
              { who: 'you', text: `Where it is weak. The cache class is`
                + ` ${N(T.size)} lines, opened by ${N(T.opened)} of ${N(T.steps)}`
                + ` stages; I kept it whole because every concern shares the lock.`
                + ` The journal is written under the lock, so a slow disk stalls`
                + ` readers; group commit is the next step. And a refused update`
                + ` keeps the old value and tells only a counter; returning a flag`
                + ` from put would fix it.` },
            ])) },
      ],
    },
  ],

  card: {
    one: 'A design is defended one claim at a time, and each claim has four parts: the'
      + ' sentence, a file and a line, the recorded diff that shows what did NOT'
      + ' change, and the price, said by you first.',
    say: '"Three decisions carry it: the lock is inside, so the caller\'s code never'
      + ' runs under it; every entry leaves through one method; a write decides before'
      + ' it changes anything. The price is one large class, because every concern'
      + ' shares that lock."',
    carries: 'The cost-of-change table of unit thirteen: the same recorded diffs, now'
      + ' read per claim. Every pattern and principle named in the earlier units.',
    reverses: 'Until now you built and the page asked. From here the room asks and'
      + ' you answer: the units that follow are cards and cold rounds on this cache.',
  },
};
