'use strict';
// Unit 24: the last cold round. The statement is a real one, the learner's own round of
// 2026-09-24 (the first one in the bank of real ones; plan/ANNEX-BRIEFS.md replays it line by line).
// No stage: the round lives in prep/rounds/u24/. The learner writes in attempt/; the
// oracle is lab/u24/drill/; the model answer (lab/u24/model/), one wrong version and
// the recordings are shown only behind folds that say "after your attempt". Nothing
// above the folds states an answer.

const {
  c3, k, n, g, p, t, ul, table, fileBench, flow, run, check, say, defend, figure, cold,
  dialogue, rubric,
} = require('../dsl');

// The round's folder, as the page system addresses it (relative to prep/code/stages).
const RND = '../../rounds/u24';
const R = name => 'lab/u24/runs/' + name;
const GRADER = 'lab/u24/drill/grade.sh';
// What the reader sees is the path from the prep's own root, not the page system's.
const shown = html => html.split('>../../rounds/u24').join('>prep/rounds/u24');
const N = (value, file) => n(value, RND, R(file));
const RUN = (file, by, opts) => shown(run({ stage: RND, file: R(file), by,
  ...(opts || {}) }));
const FILE = o => shown(fileBench({ stage: RND, ...o }));
const M = f => 'lab/u24/model/' + f;
const SAY = (text, file) => shown(say(text,
  { from: 'measured', stage: RND, run: R(file) }));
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

// The two hours as seven bands. A minute is 5.5px: 12, 23, 20, 25, 20, 12, 8 of 120.
const BANDS = [
  [12, 'ask'], [23, 'core, command line'], [20, 'expiry'], [25, 'transactions'],
  [20, 'the disk'], [12, 'tests'], [8, 'demo'],
];
const figClock = (() => {
  let x = 30;
  let minute = 0;
  let out = '';
  for (const [minutes, label] of BANDS) {
    const w = minutes * 5.5;
    out += `${box(x, 44, w, 40)}
 <text x="${x + w / 2}" y="69" text-anchor="middle">${label}</text>
 <text x="${x}" y="104" ${MONO}>${minute}</text>`;
    x += w;
    minute += minutes;
  }
  out += `<text x="${x - 22}" y="104" ${MONO}>120</text>`;
  return figure({
    svg: `<svg viewBox="0 0 720 150" role="img" aria-label="The hundred and twenty
 minutes as seven bands on a line. Twelve minutes of asking. Then the core and the
 command line to minute thirty five. Expiry to minute fifty five. Transactions to
 minute eighty. The disk to minute one hundred. Tests and the README to minute one
 hundred and twelve. The demo and the hand-over in the last eight.">
 ${SVG_G}
 <text x="30" y="24">minutes on the clock</text>
 ${out}
 <text x="30" y="134">Each band ends with something that runs. The stretch goals have
 no band: they are built only from time you saved.</text>
 </g></svg>`,
    caption: `How this preparation spends the two hours. It is a habit to rehearse,
not a finding about what any company wants. The order is the statement's own order, so
that whatever minute you are stopped at, everything before it runs.`,
  });
})();

// The statement's own example as three lanes: A's open layer, the store, what B reads.
const LANES = [
  ['A: SET count 10', '', 'count = 10', ''],
  ['A: BEGIN', '{ }', 'count = 10', ''],
  ['A: SET count 20', '{ count: 20 }', 'count = 10', ''],
  ['A: GET count  -> 20', '{ count: 20 }', 'count = 10', 'B: GET count  -> 10'],
  ['A: COMMIT', 'gone', 'count = 20', ''],
  ['', '', 'count = 20', 'B: GET count  -> 20'],
];
const figLanes = figure({
  svg: `<svg viewBox="0 0 760 290" role="img" aria-label="Six steps in four columns:
 what client A says, the writes A holds that are not in the store yet, what the store
 holds, and what client B reads. A sets count to ten. A begins. A sets count to twenty,
 which goes into A's own writes and not into the store. A reads twenty while B reads
 ten. A commits: its writes are gone and the store holds twenty. B reads twenty.">
 ${SVG_G}
 <text x="20" y="24" font-weight="600">client A says</text>
 <text x="230" y="24" font-weight="600">A's open writes</text>
 <text x="410" y="24" font-weight="600">the store</text>
 <text x="560" y="24" font-weight="600">client B reads</text>
 ${line(20, 34, 740, 34)}
 ${LANES.map((row, i) => {
    const y = 62 + i * 38;
    return `<text x="20" y="${y}" ${MONO}>${row[0]}</text>`
      + (row[1] ? `${box(226, y - 20, 150, 28, row[1] === 'gone'
        ? 'stroke-dasharray="5 4"' : '')}<text x="236" y="${y}" ${MONO}>${row[1]}</text>`
        : '')
      + `${box(406, y - 20, 120, 28)}<text x="416" y="${y}" ${MONO}>${row[2]}</text>`
      + `<text x="560" y="${y}" ${MONO}>${row[3]}</text>`;
  }).join('\n')}
 </g></svg>`,
  caption: `The example in the statement, as the model answer's demo runs it. The middle
column is the whole idea: an open transaction's writes are held beside the store, so
nobody else can read them and nothing has to be undone on a rollback.`,
});

const figCommit = figure({
  svg: `<svg viewBox="0 0 720 190" role="img" aria-label="A commit in three steps
 inside one hold of the write lock. First: is every key this transaction saw still at
 the version it saw. If not, an arrow leaves downward to a refusal with nothing
 changed. Second: one line is appended to the log. Third: the map is changed.">
 ${ARROW('cm')}${SVG_G}
 ${box(20, 30, 680, 96, 'stroke-dasharray="5 4"')}
 <text x="32" y="22">one hold of the write lock</text>
 ${box(40, 56, 190, 50)}
 <text x="135" y="77" text-anchor="middle" font-weight="600">1. decide</text>
 <text x="135" y="96" text-anchor="middle">versions still as seen?</text>
 ${box(270, 56, 190, 50)}
 <text x="365" y="77" text-anchor="middle" font-weight="600">2. the log</text>
 <text x="365" y="96" text-anchor="middle">one line for the commit</text>
 ${box(500, 56, 180, 50)}
 <text x="590" y="77" text-anchor="middle" font-weight="600">3. the map</text>
 <text x="590" y="96" text-anchor="middle">each write placed</text>
 ${line(230, 81, 268, 81, 'cm')}${line(460, 81, 498, 81, 'cm')}
 ${line(135, 106, 135, 150, 'cm')}
 <text x="150" y="168">no: refused, nothing was written anywhere</text>
 </g></svg>`,
  caption: `${k('applyAll')} in the model answer. Everything that can say no comes
first. The log comes before the map, so nobody can read a change that is not on disk.`,
});

