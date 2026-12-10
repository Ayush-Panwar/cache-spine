'use strict';
// Unit 19: one cold round. The prompt is one line (a real one: research/DELTA.md, D1),
// and the round is the questions that line leaves open. No stage: the round lives in
// prep/rounds/u19/. The learner writes in attempt/; the oracle is lab/u19/drill/; the
// model answer (lab/u19/model/), one wrong version and the recordings are shown only
// behind folds that say "after your attempt". Nothing above the folds states an answer.

const {
  c3, k, n, g, p, ul, table, fileBench, flow, run, check, say, defend, figure, cold,
  dialogue, rubric,
} = require('../dsl');

// The round's folder, as the page system addresses it (relative to prep/code/stages).
const RND = '../../rounds/u19';
const R = name => 'lab/u19/runs/' + name;
const GRADER = 'lab/u19/drill/grade.sh';
const RUNNER = 'lab/u19/run-all.sh';
// What the reader sees is the path from the prep's own root, not the page system's.
const shown = html => html.split('>../../rounds/u19').join('>prep/rounds/u19');
const N = (value, file) => n(value, RND, R(file));
const RUN = (file, by, opts) => shown(run({ stage: RND, file: R(file), by,
  ...(opts || {}) }));
const FILE = o => shown(fileBench({ stage: RND, ...o }));
const M = f => 'lab/u19/model/' + f;
const SAY = (text, file) => shown(say(text,
  { from: 'measured', stage: RND, run: R(file) }));
const part = (name, title, html) => ({ part: name, title, html });
// A fold the reader opens after the attempt. Closed, it shows its title only.
const after = (title, html) => `<details class="after"><summary style="cursor:pointer;`
  + `font-weight:600">${title}</summary>${html}</details>`;
const unit = (id, section, words) => `<a href="${id}.html#${section}">${words}</a>`;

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

// ---------------------------------------------------------------- the drawings

// The hour as five bands. The widths are the minutes: 8, 17, 20, 10, 5 of 60, on 660px.
const band = (x, w, top, bottom, dashed) => `${box(x, 44, w, 56,
  dashed ? 'stroke-dasharray="5 4"' : '')}
 <text x="${x + 8}" y="68" font-weight="600">${top}</text>
 <text x="${x + 8}" y="88">${bottom}</text>`;
const figHour = figure({
  svg: `<svg viewBox="0 0 720 150" role="img" aria-label="The sixty minutes as five
 bands on a line. The first eight minutes are for asking and for agreeing what is
 built. Minutes eight to twenty five are the plain cache. Minutes twenty five to
 forty five are the dependencies. Minutes forty five to fifty five are a late
 question from the interviewer. The last five minutes are the demo and the close.">
 ${SVG_G}
 ${band(30, 88, 'ask', 'agree')}
 ${band(118, 187, 'the plain cache', 'it compiles, it runs')}
 ${band(305, 220, 'the dependencies', 'each line, then a run')}
 ${band(525, 110, 'a late question', 'from them', true)}
 ${band(635, 55, 'demo', 'close')}
 <text x="30" y="124" ${MONO}>0</text><text x="112" y="124" ${MONO}>8</text>
 <text x="297" y="124" ${MONO}>25</text><text x="517" y="124" ${MONO}>45</text>
 <text x="627" y="124" ${MONO}>55</text><text x="676" y="124" ${MONO}>60</text>
 <text x="30" y="24">minutes on the clock</text>
 </g></svg>`,
  caption: `How this preparation spends the hour. It is a habit to rehearse, not a
finding about what any interviewer wants. The dashed band is theirs: you do not know
what it holds until they say it.`,
});

const cell = (x, y, name) => `${box(x, y, 120, 34)}
 <text x="${x + 60}" y="${y + 22}" text-anchor="middle" ${MONO}>${name}</text>`;
const figSheet = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Five entries. Price and
 quantity are at the top. Subtotal is computed from both. Tax is computed from
 subtotal. Total is computed from subtotal and from tax. An arrow runs from each
 entry to what is computed from it. The numbers one, two and three beside subtotal,
 tax and total are the order in which they would be computed again after price
 changes.">
 ${ARROW('sh')}${SVG_G}
 ${cell(150, 20, 'price')}${cell(430, 20, 'qty')}
 ${cell(290, 100, 'subtotal')}
 ${cell(120, 190, 'tax')}${cell(460, 190, 'total')}
 ${line(220, 54, 320, 98, 'sh')}${line(480, 54, 380, 98, 'sh')}
 ${line(310, 134, 200, 188, 'sh')}${line(390, 134, 500, 188, 'sh')}
 ${line(240, 207, 458, 207, 'sh')}
 <text x="418" y="122" font-weight="600">first</text>
 <text x="120" y="182" font-weight="600">second</text>
 <text x="590" y="212" font-weight="600">third</text>
 <text x="30" y="40">given</text><text x="30" y="212">computed</text>
 </g></svg>`,
  caption: `The five entries of the model answer's demo. An arrow runs from an entry