// ---------------------------------------------------------------- the questions

// Each hidden answer opens when a typed question holds one of its key words. The statement
// is evidence; these answers are this preparation's. They are what the stack of units
// three, four, twenty-one and twenty-three does, so the round and the stack agree.
const HIDDEN = [
  { keys: 'reply|replies|output|format|print|respond|response|syntax|look like|missing key'
      + '|not found|nil|null|return|case sensitive|upper',
    q: 'What does each command answer?',
    a: `"One line in, one line out. ${k('SET')} says ${k('OK')}. ${k('GET')} says the`
      + ` value, or ${k('(nil)')}. ${k('DEL')} says ${k('1')} if the key was there,`
      + ` else ${k('0')}. A line I cannot run answers with a line that starts`
      + ` ${k('ERR')}, and the loop goes on. Command words in any case."` },
  { keys: 'type|string|space|binary|generic|integer|value be|values be|keys be|long',
    q: 'What are keys and values?',
    a: `"Strings with no spaces in them. Nothing else today."` },
  { keys: 'unit|seconds|millis|clock|time source|count from|start from|reset|again'
      + '|overwrit|extend|ttl on|without a ttl|no ttl|update the ttl',
    q: 'The time to live: which unit, counted from when, and what does a new SET do to it?',
    a: `"Seconds, as a third word: ${k('SET key value 30')}. It counts from the`
      + ` ${k('SET')}. A new ${k('SET')} replaces the deadline; with no seconds the key`
      + ` never expires. Let me hand you the clock, so I can test without waiting."` },
  { keys: 'active|lazy|lazily|background|purge|sweep|block|memory|never read|heap'
      + '|clean|thread remov',
    q: 'What do "actively", "lazily" and "without blocking" mean to you?',
    a: `"Lazily: a ${k('GET')} never returns a dead key. Actively: a dead key that`
      + ` nobody reads still leaves memory, on a thread of yours. Without blocking:`
      + ` that thread never holds everyone up while it removes a thousand keys. Give`
      + ` me a method I can call to run one pass myself."` },
  { keys: 'session|client|connection|who is|per user|identify|one thread|socket|network'
      + '|many clis|terminal',
    q: 'What is a session?',
    a: `"One client. One command loop, one thread, its own transaction. Many of them`
      + ` share one store. No network today: I will make the loops myself, in one`
      + ` process."` },
  { keys: 'conflict|same key|both commit|two transaction|two commit|who wins|last write'
      + '|first commit|lost update|optimistic|version|lock the key|isolation',
    q: 'Two transactions touch the same key. Who wins?',
    a: `"The first to commit. The second gets ${k('ERR')} on its ${k('COMMIT')}, none`
      + ` of its writes land, and its transaction is closed; the client may run it`
      + ` again. A key it only read counts too. Do not hold locks while a transaction`
      + ` is open."` },
  { keys: 'snapshot of|repeatable|read committed|dirty|see other|sees other|during a trans'
      + '|inside a trans|own delete|read its|while open',
    q: 'What does a read inside a transaction see?',
    a: `"Its own writes first, a delete included. Otherwise the latest committed`
      + ` value. No frozen picture of the store. ${k('COMMIT')} or ${k('ROLLBACK')}`
      + ` with nothing open is an ${k('ERR')}. Seconds given inside a transaction`
      + ` still count from the ${k('SET')}."` },
  { keys: 'atomic|all or nothing|half|partial|part of|together|at once',
    q: 'Is a commit all or nothing?',
    a: `"Yes, for a reader and for the disk. Nobody ever finds part of a`
      + ` transaction."` },
  { keys: 'durab|wal|log|disk|persist|file|fsync|restart|crash|kill|recover|restore'
      + '|survive|save|directory|where do i',
    q: 'What must survive, and how?',
    a: `"Everything committed survives the process being killed, not only what was`
      + ` there at the last ${k('SAVE')}. So a log, written before the change can be`
      + ` read. ${k('SAVE')} writes a snapshot and may empty the log. A restart on the`
      + ` same directory gives back exactly what was committed; a key whose deadline`
      + ` passed while it was down stays gone. I give you the directory. Handing the`
      + ` line to the operating system is enough; tell me what forcing it to the disk`
      + ` would cost."` },
  { keys: 'capacity|evict|limit|full|lru|max|how many keys|how big|scale|size of',
    q: 'Is there a capacity?',
    a: `"No. Nothing is evicted. Thousands of keys, one process."` },
  { keys: 'nested|stretch|inner|index|by value|secondary|optional|bonus|priority'
      + '|must have|required',
    q: 'What are the stretch goals worth?',
    a: `"Less than a working core with tests. If you reach them: an inner`
      + ` ${k('COMMIT')} merges into the transaction around it, an inner`
      + ` ${k('ROLLBACK')} drops only the inner one. ${k('FIND value')} answers the`
      + ` keys that hold it, sorted, with a space between, or ${k('(nil)')}."` },
  { keys: 'hand over|deliver|submit|readme|test|package|zip|structure|folder|how will you'
      + '|evaluate|graded|judge|run it',
    q: 'What do I hand over, and how will you run it?',
    a: `"A folder I can compile with one command: a driver, your classes in`
      + ` packages, tests I can run, and a README that says how to run it, what is`
      + ` built, what is not, and what you would do next. I will run`
      + ` ${k('java Main somedir')} and type at it."` },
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
<div class="check ask" id="ask-u24">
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
  var box = document.getElementById('ask-u24');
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
  + p(`These are the calls the answers fix, and the only ones the grader uses. How`
    + ` you build them, and every other class, is yours.`)
  + table(['the call', 'what it must do'], [
    [k('new KeyValueStore(Path dir, LongSupplier seconds)'), `in package`
      + ` ${k('services')}. Opens the store on that directory and brings back what`
      + ` was committed there. The second argument is the clock: it answers the`
      + ` time now, in seconds`],
    [k('int size()'), `how many keys are held in memory, dead ones included until`
      + ` they are removed`],
    [k('int purge()'), `one pass of active expiry; answers how many keys it removed.`
      + ` Your background thread calls the same method`],
    [k('void close()'), `stops your thread and closes your files`],
    [k('new CommandLoop(KeyValueStore store)'), `in package ${k('services')}. One`
      + ` client: it owns that client's transaction`],
    [k('String run(String line)'), `one command line in, one reply line out; never`
      + ` throws`],
    [k('java Main dir'), `reads command lines from standard input until it ends or`
      + ` says ${k('QUIT')}; prints only the replies on standard output`],
  ])
  + `</div>`;

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 120,

  lede: `Two hours, one problem statement, and a folder you hand over. It is the statement you were
given in a real round, word for word. You have built every part it needs, on your
own cache. What this tests is whether you can find out what each line means, build
it from a blank folder in the statement's order, and hand over something that runs, with
tests and a README. Do the two hours first. Everything that states an answer is
folded shut until you have a verdict.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'clock', kind: 'practice', covers: ['K23'],
      short: 'The two hours',
      question: 'How do these two hours run?',
      parts: [
        p(`This is the round you sat on ${g('24')} September ${g('2026')}. The statement below`
          + ` is evidence: it is what was given. The answers the interviewer gives on`
          + ` this page are not evidence. They are this preparation's, and they match`
          + ` what your own stack does, so that nothing you built has to be unlearned`
          + ` for the round.`),
        p(`How a long round with a package to hand over is run, and how its clock`
          + ` differs from a one-hour round, is taught in one place and not again`
          + ` here: ${c3('u43', 'clock', 'the clock of a two-hour round')} and`
          + ` ${c3('u43', 'perform', 'the two hours performed')}. How to behave in a`
          + ` cold round is ${c3('u49', 'room', 'here')}. Read them again only if`
          + ` they have faded.`),
        figClock,
        table(['minutes', 'you', 'you have it when'], [
          [`${g('0')} to ${g('12')}`, 'ask; say back what you heard; type what was'
            + ' agreed as numbered lines, and what is out',
            'the lines are at the top of your entry file'],
          [`${g('12')} to ${g('35')}`, 'the store with no capacity, the command'
            + ' loop, the lock', 'you type SET and GET at your own program'],
          [`${g('35')} to ${g('55')}`, 'a key with seconds: lazy on a read, active'
            + ' on a thread', 'a dead key is gone with nobody reading it'],
          [`${g('55')} to ${g('80')}`, 'BEGIN, COMMIT, ROLLBACK for each client;'
            + ' two clients on one key', 'the example in the statement runs, line for'
            + ' line'],
          [`${g('80')} to ${g('100')}`, 'the disk: what is written, when, and the'
            + ' restart', 'you stop the program and start it, and the keys are'
            + ' there'],
          [`${g('100')} to ${g('112')}`, 'tests somebody else can run; the README',
            'one command runs the tests'],
          [`${g('112')} to ${g('120')}`, 'the demo against your numbered lines;'
            + ' say what is weak; hand over', 'every line is shown, or named as not'
            + ' done'],
        ]),
        p(`Set up before you start the clock: the folder`
          + ` ${k('prep/rounds/u24/attempt')} with nothing in it but its note, an`
          + ` editor, a terminal there, and paper. Close every other page of this`
          + ` preparation. Speak aloud for the whole two hours, as you will in the`
          + ` room. One break of five minutes is yours to take; stop the clock for`
          + ` it.`),
        check({
          q: `Before you start: the statement has more in it than two hours hold at a`
            + ` comfortable pace. Which band would you shorten first if you fall`
            + ` behind, and which would you never drop? Say it, then open.`,
          a: `This preparation's answer, not a finding: never drop the tests and`
            + ` the README, because a hand-over round is read as a package after you`
            + ` have left the room. Shorten inside a band instead: build the lazy`
            + ` half of expiry and say the active half, or build the log and say the`
            + ` snapshot. A line that is said and written under "not built" is worth`
            + ` more than a line half typed that does not compile.` }),
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'brief', kind: 'practice', covers: ['K23', 'K14', 'K16'],
      short: 'The statement',
      nofig: 'a drawing here would answer the questions the round asks you to find',
      question: 'What were you given?',
      parts: [
        `<blockquote><p><b>In-memory key-value store with transactions ("Mini`
          + ` Redis"). Java.</b></p>`
          + ul([
            'Thread-safe, with a command line.',
            `SET, GET and DEL in O(${g('1')}) on average.`,
            'SET with a TTL in seconds. Expired keys are removed actively and'
              + ' lazily, without blocking (for example, an expiry heap).',
            'BEGIN, COMMIT and ROLLBACK per session. Reads inside a transaction'
              + ' see its own uncommitted writes; other sessions see them only'
              + ` after COMMIT. Example: A sets count to ${g('10')}. A: BEGIN,`
              + ` SET count ${g('20')}, and reads ${g('20')}, while B still reads`
              + ` ${g('10')}. A: COMMIT. Then B reads ${g('20')}.`,
            'Concurrent clients, without races on reads, writes and commits.',
            'SAVE snapshot, or a background snapshot or a write-ahead log;'
              + ' restored on restart.',
            'Stretch: nested transactions; a secondary index (keys by value).',
          ])
          + `</blockquote>`,
        shown(say(`"It is a hash map behind one lock, a deadline on each entry with`
          + ` a heap for the dead ones, a private set of writes for each open`
          + ` transaction, and a log on disk." That is the whole statement in one`
          + ` breath; say it before you ask your first question.`,
          { from: 'sourced', source: 'research/CROSS-CUTTING.before-2026-10-02.md' })),
        p(`The statement also came with a suggested approach. It is left out here on`
          + ` purpose: it is in the fold after your attempt, beside what your stack`
          + ` does about each line of it. Start the clock now, before you read on.`
          + ` The first minutes are for the box below.`),
        shown(cold({
          minutes: 120, stage: RND, grader: GRADER,
          prompt: `Build it in ${k('prep/rounds/u24/attempt')}, in the folders you`
            + ` always use: the entry file at the root, then ${k('models')},`
            + ` ${k('services')}, and ${k('repository')} once something is stored.`
            + ` Tests and a README are part of what you hand over.`,
          print: [
            'In-memory key-value store with transactions ("Mini Redis"). Java.',
            'Thread-safe, with a command line.',
            'SET, GET and DEL in O(1) on average.',
            'SET with a TTL in seconds. Expired keys are removed actively and'
              + ' lazily, without blocking (for example, an expiry heap).',
            'BEGIN, COMMIT and ROLLBACK per session. Reads inside a transaction see'
              + ' its own uncommitted writes; other sessions see them only after'
              + ' COMMIT. Example: A sets count to 10. A: BEGIN, SET count 20, and'
              + ' reads 20, while B still reads 10. A: COMMIT. Then B reads 20.',
            'Concurrent clients, without races on reads, writes and commits.',
            'SAVE snapshot, or a background snapshot or a write-ahead log; restored'
              + ' on restart.',
            'Stretch: nested transactions; a secondary index (keys by value).',
            'Two hours. Ask first. Type what was agreed as numbered lines.',
            'Build in prep/rounds/u24/attempt. Hand over: driver, packages, tests,'
              + ' README.',
            'From prep/rounds/u24: bash lab/u24/drill/grade.sh',
          ],
        })),
        askBox,
        contract,
        askScript,
        p(`When the list is closed, write. The grader is one command, run from`
          + ` ${k('prep/rounds/u24')}. Run it as often as you like. It prints what`
          + ` it found of the hand-over list, then one block for each line of the`
          + ` statement, and it reads nothing about how you built it. A line you have`
          + ` not reached yet prints FAIL; that is the grader telling you where you`
          + ` are, not a mark against you.`),
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'visits', kind: 'practice', covers: ['K23', 'K14', 'K16'],
      short: 'While you build',
      nofig: 'the reader is on the clock; the drawings of these are in the folds below',
      question: 'What do they ask when they come by?',
      parts: [
        p(`In a long round the interviewer leaves and comes back. Each box below is`
          + ` one visit. Open each at its minute and not before, read it once aloud,`
          + ` and answer aloud before you open the answer. The questions and answers`
          + ` are this preparation's practice.`),
        check({
          q: `<b>Minute ${g('50')}, or when your expiry first runs.</b> "Why a heap?`
            + ` You could start a timer for each key, or walk the whole map every`
            + ` second."`,
          a: `"A timer for each key is a task for each entry, and a million keys is`
            + ` a million tasks. Walking the whole map holds the lock for the whole`
            + ` map. With a heap the next key to die is on top, so one pass costs`
            + ` only the keys that are dead, a logarithm each, and I can stop after`
            + ` a batch and let readers in. What it costs me: a key written again`
            + ` leaves its old pair in the heap, so I check each pair against the`
            + ` entry when it comes up." You derived this in ${unit('u03', 'heap',
              'unit three, the heap')}.` }),
        check({
          q: `<b>Minute ${g('75')}, or when the statement's example first runs.</b>`
            + ` "A transaction reads key a, and writes key b from what it read. It`
            + ` never writes a. Before it commits, someone else changes a. What`
            + ` does your code do, and is that right?"`,
          a: `"It refuses the commit. I remember the version of every key the`
            + ` transaction read, not only the ones it wrote, and I check all of`
            + ` them at COMMIT. It is right because b was computed from a value of`
            + ` a that is no longer true. It costs a retry that was sometimes not`
            + ` needed." If your code would let that commit through, say so in`
            + ` your README under what is weak; do not spend the disk's minutes on`
            + ` it. Where you built it: ${unit('u21', 'first',
              'unit twenty-one, the first commit wins')}.` }),
        check({
          q: `<b>Minute ${g('100')}, or when your restart first works.</b> "A`
            + ` transaction sets three keys and says COMMIT. I pull the plug in the`
            + ` middle of that COMMIT. What do I find when I start it again?" Say`
            + ` what your code does, not what it should do. Then look at how many`
            + ` times one COMMIT writes to your file.`,
          a: `The agreed answer is: all three keys, or none of them. Whether your`
            + ` code gives it depends on one thing. If one COMMIT is one record in`
            + ` your file, a plug pulled part-way leaves a torn last record, and a`
            + ` restart that checks each record and stops at the first bad one`
            + ` gives "none". If one COMMIT is three records, there are two places`
            + ` to pull the plug that leave part of a transaction on disk. The`
            + ` grader's line ${k('R11')} cuts your file at every byte of one commit and`
            + ` starts your store on each. Fix it now only if it is a change of a`
            + ` few lines; otherwise write it in the README and move on to the`
            + ` tests.` }),
        check({
          q: `<b>Minute ${g('105')}.</b> "Fifteen minutes. I see no tests and no`
            + ` README yet, and nested transactions are not built. What will you`
            + ` do with the time?"`,
          a: `"Tests and the README. You will run this after I have gone, and the`
            + ` README is the only thing that speaks for me then. Nested`
            + ` transactions I will say: my session already holds a stack of write`
            + ` sets, so an inner COMMIT pops the top one and merges it into the`
            + ` one below, and an inner ROLLBACK pops it and drops it. I will write`
            + ` that under 'next' in the README." This is a choice of scope said`
            + ` aloud, which is ${c3('u43', 'review', 'what a reviewer reads first')}.` }),
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'graded', kind: 'practice', covers: ['K23', 'K14', 'K16'],
      short: 'Score it',
      nofig: 'a list the reader ticks, and the output of their own run',
      question: 'How did the two hours go?',
      parts: [
        p(`The clock has stopped. Run the grader one last time and keep what it`
          + ` printed. It scores the code, one requirement line at a time. The list`
          + ` below scores the hand-over and the two hours; you tick it yourself,`
          + ` honestly.`),
        after('Open when the clock has stopped: what each line of the grader asks',
          table(['line', 'it does', 'and requires'], [
            [k('R1'), 'SET, GET, DEL, an unknown word, a SET with no value',
              'the agreed replies; a bad line answers ERR and the next line still'
                + ' works'],
            [k('R2'), 'a key with ten seconds, the clock moved by hand',
              'live at nine, gone at ten; a plain SET clears a deadline; a later'
                + ' deadline replaces an earlier one'],
            [k('R3'), 'three hundred keys die and nobody reads them',
              `${k('size()')} still counts them; one ${k('purge()')} removes`
                + ` exactly those; a key set again for later stays`],
            [k('R4'), 'the example in the statement, with two command loops',
              'each reply as the statement gives it; COMMIT with nothing open is ERR'],
            [k('R5'), 'DEL and SET inside a transaction, then ROLLBACK; seconds'
              + ' inside a transaction', 'nothing of a rolled-back transaction'
              + ' remains; the seconds count from the SET'],
            [k('R6'), 'A reads a key, B writes it, A writes it and commits',
              `A's COMMIT is ERR; none of A's writes landed, not even to another`
                + ` key; A can begin again`],
            [k('R7'), `eight threads, ${N('12000', 'grade-model.txt')} rounds of`
              + ` SET, GET, GET, DEL`, 'every reply right; the count of keys at the'
              + ' end exact'],
            [k('R8'), `eight threads add one to a counter inside a transaction,`
              + ` ${N('1200', 'grade-model.txt')} times in all, trying again when`
              + ` refused`, 'the counter equals the number of commits that said OK'],
            [k('R9'), 'sets, a delete, a transaction, an open transaction; then a'
              + ' second store on the same directory, the first never closed',
              'what was committed is back; the open transaction and a key that'
                + ' died meanwhile are not'],
            [k('R10'), 'fifty keys, SAVE, two more changes, a restart',
              'the snapshot and what came after it are both back'],
            [k('R11'), 'one COMMIT of three keys; the file that grew is cut at'
              + ' every byte of that growth, and a store is opened on each cut',
              'each one comes back as before the commit or as after it, never as'
                + ' part of it'],
            [k('R12'), `${k('java Main dir')} twice, as two processes`,
              'the replies on standard output; the second process reads what the'
                + ' first wrote'],
            [`${k('X1')}, ${k('X2')}`, 'the two stretch goals',
              'reported; not part of the verdict'],
          ])
          + p(`The numbers in ${k('R7')} and ${k('R8')} are the same for every`
            + ` answer: they are the oracle's own loop counts. Those two lines run`
            + ` threads, so a store with a race can pass on one run and fail on the`
            + ` next; run the grader three times before you believe a pass. No line`
            + ` measures O(${g('1')}): that one you say aloud.`)),
        p(`How a hand-over is read after you have left, and what the reader looks`
          + ` at first, is taught here: ${c3('u43', 'review', 'the review of a'
            + ' package')} and ${c3('u49', 'graded', 'how this kind of round is'
            + ' graded')}. The list below is this preparation's practice. No report`
          + ` says an interviewer scores these lines.`),
        rubric([
          'I asked at least eight of the twelve before I typed any code (the count'
            + ' under the question box).',
          'What was agreed is at the top of my entry file as numbered lines, with a'
            + ' line for what is out.',
          'I typed SET and GET at my own running program before minute forty.',
          'I built in the statement\'s order, and every band ended with something that'
            + ' ran.',
          'I said the cost of SET, GET, DEL and one purge pass aloud.',
          'My transaction holds no lock while it is open, and I said why.',
          'One COMMIT is one record on disk, or my README says it is not.',
          'The folder compiles with one command, and that command is in the README.',
          'There are tests somebody else can run with one command, and they end in'
            + ' a line that says pass or fail.',
          'The README says what is built, what is not, what is weak, and what I'
            + ' would do next.',
          'My demo printed one result for each numbered line.',
          'For each visit I answered aloud before I opened the answer.',
          'I named one weak point of my own code without being asked.',
          'The grader printed PASS on its last line.',
        ]),
        p(`Ten or more ticks, with the folder compiling and nine of the twelve`
          + ` requirement lines passing, is a strong hand-over by this`
          + ` preparation's own bar. A PASS on every line in two hours is the`
          + ` target for the second time you do this round, not the first. If the`
          + ` tests or the README are missing, that is the thing to fix first: do`
          + ` the last twenty minutes again tomorrow, on the code you have.`),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'model', kind: 'result', covers: ['K14', 'K16', 'K23'],
      short: 'After: a model two hours',
      question: 'What does a strong hand-over look like?',
      parts: [
        p(`Everything here is folded. Open it only when you have a verdict of your`
          + ` own; it is worth much less before.`),
        after('Open after your attempt: the two hours as they were spoken', [
          p(`This is a rehearsal script written for this preparation, in the order`
            + ` the two hours run. It is not a transcript of the real round. A full`
            + ` worked example of a two-hour round, with the interviewer answering`
            + ` back, is ${c3('u49', 'worked', 'here')}.`),
          dialogue([
            { beat: 'The first twelve minutes: no code' },
            { who: 'you', text: '"Let me say it back in one breath: a hash map'
              + ' behind a lock, a deadline on each entry, a private set of writes'
              + ' for each open transaction, and a log on disk. Now the lines I'
              + ' cannot build without asking."' },
            { who: 'you', text: '"The replies: what does GET say for a missing key,'
              + ' and DEL? Seconds count from the SET? And give me the clock, so my'
              + ' tests do not sleep."' },
            { who: 'them', text: `"${k('(nil)')}, and ${k('1')} or ${k('0')}. Yes.`
              + ` Take the clock."` },
            { who: 'you', text: '"A session is one client with one thread? Two'
              + ' transactions on one key: I would let the first commit win and'
              + ' refuse the second, holding no lock while a transaction is open."' },
            { who: 'them', text: '"Yes. A key it only read counts too."' },
            { who: 'you', text: '"Durable against a kill of the process, or only'
              + ' at SAVE? And is a commit all or nothing on disk as well?"' },
            { who: 'them', text: '"Against a kill. All or nothing."' },
            { who: 'you', text: '"No capacity, so nothing is evicted? Then no'
              + ' order of use is kept, a read changes nothing, and a read-write'
              + ' lock is the right lock here. With LRU it would not be. I will'
              + ' type what we agreed, and what is out: a network, more than one'
              + ' process, values with spaces, forcing every commit to the disk."' },
            { beat: 'To minute thirty five: the store, the loop, the lock' },
            { who: 'you', text: `"The map holds an entry that never changes: value,`
              + ` deadline, version. A write replaces the whole entry. GET is one`
              + ` lookup under the read lock. The command loop is a table from the`
              + ` command word to a handler, so a new command is one line. I will`
              + ` run it now and type at it."` },
            { beat: 'To minute fifty five: expiry' },
            { who: 'you', text: `"Lazy is one private method, ${k('live')}: an`
              + ` entry past its deadline is absent. Every read goes through it.`
              + ` Active is ${k('purge')}: pop the heap while the top is due, check`
              + ` each pair against the entry, sixty-four at most in one hold of the`
              + ` write lock. The thread only calls ${k('purge')}; my test calls it`
              + ` directly."` },
            { beat: 'To minute eighty: transactions' },
            { who: 'you', text: `"The session holds a stack of write sets. A SET in`
              + ` a transaction goes into the top one, and the session notes the`
              + ` version the key had. A read looks down the stack, then at the`
              + ` store. COMMIT hands the store one write set: under the write lock`
              + ` it checks the versions, then writes all of it. A write outside a`
              + ` transaction is a write set of one, so there is one way in."` },
            { beat: 'To minute one hundred: the disk' },
            { who: 'you', text: `"One commit is one line of the log, with a`
              + ` checksum, written before the map changes. At restart I read lines`
              + ` until one fails its checksum and cut the file there. The line`
              + ` holds the deadline, not the seconds, so replaying it twice gives`
              + ` the same store. SAVE writes everything live to a new file, renames`
              + ` it over the snapshot in one step, then empties the log."` },
            { beat: 'To minute one hundred and twelve: tests and the README' },
            { who: 'you', text: '"Six tests, one for each requirement, no'
              + ' framework: one command runs them and the last line says pass or'
              + ' fail. The README: how to run, what is built, the decisions, what'
              + ' is weak, what is next."' },
            { beat: 'The last eight minutes' },
            { who: 'you', text: '"The demo prints one result for each numbered'
              + ' line. What is weak: the log line is written under the write lock,'
              + ' so disk time is lock time; it is handed to the operating system,'
              + ' not forced to the disk, so a power cut can lose the last commits;'
              + ' a refused commit throws the whole transaction away. Next I would'
              + ' add group commit with a forced write."' },
          ]),
        ].join('\n')),
        after('Open after your attempt: the code, in the order it was typed', [
          p(`Ten Java files and a README. The entry file was started first, with`
            + ` the numbered lines, and finished last. The stretch goals are in`
            + ` this code, and they are small: six lines of ${k('Session.commit')}`
            + ` and ${k('WriteLayer.absorb')} for one, a second map kept at two`
            + ` private methods for the other. It is more than most people type in`
            + ` two hours. The required lines alone are the same files without`
            + ` those.`),
          FILE({ file: M('models/Entry.java'), notes: [
            { lines: '7-10', text: `Every field is final. A write makes a new`
              + ` entry and swaps it in, so a reader that has an entry in hand never`
              + ` sees a value from one write and a deadline from another. An object`
              + ` that never changes after it is made is called ${t('immutable')};`
              + ` this one is an <b>immutable value object</b>. The version is what makes "the`
              + ` first commit wins" a comparison of two numbers.` },
          ] }),
          flow(`The store needs to know which key dies next without looking at`
            + ` every key. That is the next file.`),
          FILE({ file: M('models/ExpiryHeap.java'), notes: [
            { lines: '21-22', text: `The earliest deadline on top. Adding a pair`
              + ` costs a logarithm; looking at the top costs nothing.` },
            { lines: '28-32', text: `It hands back a key only if its pair is due.`
              + ` It does not know whether that key was written again since: the`
              + ` store checks.` },
          ] }),
          flow(`Those two are all the plain store needs. A transaction needs two`
            + ` more small types: one intended change, and a set of them.`),
          FILE({ file: M('models/Write.java'), notes: [
            { lines: '9-11', text: `The deadline is an absolute second, fixed when`
              + ` the SET is said. So this one object can sit in an open`
              + ` transaction, be applied to the store, and be written to the log,`
              + ` and mean the same in all three. A null value is a delete.` },
          ] }),
          flow(`A transaction is a set of these that the store has not seen yet.`),
          FILE({ file: M('models/WriteLayer.java'), notes: [
            { lines: '12-13', text: `Two maps. What this transaction wants to`
              + ` write, in the order it said it; and the version each key had when`
              + ` the transaction first touched it. A transaction that collects its`
              + ` changes and hands them over once is called a <b>unit of`
              + ` work</b>.` },
            { lines: '27-30', text: `Only the first sight counts. If the`
              + ` transaction reads a key twice, it is the first version it must`
              + ` still find at COMMIT.` },
            { lines: '40-46', text: `The first stretch goal, whole. An inner`
              + ` COMMIT pours its writes over the outer ones; what the outer one`
              + ` saw first stays what it saw.` },
          ] }),
          p(`${k('models/ConflictException.java')} is eight lines: a runtime`
            + ` exception whose message names the key. It is not shown.`),
          flow(`Before the store itself, the class that owns the two files on`
            + ` disk. The store will call three of its methods.`),
          FILE({ file: M('repository/Journal.java'), notes: [
            { lines: '17-22', text: `The format, decided before any code: one`
              + ` commit, one line. This is the sentence the visit at minute one`
              + ` hundred was about.` },
            { lines: '42-53', text: `Restart: the snapshot, then the log. The log`
              + ` is then cut to the last whole line, so the next commit is not`
              + ` appended after half a record.` },
            { lines: '56-72', text: `A line counts only if it ends in a newline`
              + ` and its checksum matches. The first line that does not ends the`
              + ` reading: everything after a torn record is unknown.` },
            { lines: '88-95', text: `One call to the operating system for the`
              + ` whole commit. This is a <b>write-ahead log</b>: the store calls`
              + ` this before it changes the map.` },
            { lines: '103-117', text: `A new file, then a rename over the old one.`
              + ` The rename is one step: a reader of the directory finds the old`
              + ` snapshot or the new one, never half of one. The log is emptied`
              + ` last.` },
          ] }),
          flow(`Now the class every session shares. It is the only place that`
            + ` holds the lock.`),
          figCommit,
          FILE({ file: M('services/KeyValueStore.java'), notes: [
            { lines: '25-32', text: `The map is the store. The heap, the index and`
              + ` the journal each do one other job and know nothing of each other;`
              + ` this class keeps them in step under one lock. That is <b>single`
              + ` responsibility</b>. The clock is handed in, so a test moves time`
              + ` by adding to a number: <b>dependency inversion</b>.` },
            { lines: '35-41', text: `Restart is the same code as a commit: each`
              + ` change from disk goes in through ${k('place')}.` },
            { lines: '47-56', text: `A read takes the read lock, so many readers`
              + ` run together. It removes nothing: a dead entry is only reported`
              + ` absent. That is what lets a read share the lock.` },
            { lines: '74-92', text: `<b>Decide, then mutate.</b> The loop over`
              + ` what was seen can refuse; after it nothing can. Checking a version`
              + ` instead of holding a lock while the transaction is open is called`
              + ` <b>optimistic concurrency</b>. Then the log, then the map.` },
            { lines: '108-129', text: `At most sixty-four pops in one hold of the`
              + ` lock, then the lock is released and taken again. A pair whose key`
              + ` is gone, or was set again for later, is stale and is dropped`
              + ` without touching the map.` },
            { lines: '148-163', text: `SAVE holds the read lock. Readers go on;`
              + ` commits wait, which keeps the log still while it is emptied.` },
            { lines: '190-197', text: `<b>One way in.</b> A commit, a plain SET, a`
              + ` DEL and the restart all end here. The second stretch goal is the`
              + ` one line that adds to ${k('byValue')}.` },
            { lines: '199-206', text: `<b>One way out.</b> An overwrite, a delete`
              + ` and a purge all leave here, so the index cannot miss one.` },
          ] }),
          flow(`The store knows nothing of clients. One client is the next class:`
            + ` a stack of write sets over the store.`),
          FILE({ file: M('services/Session.java'), notes: [
            { lines: '23-33', text: `Own writes first, innermost first. Otherwise`
              + ` the store, and the version is noted before the value is read. If`
              + ` a commit lands between those two calls, this transaction holds an`
              + ` older version than the value it read, and will be refused: the`
              + ` safe mistake.` },
            { lines: '45-54', text: `Outside a transaction a write is a write set`
              + ` of one, applied at once. So there is no second path into the`
              + ` store for plain writes: the log and the index need no special`
              + ` case.` },
            { lines: '64-72', text: `Inner: merge and stop. Outer: hand the store`
              + ` the set. The layer is popped before the store is called, so a`
              + ` refused commit leaves no transaction open.` },
          ] }),
          flow(`Last of the classes: the text in front of a session.`),
          FILE({ file: M('services/CommandLoop.java'), notes: [
            { lines: '20-30', text: `A table from the command word to a function.`
              + ` A new command is one more line here; ${k('run')} never changes.`
              + ` Each command as an object behind one signature is the`
              + ` <b>Command</b> pattern in its smallest form.` },
            { lines: '33-44', text: `Every way a line can go wrong ends in a reply`
              + ` that starts ERR. The loop never dies on a bad line, and a refused`
              + ` COMMIT reaches the client as text.` },
          ] }),
          flow(`The entry file: what was agreed, what is out, one line for each`
            + ` class, the command line, and a demo that prints one result for`
            + ` each numbered line.`),
          FILE({ file: M('Main.java'), notes: [
            { lines: '14-27', text: `Typed in the first twelve minutes, from the`
              + ` answers. Lines six and seven were marked as stretch from the`
              + ` start.` },
            { lines: '29-31', text: `Said aloud and written down, so that "you`
              + ` did not force it to the disk" has an answer on the screen.` },
            { lines: '33-43', text: `One line for each class: its folder and its`
              + ` job.` },
            { lines: '50-62', text: `With a directory it is the command line, on`
              + ` the real clock, with the purge thread started. With nothing it is`
              + ` the demo.` },
          ] }),
          flow(`Run it with no argument. Each numbered line of the comment gets its`
            + ` results; line five comes last because it ends the first store.`),
          RUN('demo-model.txt', 'lab/u24/model/Main.java'),
          figLanes,
          p(`Block three of that run is the drawing: the six steps of the statement's`
            + ` own example. The run shows ${N('35', 'demo-model.txt')} results.`),
          flow(`The tests that are handed over with it. They use only the two`
            + ` agreed classes and the clock.`),
          FILE({ file: M('tests/StoreTest.java'), notes: [
            { lines: '7-11', text: `No framework to install: a reviewer runs one`
              + ` command. Each test opens its own store on its own directory, so`
              + ` the order of tests does not matter.` },
          ] }),
          flow(`Run them: one line for each check, and a last line a reviewer can`
            + ` read without reading the rest.`),
          RUN('tests-model.txt', 'lab/u24/model/tests/StoreTest.java'),
          p(`The README is ${k('prep/rounds/u24/lab/u24/model/README.md')}: how to`
            + ` run, a table from each requirement to its class, four decisions,`
            + ` five weak points, and what comes next. Read it beside your own.`),
          RUN('grade-model.txt', 'lab/u24/drill/Grade.java',
            { caption: 'the same grader you ran, on lab/u24/model' }),
          p(`${k('R11')} made ${N('88', 'grade-model.txt')} cuts. All but one came`
            + ` back as before the commit, because the commit is one line and a`
            + ` line counts only when it is whole.`),
        ].join('\n')),
        after('Open after your attempt: the log most people write', [
          p(`The statement's own suggested approach says "a WAL appended on every`
            + ` mutation". Read under the clock, that becomes: write one line for`
            + ` each key that changes. It is a reasonable design, and for plain`
            + ` writes it is the same thing. It differs only inside a COMMIT.`),
          FILE({ file: 'lab/u24/wrong/repository/Journal.java', notes: [
            { lines: '89-99', text: `The only method that differs from the model.`
              + ` Each line has its own checksum and is whole on its own. A commit`
              + ` of three keys is three lines, and the process can die after the`
              + ` first or the second.` },
          ] }),
          flow(`Put that one file into the model answer and run the grader on the`
            + ` result.`),
          RUN('grade-wrong.txt', 'lab/u24/run-all.sh',
            { caption: 'the grader on the model answer with this one file put in' }),
          p(`Eleven lines still pass, a restart and both thread lines among them.`
            + ` Only the cut finds it: with the log cut at byte`
            + ` ${N('105', 'grade-wrong.txt')} of ${N('175', 'grade-wrong.txt')}`
            + ` the first line of the commit is whole and the second is not, so`
            + ` one key comes back new and two come back old. Your own tests would`
            + ` not have found this unless one of them cuts the file.`),
          check({
            q: `Your own log: how many times does one COMMIT of three keys call`
              + ` write? Find the line in your attempt, then open.`,
            a: `Once, if the whole write set is built into one record before the`
              + ` call. Three times, if the call is inside the loop over the`
              + ` writes. A begin marker and an end marker around three lines is`
              + ` the other honest design: then the restart must drop every line`
              + ` after a begin that has no end. The single record is derived step`
              + ` by step in ${unit('u23', 'onerecord',
                'unit twenty-three, one record for one commit')}.` }),
        ].join('\n')),
        after('Open after your attempt: the suggested approach, and your finished stack', [
          p(`The statement came with a suggested approach. Here it is, line by line,`
            + ` beside what the model answer did and what the cache you built over`
            + ` the earlier units does. The model answer is small; the finished`
            + ` cache does the same with every other concern switched on. This run`
            + ` asks it the statement's lines.`),
          RUN('on-the-stack.txt', 'lab/u24/drivers/OnTheStack.java'),
          table(['the statement suggests', 'the model answer', 'your finished cache',
            'where you built it'], [
            ['a hash map under a read-write lock',
              `yes: ${k('ReentrantReadWriteLock')}; a read changes nothing`,
              `one plain lock: with a capacity a read reorders the entries, so`
                + ` every read is a write`,
              unit('u04', 'reads', 'unit four')],
            ['a lazy check, and a purge thread over a min-heap',
              `${k('live')}, ${k('purge')}, ${k('ExpiryHeap')}`,
              `private ${k('find')}; the heap purged on each write; ${k('sweep')}`,
              unit('u03', 'heap', 'unit three')],
            ['a layer stack for each session, with buffered writes',
              `${k('Session')}, ${k('WriteLayer')}`,
              `${k('Session')}, ${k('WriteLayer')}`,
              unit('u21', 'layer', 'unit twenty-one')],
            ['the whole write set applied under one hold of the write lock',
              k('KeyValueStore.applyAll'), k('Cache.applyAll'),
              unit('u21', 'whole', 'unit twenty-one')],
            ['optimistic version validation on commit',
              `the loop at the top of ${k('applyAll')}; ${k('Entry.version')}`,
              `${k('Node.version')}; ${k('ConflictException')}`,
              unit('u21', 'first', 'unit twenty-one')],
            ['a log appended on every mutation; SAVE snapshots and truncates;'
              + ' replay on restart',
              `${k('Journal')}: one line for one commit`,
              `${k('Journal')}: one record for one commit, a torn one cut off`,
              unit('u23', 'log', 'unit twenty-three')],
            ['an inner commit merges into its parent layer',
              k('WriteLayer.absorb'),
              `${k('MergeIntoParent')}, one of two rules behind ${k('CommitRule')}`,
              unit('u21', 'nested', 'unit twenty-one')],
            ['a value-to-keys index kept in sync on commit',
              `${k('byValue')}, kept in ${k('place')} and ${k('drop')}`,
              'a card: derived state kept where every entry enters and leaves',
              unit('u15', 'count', 'unit fifteen')],
            ['a command line', k('CommandLoop'), k('CommandLoop'),
              unit('u13', 'loop', 'unit thirteen')],
          ]),
          p(`One line of the suggestion needs care: "appended on every mutation".`
            + ` For a transaction the mutation is the commit, not each SET inside`
            + ` it. That is the fold above.`),
          p(`What the runs do not show. Nothing here forces one exact`
            + ` interleaving: the two thread lines run eight clients and compare`
            + ` the end state, so a race that needs one rare schedule can pass.`
            + ` Nothing pulls real power: the cut is made on a copy of the file,`
            + ` after the fact, which is what a killed process leaves but not what`
            + ` a disk that reorders writes can leave. No line measures that SET,`
            + ` GET and DEL are constant time. The finished cache has no FIND`
            + ` command, so the index is not compared on it. And the grader reads`
            + ` only replies: it does not check that your README is true.`),
          p(`The same kind of round in the earlier preparation, with the long`
            + ` format's clock: ${c3('u43', 'takehome',
              'the take-home version of a hand-over')}.`),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'names', kind: 'result', covers: ['K14', 'K16', 'K23'],
      short: 'After: the names',
      nofig: 'a table of names against code shown in the fold above',
      question: 'Which patterns and principles did the model answer use?',
      parts: [
        after('Open after your attempt: the names, and the lines to say', [
          table(['name', 'where in the code', 'the line to say',
            'where it would be wrong'], [
            ['Unit of work', `${k('WriteLayer')}; ${k('KeyValueStore.applyAll')}`,
              '"A transaction collects its writes beside the store and hands them'
                + ' over once. The store applies all of them or none."',
              'A transaction of a million writes: the whole set sits in memory'
                + ' until COMMIT.'],
            ['Optimistic concurrency', `${k('Entry.version')}; ${k('WriteLayer.saw')};`
              + ` the first loop of ${k('applyAll')}`,
              '"No lock is held while a transaction is open. At COMMIT I check'
                + ' that every key it saw still has the version it saw."',
              'Many clients all writing one key: most commits are refused'
                + ' and retried. A lock on the key is better there.'],
            ['Write-ahead log', `${k('Journal.append')}, called before`
              + ` ${k('place')}`,
              '"A commit is one checksummed line, on its way to disk before'
                + ' anyone can read the change."',
              'A cache of values that can be loaded again: the log costs a disk'
                + ' write for data nobody needs to keep.'],
            ['Command (a table of handlers)', `${k('CommandLoop.handlers')}`,
              '"A command word maps to a function. A new command is one line,'
                + ' and the loop that reads lines never changes."',
              'Three commands that will never grow: a switch is shorter and'
                + ' easier to read.'],
            ['Immutable value object', `${k('Entry')}, ${k('Write')}`,
              '"A write replaces the whole entry, so a reader can never see half'
                + ' a change."',
              'Large values changed in place many times a second: each change'
                + ' would copy the whole value.'],
            ['One way in, one way out', `${k('place')}, ${k('drop')}`,
              '"Every change to a key passes two private methods, so the index'
                + ' and the heap cannot miss one."',
              'Nowhere in a store. It costs nothing but discipline.'],
            ['Decide, then mutate (fail fast)', `${k('applyAll')}: the check, then`
              + ` the log, then the map`,
              '"Everything that can refuse a commit runs before anything is'
                + ' written, so a refusal leaves nothing behind."',
              'When the check itself needs the write to have happened, as with a'
                + ' unique index kept by a database.'],
            ['Dependency inversion', `the clock as a ${k('LongSupplier')} handed`
              + ` to the store`,
              '"The store does not read the system time. My tests move time by'
                + ' adding to a number."',
              'A value that never varies and is never tested, where a parameter'
                + ' is only noise.'],
            ['Single responsibility', `${k('ExpiryHeap')} times, ${k('Journal')}`
              + ` persists, ${k('Session')} holds one client's writes;`
              + ` ${k('KeyValueStore')} holds the lock`,
              '"Each of those I wrote and could test alone. The store is the one'
                + ' place that keeps them in step."',
              'If each small class needed the lock for itself, splitting them'
                + ' would mean passing the lock around.'],
            ['Strategy, said and not built', `nothing; ${k('Session.commit')}`
              + ` merges into the parent in four lines`,
              '"If you want a second meaning for an inner COMMIT, I would put it'
                + ' behind an interface. For one meaning, a method is enough."',
              'Building the interface first, in a round with one rule. That is'
                + ' the principle called YAGNI: you are not going to need it yet.'],
          ]),
          SAY(`"It is a hash map of immutable entries behind a read-write lock.`
            + ` Expiry is lazy on a read and active through a heap, in batches. A`
            + ` transaction is a private set of writes with the versions it saw;`
            + ` COMMIT checks those versions and applies the set in one hold of the`
            + ` write lock, after one line of the log. A restart replays the`
            + ` snapshot and the log, and stops at a torn line."`,
            'grade-model.txt'),
          defend({
            lead: ` Say why, aloud, for each of these. They are the questions this`
              + ` design draws:`,
            items: [
              `A read-write lock here, when your cache uses one plain lock.`,
              `A read does not remove a dead entry.`,
              `The purge works in batches of sixty-four.`,
              `A transaction notes the version of a key it only read.`,
              `One COMMIT is one line of the log.`,
              `The log holds the deadline, not the seconds.`,
              `SAVE takes the read lock, not the write lock.`,
              `There is no interface for what an inner COMMIT means.`,
            ] }),
        ].join('\n')),
      ],
    },
  ],

  sources: `The statement: the learner's own round of 2026-09-24, the first entry`
    + ` of the bank of real statements, replayed line by line in plan/ANNEX-BRIEFS.md. The interviewer's`
    + ` answers, the visits, the clock and the scoring list are this preparation's`
    + ` own. Every recording is made by prep/rounds/u24/lab/u24/run-all.sh.`,
};