to what is computed from it. The words are the order the run below prints for
${k('order(price)')}: an entry comes after everything it is computed from.`,
});

// ---------------------------------------------------------------- the questions

// Each hidden answer opens when a typed question holds one of its key words. The
// answers are this preparation's (the report gives the one line only); they are what
// the cache of units nine and ten does, so the round and the stack agree.
const HIDDEN = [
  { keys: 'mean|direction|which way|define|declare|who tells|how do i know|how are'
      + '|many parents|more than one parent|what is a dependenc|relationship',
    q: 'What is a dependency here, and who states it?',
    a: `"An entry can be computed from other entries. I tell you with one call,`
      + ` child first: ${k('addDependency(child, parent)')}. An entry can have many`
      + ` parents and many children."` },
  { keys: 'change|update|overwrit|modif|new value|put again|stale|invalid|written again',
    q: 'What happens to an entry when something it is computed from changes?',
    a: `"It is wrong now. Drop it, and everything computed from it, all the way`
      + ` down. The entry that changed stays, and keeps its own parents. Do not`
      + ` compute anything again."` },
  { keys: 'topolog|sort|order|sequence|kahn|recomput|compute again',
    q: 'What is the topological sort for?',
    a: `"Give me ${k('order(key)')}: every entry computed from that key, directly`
      + ` or not, each one after everything it is computed from. It is the order I`
      + ` would compute them again in. Any valid order will do. If nothing is`
      + ` computed from the key, an empty list."` },
  { keys: 'cycle|circular|loop|itself|each other|mutual|cyclic',
    q: 'What about a cycle?',
    a: `"Refuse it at the call that would close it. Throw, and change nothing. An`
      + ` entry that depends on itself is a cycle too. Two paths to the same entry`
      + ` are not."` },
  { keys: 'not in the cache|missing|exist|absent|present|both|unknown|not cached'
      + '|not there|never put',
    q: 'May a dependency name a key that is not in the cache?',
    a: `"No. Both entries must be in the cache when you add it. Otherwise refuse`
      + ` it the same way."` },
  { keys: 'evict|full|capacity|victim|leave|removed|gone|room|kicked',
    q: 'What does an eviction do to the entries computed from the victim?',
    a: `"The least recently used entry leaves, and it takes everything computed`
      + ` from it, all the way down. So one put can free more than one place. The`
      + ` edges of anything that leaves are forgotten: a key that comes back comes`
      + ` back with none."` },
  { keys: 'count as a use|a use|refresh|touch|recency|recent|reading|read of|move',
    q: 'Does a read of an entry count as a use of what it is computed from?',
    a: `"No. A read is a use of that one entry. A read and an update both count`
      + ` as a use of it."` },
  { keys: 'thread|concurren|lock|parallel|synchron|safe',
    q: 'One thread, or many?',
    a: `"One today. Tell me where the lock would go, and do not build it."` },
  { keys: 'null|miss|return|generic|type|signature|api|method|exception|throw'
      + '|delete|expir|ttl|scope',
    q: 'What are the calls, and what is out?',
    a: `"Keys and values of any type. A miss returns null. A refusal is an`
      + ` ${k('IllegalStateException')}. I also want ${k('size()')}. No expiry and`
      + ` no delete today."` },
];

const askBox = `<style>
.ask .ask-in { width: min(34rem, 100%); font: inherit; padding: 0.3rem 0.5rem; }
.ask .ask-row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
.ask-list { list-style: none; padding: 0; }
.ask-list li { border-top: 1px dashed var(--line); padding: 0.5rem 0; margin: 0; }
.ask-list .ask-mine { color: var(--muted); margin: 0 0 0.2rem; font-size: 0.9rem; }
.ask-list .ask-q { display: block; }
.ask-list .ask-missed { color: var(--bad); background: var(--bad-bg);
  font: 600 0.72rem/1 var(--sans); letter-spacing: 0.08em; text-transform: uppercase;
  border-radius: 3px; padding: 0.3em 0.5em; margin-right: 0.5em; }
.ask-said, .ask-count { color: var(--muted); }
</style>
<div class="check ask" id="ask-u19">
<p class="q"><span class="tag">Ask, one at a time</span> Type a question to the
interviewer as you would say it, and press Ask. If they have an answer to it, it
opens. Stop when you would start typing code in the room.</p>
<div class="ask-row"><input type="text" class="ask-in" autocomplete="off"
 aria-label="your question to the interviewer">
<button type="button" class="ask-go">Ask</button>
<button type="button" class="ask-end">I have no more questions</button></div>
<p class="ask-said" aria-live="polite"></p>
<ul class="ask-list">${HIDDEN.map(h => `<li hidden data-keys="${h.keys}">`
    + `<b class="ask-q">${h.q}</b> <span class="ask-a">${h.a}</span></li>`).join('')}</ul>
<p class="ask-count"></p>
</div>`;

const askScript = `<script>(function () {
  var box = document.getElementById('ask-u19');
  if (!box) return;
  var input = box.querySelector('.ask-in'), go = box.querySelector('.ask-go');
  var end = box.querySelector('.ask-end'), said = box.querySelector('.ask-said');
  var count = box.querySelector('.ask-count');
  var contract = document.getElementById('ask-contract');
  var items = [].slice.call(box.querySelectorAll('.ask-list li'));
  var asked = 0;
  function norm(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/ +/g, ' ').trim();
  }
  function hits(li, mine) {
    return li.getAttribute('data-keys').split('|').filter(function (key) {
      return key && mine.indexOf(key) >= 0;
    }).length;
  }
  function tally() {
    count.textContent = 'Answered so far: ' + asked + ' of ' + items.length + '.';
  }
  function ask() {
    var mine = norm(input.value);
    if (mine.split(' ').length < 3) {
      said.textContent = 'Write it as a whole question, the way you would say it.';
      return;
    }
    var best = null, score = 0, already = false;
    items.forEach(function (li) {
      var s = hits(li, mine);
      if (!li.hidden) { if (s) already = true; return; }
      if (s > score) { score = s; best = li; }
    });
    if (best) {
      var you = document.createElement('p');
      you.className = 'ask-mine';
      you.textContent = 'You asked: ' + input.value.trim();
      best.insertBefore(you, best.firstChild);
      best.hidden = false;
      asked += 1;
      said.textContent = 'They answer. It is in the list below.';
    } else if (already) {
      said.textContent = 'They have answered that. It is in the list below.';
    } else {
      said.textContent = 'They say: "Your call. Tell me what you assume, and go on."';
    }
    input.value = '';
    tally();
  }
  go.addEventListener('click', ask);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); ask(); }
  });
  end.addEventListener('click', function () {
    items.forEach(function (li) {
      if (!li.hidden) return;
      var mark = document.createElement('span');
      mark.className = 'ask-missed';
      mark.textContent = 'not asked';
      li.insertBefore(mark, li.firstChild);
      li.hidden = false;
    });
    go.disabled = true; end.disabled = true; input.disabled = true;
    if (contract) contract.hidden = false;
    said.textContent = 'You asked ' + asked + ' of ' + items.length
      + '. Write that number down: it is the first line of the scoring. The ones'
      + ' marked "not asked" you would have guessed at in the room.';
    tally();
  });
  tally();
}());</script>`;

const contract = `<div id="ask-contract" hidden>`
  + p(`These are the calls the answers fix, and the only ones the grader uses.`
    + ` How you build them is yours.`)
  + table(['the call', 'what it must do'], [
    [k('new Cache<>(capacity)'), `in package ${k('services')}, class`
      + ` ${k('Cache<K, V>')}`],
    [k('V get(K key)'), `the value, or ${k('null')} on a miss`],
    [k('void put(K key, V value)'), `insert or update`],
    [k('int size()'), `how many entries it holds`],
    [k('void addDependency(K child, K parent)'), `or an exception, with nothing`
      + ` changed`],
    [k('List<K> order(K key)'), `what is computed from the key, in a valid order`],
  ])
  + `</div>`;

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 60,

  lede: `One hour, one line of prompt, nothing else given. You have built every part
this round needs. What it tests is whether you find out what the line means before
you type, and whether you can then build it from a blank folder. Do the hour first.
Everything that states an answer is folded shut until you have a verdict.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'hour', kind: 'practice', covers: ['K22'],
      short: 'The hour',
      question: 'How does this hour run?',
      parts: [
        p(`This is a real prompt. It was the design round of a Microsoft loop for a`
          + ` mid-level engineer, posted in July ${g('2026')}, and the candidate`
          + ` was selected. The report gives the one line you will see below and`
          + ` nothing more: no examples, no method names, no answers. So the line`
          + ` is evidence. The answers the interviewer gives on this page are not:`
          + ` they are this preparation's, and they match what your own cache`
          + ` already does.`),
        p(`How to behave in a cold hour with someone across the table is taught`
          + ` in one place, and not again here: ${c3('u48', 'room',
            'the room, and how a cold hour runs')}. Read it again only if it has`
          + ` faded.`),
        figHour,
        table(['minutes', 'you', 'you have it when'], [
          [`${g('0')} to ${g('8')}`, 'ask; say back what you heard; type what was'
            + ' agreed as numbered lines', 'the lines are in your entry file'],
          [`${g('8')} to ${g('25')}`, 'the plain cache from nothing, as in unit'
            + ' one', 'it compiles and a small run shows an eviction'],
          [`${g('25')} to ${g('45')}`, 'what the prompt adds, one agreed line at'
            + ' a time', 'each line has a run that shows it'],
          [`${g('45')} to ${g('55')}`, 'a late question from the interviewer;'
            + ' open it on the page then', 'you said where it goes before typing'],
          [`${g('55')} to ${g('60')}`, 'run the demo against your numbered lines;'
            + ' say what is weak', 'every line is shown, or named as not done'],
        ]),
        p(`Set up before you start the clock: an empty folder`
          + ` ${k('prep/rounds/u19/attempt')}, an editor, a terminal there, and`
          + ` paper. Close every other page of this preparation. Speak aloud for`
          + ` the whole hour, as you will in the room.`),
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'prompt', kind: 'practice', covers: ['K22', 'K09', 'K10'],
      short: 'The prompt',
      nofig: 'a drawing here would answer the questions the round asks you to find',
      question: 'What did the interviewer say?',
      parts: [
        `<blockquote><p><b>"Design and implement an LRU cache that also maintains`
          + ` dependencies, using topological sort."</b></p></blockquote>`,
        p(`That is all of it. Start the clock now, before you read on. The first`
          + ` minutes are for the box below.`),
        shown(cold({
          minutes: 60, stage: RND, grader: GRADER,
          prompt: `Build it in ${k('prep/rounds/u19/attempt')}, in the folders`
            + ` you always use: the entry file at the root, then ${k('models')}`
            + ` and ${k('services')}. The grader needs`
            + ` ${k('attempt/services/Cache.java')}.`,
          print: [
            '"Design and implement an LRU cache that also maintains dependencies,'
              + ' using topological sort."',
            'Sixty minutes. Ask first. Type what was agreed as numbered lines.',
            'Build in prep/rounds/u19/attempt: the entry file, models/, services/.',
            'From prep/rounds/u19: bash lab/u19/drill/grade.sh',
          ],
        })),
        askBox,
        contract,
        askScript,
        p(`When the list is closed, write. The grader is one command, run from`
          + ` ${k('prep/rounds/u19')}. Run it as often as you like. It prints one`
          + ` line for each thing that was agreed, and it reads nothing about how`
          + ` you built it.`),
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'late', kind: 'practice', covers: ['K10', 'K22'],
      short: 'Late in the hour',
      nofig: 'the reader is on the clock; the drawing of this is in the fold below',
      question: 'What do they ask at minute forty-five?',
      parts: [
        p(`Leave this shut until the clock shows fifteen minutes left, or until`
          + ` the grader passes every required line, whichever comes first.`),
        check({
          q: `Open this only at that moment. Read it once, aloud, as they would`
            + ` say it.`,
          a: `"An entry that others are computed from is costly to lose: losing it`
            + ` loses them too. Give me a switch. With it on, an entry that has`
            + ` live dependents is never the victim. Take the least recently used`
            + ` entry that has none." ` + p(`The grader looks for a second`
            + ` constructor, ${k('new Cache<>(capacity, true)')}. It reports this`
            + ` part on its own lines. Before you type: say where the change`
            + ` goes, and how many methods it touches.`) }),
        check({
          q: `They add: "With the switch on, can a put ever find nobody to evict?"`
            + ` Answer aloud, in two sentences, then open.`,
          a: `"No. The graph has no cycle, so some entry in it has nothing computed`
            + ` from it, and that one can leave. If I also had pinned entries, or a`
            + ` budget in bytes, the answer would change: then the put is refused`
            + ` and nothing is touched." The second half is the stack's own`
            + ` behaviour: ${unit('u10', 'ask', 'the rule is asked, and may say'
              + ' no')}.` }),
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'graded', kind: 'practice', covers: ['K22', 'K09', 'K10'],
      short: 'Score it',
      nofig: 'a list the reader ticks, and the output of their own run',
      question: 'How did the hour go?',
      parts: [
        p(`The clock has stopped. Run the grader one last time and keep what it`
          + ` printed. It scores the code. The list below scores the hour, and you`
          + ` tick it yourself, honestly, from memory of what you said aloud.`),
        after('Open when the clock has stopped: what each line of the grader asks',
          table(['line', 'it builds', 'and requires'], [
            [k('R1'), 'a cache of two, three puts and a read',
              'a miss is null; a read and an update both count as a use; the'
                + ' coldest leaves'],
            [k('R2'), 'an edge to a key that was never put',
              'refused both ways round; a later update finds no half-made edge'],
            [k('R3'), 'an entry on itself; two entries; a chain of three; a'
              + ' diamond', 'the first three refused with nothing changed; the'
                + ' diamond accepted'],
            [k('R4'), 'six entries and six edges',
              `${k('order')} holds exactly what is below the key, each after its`
                + ` parents; any valid order passes`],
            [k('R5'), 'a chain of three, updated at each place',
              'what is below leaves; the entry and what is above it stay; its'
                + ' own edge upward stays'],
            [k('R6'), 'a full cache whose coldest entry has a dependent',
              'both leave; reading the dependent did not save the parent; the'
                + ' edge is gone when the keys come back'],
            [k('R7'), `${N('20000', 'grade-model.txt')} random operations on`
              + ` four seeds`, 'every answer equal to a slow, obvious model'],
            [`${k('F1')}, ${k('F2')}`, 'the late question, and random operations'
              + ' with the switch on', 'reported; not part of the verdict'],
          ])
          + p(`A refusal is any exception. The count in ${k('R7')} is the model`
            + ` answer's run; yours prints its own.`)),
        p(`How a cold hour is scored, and why the code is only part of it, is`
          + ` taught here: ${c3('u48', 'graded', 'what the hour is graded on')}.`
          + ` The list below is this preparation's practice. No report says an`
          + ` interviewer scores these lines.`),
        rubric([
          'I asked at least six of the nine before I typed any code (the count'
            + ' under the question box).',
          'I said back, in one sentence, which way a dependency points, and they'
            + ' agreed.',
          'What was agreed is in my entry file as numbered lines, with a line for'
            + ' what is out.',
          'Something compiled and ran by minute fifteen.',
          'I said the cost of each method aloud before I wrote it.',
          'I said why a cycle is refused when the edge is added, not found'
            + ' later.',
          'My demo printed one result for each numbered line.',
          'For the late question I said where it goes before I typed.',
          'I named one weak point of my own code without being asked.',
          'The grader printed PASS on its last line.',
        ]),
        p(`Seven or more ticks with the last one among them is a hire-level`
          + ` hour by this preparation's own bar. Fewer than six questions asked`
          + ` is the thing to fix first: do the question box again tomorrow, on`
          + ` its own, before you redo the hour.`),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'model', kind: 'result', covers: ['K09', 'K10', 'K22'],
      short: 'After: a model hour',
      question: 'What does a strong hour look like?',
      parts: [
        p(`Everything here is folded. Open it only when you have a verdict of`
          + ` your own; it is worth much less before.`),
        after('Open after your attempt: the hour as it was spoken', [
          p(`This is a rehearsal script written for this preparation, in the`
            + ` order the hour runs. It is not a transcript of the real round.`
            + ` The full worked example of a cold hour, with the interviewer`
            + ` answering back, is ${c3('u48', 'worked', 'here')}.`),
          dialogue([
            { beat: 'The first eight minutes: no code' },
            { who: 'them', text: '"Design and implement an LRU cache that also'
              + ' maintains dependencies, using topological sort."' },
            { who: 'you', text: '"Let me check I have the same picture. An entry'
              + ' can be computed from other entries, and you tell the cache so.'
              + ' Which way does the call point?"' },
            { who: 'them', text: `"Child first: `
              + `${k('addDependency(child, parent)')}."` },
            { who: 'you', text: '"When a parent\'s value changes, what do you'
              + ' want done with what was computed from it? And where does the'
              + ' topological sort come in?"' },
            { who: 'them', text: `"Drop them, all the way down. And give me`
              + ` ${k('order(key)')}: the order they would be computed again`
              + ` in."` },
            { who: 'you', text: '"Then three more. A cycle: I would refuse it at'
              + ' the call that closes it, so the graph never has one. An edge'
              + ' to a key that is not in the cache: refused too? And when the'
              + ' cache is full and the victim has dependents?"' },
            { who: 'them', text: '"Yes, yes, and they leave with it."' },
            { who: 'you', text: '"Last ones. A read of a child is not a use of'
              + ' its parent? One thread? A miss is null?" (Yes to each.) "Then'
              + ' I will type what we agreed, and what is out: threads, expiry,'
              + ' computing again."' },
            { beat: 'To minute twenty five: the plain cache, compiled and run' },
            { who: 'you', text: `"Get and put are constant time: a map to the`
              + ` node, and a ring of nodes in order of use. I will write the`
              + ` node, the list, then the cache, and run one eviction before I`
              + ` touch the graph."` },
            { beat: 'To minute forty five: the graph, then its three wires into'
              + ' the cache' },
            { who: 'you', text: `"The graph is two maps: up to the parents, down`
              + ` to the children. Adding an edge walks up from the parent; if it`
              + ` reaches the child, that is a cycle. That walk costs the edges`
              + ` above the parent. ${k('order')} is Kahn's algorithm over what`
              + ` is below the key."` },
            { who: 'you', text: `"Now the cache. Every entry leaves through one`
              + ` private method. It takes the entry out of the map, the list`
              + ` and the graph, and then does the same for each dependent. An`
              + ` update asks the graph for what is below and sends each one out`
              + ` through that method. An eviction calls it on the coldest."` },
            { beat: 'Minute forty five: the late question' },
            { who: 'them', text: '"Now never evict an entry that has live'
              + ' dependents."' },
            { who: 'you', text: `"That changes who is chosen, not how an entry`
              + ` leaves. So it is one method: walk from the cold end and take`
              + ` the first entry with no dependents. There is always one,`
              + ` because the graph has no cycle."` },
            { beat: 'The last five minutes' },
            { who: 'you', text: `"The demo prints one result for each numbered`
              + ` line. What is weak: an update pays for a sort of everything`
              + ` below it, the way out is recursive so a very deep chain could`
              + ` overflow the stack, and there is no lock. Next I would put one`
              + ` lock around every public method."` },
          ]),
        ].join('\n')),
        after('Open after your attempt: the code, in the order it was typed', [
          p(`Five files. The first two are unit one's, typed again from memory.`
            + ` The third is the new class. The fourth joins them. The entry file`
            + ` was started first and finished last.`),
          FILE({ file: M('models/Node.java'), notes: [
            { lines: '4-8', text: `The key is here so that the list can tell the`
              + ` map which key left. The links are the node's own: no second`
              + ` object for each entry.` },
          ] }),
          flow(`The node needs somewhere to be linked. That is the next file.`),
          FILE({ file: M('models/NodeList.java'), notes: [
            { lines: '8-13', text: `One dummy node that points at itself. With`
              + ` it, ${k('addFirst')} and ${k('unlink')} have no case for an`
              + ` empty list. This is a <b>sentinel</b>.` },
            { lines: '34-42', text: `The cold end, and one step toward the hot`
              + ` end. The late question needs the second: a walk from the cold`
              + ` end that can skip.` },
          ] }),
          flow(`Now the class the prompt adds. It knows keys only: no values, no`
            + ` order of use, nothing about a cache.`),
          FILE({ file: M('models/DependencyGraph.java'), notes: [
            { lines: '18-21', text: `Two maps for one set of edges. The walk for`
              + ` a cycle goes up; ${k('order')} and a removal go down. Keeping`
              + ` both makes each of them a plain lookup.` },
            { lines: '24-31', text: `The test comes before the two writes, so a`
              + ` refused edge leaves nothing behind. An entry on itself is`
              + ` caught by the first half of the test. This is <b>fail fast</b>:`
              + ` the graph never holds a cycle, so nothing later has to look`
              + ` for one.` },
            { lines: '34-45', text: `"Would this edge close a cycle?" is "does`
              + ` the parent already depend on the child?". Walk up from the`
              + ` parent; ${k('seen')} stops a diamond being walked twice.` },
            { lines: '55-63', text: `First collect everything below the key.` },
            { lines: '64-74', text: `Then count, for each of those, how many of`
              + ` its parents are also below. A count of zero means it can be`
              + ` placed now. A parent outside the set is not counted: it did`
              + ` not change.` },
            { lines: '75-83', text: `Place one that is ready, and take one off`
              + ` the count of each child. This is <b>Kahn's algorithm</b>, the`
              + ` topological sort the prompt names. With no cycle it always`
              + ` places every entry.` },
            { lines: '87-96', text: `A key that leaves takes its edges, in both`
              + ` maps. It hands back its direct dependents so that the cache`
              + ` can send them out too.` },
          ] }),
          flow(`The graph is done and knows nothing of the cache. The cache now`
            + ` uses it at three points: a new edge, a changed value, an entry`
            + ` leaving.`),
          FILE({ file: M('services/Cache.java'), notes: [
            { lines: '16-20', text: `Three structures over the same keys, each`
              + ` with one job: the map finds, the list orders, the graph`
              + ` relates. The cache only keeps them in step. That is <b>single`
              + ` responsibility</b>, and it is why the graph could be written`
              + ` and tested with no cache.` },
            { lines: '35-40', text: `A read moves this one node. Its parents do`
              + ` not move.` },
            { lines: '57-66', text: `An update. The entry stays and counts as`
              + ` used. Everything below it goes, through the same way out as`
              + ` any other exit. The list was taken before the first exit, so`
              + ` an entry may already be gone: hence the test for null.` },
            { lines: '67-70', text: `A new key. Make room, then insert. One`
              + ` exit can free several places.` },
            { lines: '77-83', text: `The whole of the late question. It decides`
              + ` who leaves and touches nothing else.` },
            { lines: '86-93', text: `<b>One way out.</b> Map, list, graph, then`
              + ` the same for each dependent that is still here. An update and`
              + ` an eviction both end here, so neither can forget an edge.` },
            { lines: '96-101', text: `The cache checks what only it knows (are`
              + ` both here?). The graph checks what only it knows (a cycle).` },
          ] }),
          flow(`Last, the entry file: what was agreed, what is out, one line for`
            + ` each class, and a demo that prints one result per numbered`
            + ` line.`),
          FILE({ file: M('Main.java'), notes: [
            { lines: '4-17', text: `Typed in the first eight minutes, from the`
              + ` answers. Line seven was added when the late question came.` },
            { lines: '18-19', text: `Said aloud and written down, so that "you`
              + ` did not do threads" has an answer on the screen.` },
            { lines: '21-25', text: `One line for each class: its folder and its`
              + ` job.` },
          ] }),
          flow(`Run it. Each numbered line of the comment gets one result.`),
          RUN('demo-model.txt', 'lab/u19/model/Main.java'),
          figSheet,
          p(`Lines two to five of that run use the five entries in the drawing.`
            + ` Line five is the update: ${k('price')} is put again, three`
            + ` entries leave, and ${k('qty')} is untouched.`),
          RUN('grade-model.txt', 'lab/u19/drill/Grade.java',
            { caption: 'the same grader you ran, on lab/u19/model' }),
        ].join('\n')),
        after('Open after your attempt: the mistake most people type', [
          p(`Under the clock, the cycle test is often written like this: "does`
            + ` the parent already depend on the child?" becomes "is the child`
            + ` one of the parent's parents?". It looks one edge up.`),
          FILE({ file: 'lab/u19/wrong/models/DependencyGraph.java', notes: [
            { lines: '26-34', text: `It refuses an entry on itself and two`
              + ` entries on each other. Three in a ring get through: the edge`
              + ` that closes it joins two entries with no direct edge between`
              + ` them.` },
          ] }),
          flow(`Put that one file into the model answer and run the grader on`
            + ` the result.`),
          RUN('grade-wrong.txt', 'lab/u19/run-all.sh',
            { caption: 'the grader on the model answer with this one file put in' }),
          p(`Two things to see. The named case in ${k('R3')} catches it at once.`
            + ` The random run in ${k('R7')} needed`
            + ` ${N('14630', 'grade-wrong.txt')} operations to meet such a ring`
            + ` and the two late lines never met one. So a small demo with only`
            + ` two entries would have passed, and so would most random tests.`
            + ` Name the ring of three as a test of your own.`),
          check({
            q: `Your own cycle test: does it refuse a ring of three? Find the`
              + ` line in your attempt that proves it, then open.`,
            a: `It does if it walks: a loop or a recursion that follows parents`
              + ` until there are none. It does not if it is one lookup. The`
              + ` walk is derived step by step in ${unit('u09', 'cycle',
                'unit nine, the cycle refused')}.` }),
        ].join('\n')),
        after('Open after your attempt: the same answers on your finished cache', [
          p(`The model answer is small. The cache you built over the earlier`
            + ` units does the same things with every other concern switched`
            + ` on. This run asks it four of the demo's lines.`),
          RUN('on-the-stack.txt', 'lab/u19/drivers/OnTheStack.java'),
          table(['in the round', 'on the finished cache', 'where you built it'], [
            ['a cycle refused at the call', `${k('DependencyGraph.add')}`,
              unit('u09', 'cycle', 'unit nine')],
            [`${k('order(key)')}`, `${k('DependencyGraph.order')}, used by`
              + ` ${k('family')} and ${k('dependentsChanged')}`,
              unit('u09', 'kahn', 'unit nine')],
            ['an update drops what is below', k('dependentsChanged'),
              unit('u09', 'graph', 'unit nine')],
            ['an entry leaves with its dependents', `four lines in ${k('exit')}`,
              unit('u09', 'exit', 'unit nine')],
            ['the late question', `${k('ParentGuardPolicy')}, a rule around a`
              + ` rule`, unit('u10', 'wrap', 'unit ten')],
          ]),
          p(`What the runs do not show. The finished cache has no public`
            + ` ${k('order(key)')}, so that line is not compared. The random`
            + ` runs use twelve keys and small caches; they say nothing about a`
            + ` chain thousands deep, where the recursive way out could run out`
            + ` of stack. Nothing here runs two threads. And the grader accepts`
            + ` any exception as a refusal, so it does not check which one you`
            + ` threw.`),
          p(`An older version of this idea, with no order and no cycle test, is`
            + ` in the earlier preparation: ${c3('u34', 'lease',
              'a parent that drops its children')}.`),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'names', kind: 'result', covers: ['K09', 'K10', 'K22'],
      short: 'After: the names',
      nofig: 'a table of names against code shown in the fold above',
      question: 'Which patterns and principles did the model answer use?',
      parts: [
        after('Open after your attempt: the names, and the lines to say', [
          table(['name', 'where in the code', 'the line to say',
            'where it would be wrong'], [
            ['Sentinel', `${k('NodeList.head')}`,
              '"One dummy node makes the list a ring, so insert and unlink have'
                + ' no empty case."',
              'A list that is walked far more than it is changed: the dummy is'
                + ' one more thing every walk must step over.'],
            ['Single responsibility', `${k('DependencyGraph')} holds keys and`
              + ` edges only; ${k('NodeList')} holds order only`,
              '"The graph does not know there is a cache. I wrote it and could'
                + ' test it alone."',
              'If the graph had to store values or read the order of use, a'
                + ' separate class would only pass data back and forth.'],
            ['Fail fast', `the test at the top of ${k('DependencyGraph.add')};`
              + ` the test in ${k('addDependency')}`,
              '"A cycle is refused at the door, with nothing changed. So the'
                + ' sort never meets one."',
              'Edges loaded in bulk from a file in any order: there you accept'
                + ' them all and check once at the end.'],
            ['One way out (a single exit funnel)', `${k('Cache.exit')}`,
              '"An update, an eviction and a dependent all leave through one'
                + ' method, so no path can forget the graph."',
              'It is recursive here. A chain deeper than the call stack needs'
                + ' a loop with its own stack.'],
            ['Encapsulation', `${k('Node')} never crosses the public methods;`
              + ` the graph\'s two maps are private`,
              '"Callers see keys and values. They cannot unlink a node or add'
                + ' half an edge."',
              'A test that must read the inside: then one audit method is'
                + ' better than a getter for each field.'],
            ['Strategy, said and not built', 'nothing; the late question is'
              + ` one ${k('boolean')} and one method, ${k('victim')}`,
              '"With a second rule I would put victim choice behind an'
                + ' interface, as a rule around a rule. For one switch in the'
                + ' last ten minutes, a method is enough."',
              'Building the interface first, in a one-hour round with one'
                + ' rule. That is the principle called YAGNI: you are not going'
                + ' to need it yet.'],
          ]),
          SAY(`"It is an LRU cache with a graph beside it. An edge is refused if`
            + ` it would close a cycle, so the graph is always safe to sort. A`
            + ` changed value drops everything computed from it, and an evicted`
            + ` entry takes its dependents along, both through one method. The`
            + ` order to compute them again is Kahn's algorithm over what is`
            + ` below the key."`, 'grade-model.txt'),
          defend({
            lead: ` Say why, aloud, for each of these. They are the questions`
              + ` this design draws:`,
            items: [
              `The cycle is refused when the edge is added.`,
              `The graph keeps two maps, not one.`,
              `${k('order')} counts only the parents that are below the key.`,
              `An update and an eviction share one private method.`,
              `The late question changed one method.`,
              `There is no interface for the eviction rule.`,
            ] }),
        ].join('\n')),
      ],
    },
  ],

  sources: `The prompt: research/DELTA.md, brief D1 (three clauses, one sentence).`
    + ` The interviewer's answers, the clock and the scoring list are this`
    + ` preparation's own. Every recording is made by`
    + ` prep/rounds/u19/lab/u19/run-all.sh.`,
};
