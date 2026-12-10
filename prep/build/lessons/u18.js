'use strict';
// Unit 18. A round, not a stage: the ladder, one part at a time. It changes no product
// code. Everything it quotes lives in prep/rounds/u18 and is recorded by
// prep/rounds/u18/lab/run-all.sh. The page system reads under prep/code/stages, so the
// round's folder is addressed from there as ../../rounds/u18.
//
// NOTHING ABOVE THE SECTION "model" MAY SHOW THE ANSWER. The model performance and the
// names table sit behind a field that opens only on a VERDICT line from the grader.

const {
  c3, k, n, g, p, ul, table, fileBench, flow, diffBench, run, stepper, predict, check,
  say, figure, cold, dialogue, pointedAt,
} = require('../dsl');

const ROUND = '../../rounds/u18';
const M = i => ROUND + '/model/part' + i;
const R = name => 'lab/runs/' + name;
const shown = html => html.split('>../../rounds/u18').join('>prep/rounds/u18');
const N = (value, file) => n(value, ROUND, R(file));
const RUN = (file, by, opts) => shown(run({ stage: ROUND, file: R(file), by,
  ...(opts || {}) }));
const FILE = o => shown(fileBench(o));
const SAY = (text, file) => shown(say(text,
  { from: 'measured', stage: ROUND, run: R(file) }));
const part = (name, title, html) => ({ part: name, title, html });
const GRADE = 'lab/oracle/Grade.java';

// ---------------------------------------------------------------- the locks
//
// Two kinds, both plain CSS, so nothing here needs the page's script:
//   a GATE hides everything after it in its section until its field holds a VERDICT
//   line of the right part; an ASK hides what follows it until something is written.

const LOCK_CSS = `<style>
.u18-gate:has(input:invalid) ~ * { display: none !important; }
.u18-ask:has(textarea:placeholder-shown) ~ * { display: none !important; }
.u18-gate input { min-width: min(34rem, 60vw); font-family: var(--mono); }
.u18-ask textarea { display: block; width: 100%; max-width: var(--measure);
  min-height: 6.5rem; margin: 0.4rem 0; padding: 0.5rem 0.6rem; font: inherit;
  color: var(--ink); background: var(--paper); border: 1px solid var(--line-strong);
  border-radius: 4px; }
</style>`;

const gate = (id, pattern, text) =>
  `<div class="predict u18-gate"><p class="q"><span class="tag">Locked</span> ${text}</p>`
  + `<label class="guess">Paste it <input type="text" id="${id}" required`
  + ` pattern="${pattern}" autocomplete="off" spellcheck="false"></label></div>`;

const ask = (id, lead) =>
  `<div class="predict u18-ask"><p class="q"><span class="tag">Your questions`
  + ` first</span> ${lead}</p><textarea id="${id}" placeholder=" " rows="5"`
  + ` aria-label="the questions you would ask" spellcheck="false"></textarea>`
  + `<p class="muted">What the interviewer answers opens under this box once you`
  + ` have written in it.</p></div>`;

// A rubric with ids of its own: several on one page must not share them.
const rub = (prefix, items) =>
  `<ul class="rubric">${items.map((i, idx) =>
    `<li><input type="checkbox" id="${prefix}-${idx}"><label for="${prefix}-${idx}">`
    + `${i}</label></li>`).join('')}</ul><p class="rubric-score"></p>`;

const hidden = (prefix, rows) =>
  `<div class="u18-answers">`
  + table(['a question worth asking', 'what the interviewer answers',
    'the requirement line that holds you to it'], rows.map(r => r.slice(0, 3)))
  + p(`Tick the ones you had written before this opened. These are the answers the`
    + ` grader holds you to, so read every row before you type.`)
  + rub(prefix, rows.map(r => `I asked: ${r[0]}`))
  + `</div>`;

// ---------------------------------------------------------------- the drawings

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;

const figClock = figure({
  svg: `<svg viewBox="0 0 760 214" role="img" aria-label="The seventy-five minutes of
 the round as a bar in five pieces: part one ten minutes, part two twelve, part three
 twenty-five, part four twenty, and a spoken close of five; three minutes are for
 reading the prompts. Under each part is the list of tests the grader runs at that
 part: part one alone, then parts one and two, then one to three, then one to four.">
 ${SVG_G}
 <text x="20" y="22" font-weight="600">the clock</text>
 ${box(20, 34, 86, 40)}<text x="30" y="52">part 1</text><text x="30" y="68">10 min</text>
 ${box(106, 34, 104, 40)}<text x="116" y="52">part 2</text><text x="116" y="68">12 min</text>
 ${box(210, 34, 216, 40)}<text x="220" y="52">part 3</text><text x="220" y="68">25 min</text>
 ${box(426, 34, 172, 40)}<text x="436" y="52">part 4</text><text x="436" y="68">20 min</text>
 ${box(598, 34, 60, 40, 'stroke-dasharray="5 4"')}<text x="606" y="52">spoken</text><text x="606" y="68">5 min</text>
 <text x="670" y="59">+ 3 to read</text>
 <text x="20" y="108" font-weight="600">what the grader runs when you ask for that part</text>
 ${box(20, 120, 86, 30)}<text x="30" y="140" ${MONO}>1</text>
 ${box(106, 120, 104, 30)}<text x="116" y="140" ${MONO}>1 2</text>
 ${box(210, 120, 216, 30)}<text x="220" y="140" ${MONO}>1 2 3</text>
 ${box(426, 120, 172, 30)}<text x="436" y="140" ${MONO}>1 2 3 4</text>
 ${box(598, 120, 60, 30, 'stroke-dasharray="5 4"')}<text x="606" y="140">rubric</text>
 <text x="20" y="180">A part opens when the one before it has passed. The tests of an earlier part are</text>
 <text x="20" y="198">never changed and never dropped: they run again on whatever your code has become.</text>
 </g></svg>`,
  caption: `The widths are the minutes. The dashed piece is spoken, not typed. The
second row is the whole idea of the format: by part four your code is answering
for all four parts at once.`,
});

const figLadder = figure({
  svg: `<svg viewBox="0 0 760 300" role="img" aria-label="The model answer as four
 rows, one per part. Each row names what the part added per key, what it added over
 all keys, and the lines it added inside the one write method. Part one: an Entry
 holding the value; the map; write puts or removes. Part two: nothing per key; a
 sorted set of keys; two lines in write. Part three: a deadline on the Entry; a
 history of every write and a clock; two lines in write. Part four: nothing per key;
 two piles of changes; no line in write, because undo and redo are two more callers.">
 ${SVG_G}
 <text x="20" y="22" font-weight="600">part</text>
 <text x="96" y="22" font-weight="600">per key (a field of Entry)</text>
 <text x="300" y="22" font-weight="600">over all keys (a field of the store)</text>
 <text x="560" y="22" font-weight="600">inside write()</text>
 ${box(14, 34, 732, 52)}
 <text x="20" y="56">1</text><text x="96" y="56" ${MONO}>value</text>
 <text x="300" y="56" ${MONO}>map</text><text x="300" y="74">key to Entry</text>
 <text x="560" y="56">put, or remove</text>
 ${box(14, 96, 732, 52)}
 <text x="20" y="118">2</text><text x="96" y="118">nothing</text>
 <text x="300" y="118" ${MONO}>sorted</text><text x="300" y="136">the same keys, in order</text>
 <text x="560" y="118">+ 2 lines: add, remove</text>
 ${box(14, 158, 732, 52)}
 <text x="20" y="180">3</text><text x="96" y="180" ${MONO}>expiresAt</text>
 <text x="96" y="198">default: never</text>
 <text x="300" y="180" ${MONO}>clock, history</text><text x="300" y="198">every write, by tick</text>
 <text x="560" y="180">+ 2 lines: record it</text>
 ${box(14, 220, 732, 52)}
 <text x="20" y="242">4</text><text x="96" y="242">nothing</text>
 <text x="300" y="242" ${MONO}>done, undone</text><text x="300" y="260">two piles of Change</text>
 <text x="560" y="242">nothing: undo and redo</text><text x="560" y="260">are two more callers</text>
 <text x="20" y="292">Every part is the part before it, whole, plus one row of this table.</text>
 </g></svg>`,
  caption: `A drawing of the model answer's shape, not a measurement. The counts are
in the table under it.`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 75,

  lede: `One round, cold, seventy-five minutes, from an empty file. The interviewer
gives you a key-value store in four parts. You see a part only when the tests of the
one before it pass, and every earlier test runs again on what your code has become.
Nothing on this page teaches: you are graded part by part, and the model answer
opens only after the grader has printed a verdict on yours.`,

  sections: [
    // ------------------------------------------------------------------ 0
    {
      id: 'format', kind: 'practice', covers: ['K21'],
      short: 'The round and its rules',
      question: 'What is a ladder round, and how do you take this one?',
      parts: [
        LOCK_CSS,
        p(`Some rounds do not give you the whole problem. They give you a small one,`
          + ` check it, and then add to it, three or four times. Coinbase's reported`
          + ` round is four parts on a testing site, each unlocked by the one before,`
          + ` with the earlier parts' tests run again against the later code. Meta's`
          + ` reported screening is four to five stages, each adding conditions and`
          + ` unit tests. This unit is that round. It is the tower you have been`
          + ` building for the whole of this preparation, asked in`
          + ` ${g(75)} minutes on a store small enough to type.`),
        figClock,
        p(`<b>What you hand over.</b> One class, ${k('KeyValueStore')}, with no`
          + ` package line, in ${k('prep/rounds/u18/attempt/')}. Put any other classes`
          + ` it needs beside it in that folder. Keys and values are strings. The`
          + ` folder is empty now; you start from a blank file.`),
        p(`<b>How it is graded.</b> From ${k('prep/rounds/u18')}:`
          + ` ${k('bash part1.sh')}, then ${k('bash part2.sh')}, and so on. Each`
          + ` compiles your folder against one check per requirement line of that`
          + ` part and of every part before it, runs them, and ends in one line that`
          + ` starts ${k('VERDICT: PASS')} or ${k('VERDICT: FAIL')}. Nothing is`
          + ` timed inside the grader; where a part needs time, the tests move a`
          + ` clock by hand.`),
        p(`<b>How the page works.</b> Each part below has the prompt as the`
          + ` interviewer says it, the signatures the tests call, a clock, and a box`
          + ` for the questions you would ask before typing. The interviewer's`
          + ` answers open when you have written yours. The next part is locked`
          + ` until you paste the line ${k('VERDICT: PASS')} of the part before it.`
          + ` If a part's clock runs out, the round ends there: paste the verdict`
          + ` you have into the last section and read the model answer for the`
          + ` parts you reached, then take the round again another day.`),
        p(`<b>Three things not to do.</b> Do not open`
          + ` ${k('prep/rounds/u18/lab/')} or ${k('prep/rounds/u18/model/')} before`
          + ` the round is over: the tests name the next part's methods, and the`
          + ` model is the answer. Do not open the finished cache to copy from; this`
          + ` is a blank-file round. And do not skip the questions: the prompt of`
          + ` every part leaves things out on purpose.`),
        p(`How a round is opened, clarified, narrated and closed is one craft, and`
          + ` it is taught once, in`
          + ` ${c3('u10', 'perform', 'the full worked round of the earlier preparation')}.`
          + ` The short clock of each part here is the subject of`
          + ` ${c3('u42', 'short', 'the short formats')}, and what to do when a part`
          + ` will not pass is in`
          + ` ${c3('u44', 'stuck', 'being stuck with the clock running')}. None of`
          + ` it is repeated on this page.`),
        check({
          q: `Before you start: say aloud what "the earlier tests run again" should`
            + ` change about how you write part one. One sentence.`,
          a: `Whatever you say is yours; the round will tell you whether it was`
            + ` enough. There is no model answer to this one before the attempt.` }),
      ],
    },

    // ------------------------------------------------------------------ 1
    {
      id: 'part1', kind: 'practice', covers: ['K21'],
      short: 'Part one',
      nofig: 'a cold part of a round: a picture here would be part of the answer',
      question: 'Part one of four: set, get, delete',
      parts: [
        `<blockquote><p>"We will build an in-memory key-value store, in four parts.`
          + ` You get the next part when the tests of the current one pass, and the`
          + ` earlier tests keep running against your code. Part one: set, get and`
          + ` delete. Keys and values are strings."</p></blockquote>`,
        shown(cold({
          minutes: 10, stage: ROUND, grader: 'part1.sh',
          prompt: `Start the clock, write your questions in the box below, then`
            + ` write ${k('attempt/KeyValueStore.java')} from an empty file. Run`
            + ` the grader from ${k('prep/rounds/u18')}.`,
          print: [
            'An in-memory key-value store, in four parts. Earlier tests keep running.',
            'new KeyValueStore()',
            'void set(String key, String value)',
            'String get(String key)',
            'boolean delete(String key)',
          ],
        })),
        ask('u18-q1', `The prompt is three method names. Write every question you`
          + ` would ask before typing a line.`),
        hidden('u18-h1', [
          ['What does get return for a key that is not there?', `${k('null')}.`,
            k('1.1')],
          ['What does set do to a key that is already there?',
            'It replaces the value. That is the "update" of the prompt.', k('1.3')],
          ['What does delete return?',
            `${k('true')} if it removed the key, ${k('false')} if the key was not`
              + ` there.`, k('1.4') + ', ' + k('1.5')],
          ['A null key, or a null value?',
            `Refused with ${k('IllegalArgumentException')}, and nothing changes.`,
            k('1.7')],
          ['Is it called from more than one thread?',
            '"Not yet. I will ask at the end."', 'the spoken close'],
          ['Is there a limit on how much it holds?',
            'No. Nothing is ever evicted in this round.', 'none'],
          ['What will the later parts add?',
            '"More operations. Nothing I have given you will change."',
            'every later part runs these lines again'],
        ]),
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'part2', kind: 'practice', covers: ['K21'],
      short: 'Part two',
      nofig: 'a cold part of a round: a picture here would be part of the answer',
      question: 'Part two of four: opens when part one has passed',
      parts: [
        gate('u18-g2', '\\s*VERDICT: PASS\\s+part 1:.*',
          `Paste the last line the grader printed for part one. This part opens when`
          + ` that line says PASS.`),
        `<blockquote><p>"Good. Part two: scan. Give me the keys that start with a`
          + ` prefix."</p></blockquote>`,
        shown(cold({
          minutes: 12, stage: ROUND, grader: 'part2.sh',
          prompt: `Start the clock, write your questions, then add to the same`
            + ` file. Say aloud what a scan costs before you write it. The grader`
            + ` runs part one again, then part two.`,
          print: [
            'Part two: the keys that start with a prefix.',
            'List<String> scan(String prefix)',
            'Everything of part one still holds.',
          ],
        })),
        ask('u18-q2', `One method name and one sentence. Write what you would ask.`),
        hidden('u18-h2', [
          ['In what order do the keys come back?',
            `Smallest first, in plain ${k('String')} order: an upper-case letter`
              + ` sorts before a lower-case one.`, k('2.1') + ', ' + k('2.6')],
          ['What does the empty prefix return?', 'Every key.', k('2.2')],
          ['Nothing matches. What is returned?', `An empty list, never ${k('null')}.`,
            k('2.3')],
          ['Keys only, or keys with their values?', 'Keys only.', k('2.1')],
          ['A null prefix?', `Refused with ${k('IllegalArgumentException')}.`, k('2.7')],
          ['May the caller change the list it gets back?',
            'Yes, and that must change nothing in the store.', k('2.8')],
          ['How often is scan called, against how many keys?',
            '"Often, and there are many keys. Do not walk all of them for a short'
              + ' answer." No test measures it; you are expected to say the cost.',
            'none: said aloud'],
        ]),
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'part3', kind: 'practice', covers: ['K03', 'K21'],
      short: 'Part three',
      nofig: 'a cold part of a round: a picture here would be part of the answer',
      question: 'Part three of four: opens when part two has passed',
      parts: [
        gate('u18-g3', '\\s*VERDICT: PASS\\s+part 2:.*',
          `Paste the last line the grader printed for part two. This part opens when`
          + ` that line says PASS.`),
        `<blockquote><p>"Part three is about time. A key can be set with a time to`
          + ` live. And I want to read the store as it was at an earlier`
          + ` time."</p></blockquote>`,
        shown(cold({
          minutes: 25, stage: ROUND, grader: 'part3.sh',
          prompt: `The longest part. Start the clock, write your questions, then`
            + ` add to the same file. The grader runs parts one and two again, then`
            + ` part three.`,
          print: [
            'Part three: a time to live per key, and reads as of an earlier time.',
            'new KeyValueStore(java.util.function.LongSupplier clock)',
            'void set(String key, String value, long ttl)',
            'String getAsOf(String key, long tick)',
            'List<String> scanAsOf(String prefix, long tick)',
            'Everything of parts one and two still holds, new KeyValueStore() included.',
          ],
        })),
        ask('u18-q3', `This prompt hides more than the first two together. Write`
          + ` every question you would ask about time, about the deadline, and`
          + ` about "as it was".`),
        hidden('u18-h3', [
          ['Who says what time it is, and in what unit?',
            `The caller hands the store a clock; ${k('clock.getAsLong()')} is the`
              + ` tick now. A time to live is a number of ticks. The clock never`
              + ` goes backwards.`, 'every line of part three'],
          ['Does the constructor with no clock still exist?',
            'Yes. The earlier tests call it. Its clock never moves.',
            'parts one and two, run again'],
          ['At the tick of the deadline itself, can the key be read?',
            `No. A key set at tick ${g(5)} with a time to live of ${g(10)} reads at tick`
              + ` ${g(14)} and not at tick ${g(15)}.`, k('3.1')],
          ['An expired key: what do scan and delete say about it?',
            `It is not there. A scan leaves it out; a delete returns`
              + ` ${k('false')}.`, k('3.2')],
          ['A plain set on a key that has a deadline?',
            'The deadline is gone; the key no longer expires.', k('3.3')],
          ['A second set with a time to live?',
            'It counts from that set, not from the first.', k('3.4')],
          ['A time to live of zero, or less?',
            `Refused with ${k('IllegalArgumentException')}; nothing changes.`, k('3.5')],
          ['"As it was": the last write at or before that tick?',
            `Yes. Before the first write of the key it is ${k('null')}. After a`
              + ` delete it is ${k('null')} from the tick of the delete on.`,
            k('3.6') + ', ' + k('3.7')],
          ['Does a read as of a tick know about a deadline that passed?',
            `Yes. A key whose deadline is at or before that tick reads as`
              + ` ${k('null')}, though nothing was written at the deadline.`, k('3.8')],
          ['Two writes to one key in the same tick?',
            'The later one is the value of that tick.', k('3.9')],
          ['What is scanAsOf?',
            'The keys that start with the prefix and could be read at that tick,'
              + ' smallest first: the whole store as it was.', k('3.10')],
          ['How far back must it remember?',
            '"All the way, today. Tell me what that costs."', 'none: said aloud'],
        ]),
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'part4', kind: 'practice', covers: ['K15', 'K21'],
      short: 'Part four',
      nofig: 'a cold part of a round: a picture here would be part of the answer',
      question: 'Part four of four: opens when part three has passed',
      parts: [
        gate('u18-g4', '\\s*VERDICT: PASS\\s+part 3:.*',
          `Paste the last line the grader printed for part three. This part opens when`
          + ` that line says PASS.`),
        `<blockquote><p>"Last part. Undo and redo."</p></blockquote>`,
        shown(cold({
          minutes: 20, stage: ROUND, grader: 'part4.sh',
          prompt: `Start the clock, write your questions, then add to the same`
            + ` file. The grader runs parts one, two and three again, then part four.`,
          print: [
            'Part four: undo and redo.',
            'boolean undo()',
            'boolean redo()',
            'Everything of parts one to three still holds.',
          ],
        })),
        ask('u18-q4', `Four words of prompt. Write what you would ask: what counts`
          + ` as one step, and what undo means for everything part three added.`),
        hidden('u18-h4', [
          ['What is one step?',
            `One call of set or delete that changed the store. A delete that`
              + ` returned ${k('false')} is not a step.`, k('4.6')],
          ['What do undo and redo return?',
            `${k('true')} if there was a step to take back or to repeat,`
              + ` ${k('false')} if there was none.`, k('4.1')],
          ['A new change after an undo?', 'Nothing is left to redo.', k('4.5')],
          ['Undo of an overwrite of a key that had a deadline?',
            'The old value comes back with the deadline it had: the same tick, not'
              + ' a new count.', k('4.7')],
          ['Undo of a delete, when the deleted key\'s deadline has passed since?',
            `Undo returns ${k('true')}, and the key is still not there.`, k('4.8')],
          ['Is an expiry a step that undo can take back?',
            'No. Only calls are steps.', k('4.8')],
          ['Does redo give the key a new deadline?',
            'No. The one the change first had.', k('4.10')],
          ['After an undo, what does a read as of an earlier tick say?',
            'What was true then. An undo is a change made at the tick it is made;'
              + ' the past is not rewritten.', k('4.11')],
          ['How many steps back?', 'All of them.', k('4.9')],
        ]),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'close', kind: 'practice', covers: ['K04'],
      short: 'The spoken close',
      nofig: 'five minutes of talking with no code: there is no state to draw',
      question: 'The close, spoken: opens when part four has a verdict',
      parts: [
        gate('u18-g5', '\\s*VERDICT: (PASS|FAIL)\\s+part 4:.*',
          `Paste the last line the grader printed for part four, pass or fail. If the`
          + ` round ended before part four, skip this section.`),
        `<blockquote><p>"Five minutes left. Two threads call this store at once.`
          + ` Do not type. Tell me what you would change, and what you would not."`
          + `</p></blockquote>`,
        p(`Set ${g(5)} minutes on your phone and record yourself on it. Say it`
          + ` aloud, to the end. Then grade what you said against the list. The list`
          + ` is this preparation's practice; no source says an interviewer scores`
          + ` these points.`),
        rub('u18-rc', [
          'I said where the lock goes: one lock inside the store, taken by every'
            + ' public method, so no caller can reach the store without it.',
          'I said which READS need it, and why: all of them, because a map being'
            + ' written is not safe to read.',
          'I said whether a read in MY code changes anything, and what that means'
            + ' for a read-write lock.',
          'I named one operation that is two steps and must be one: the change and'
            + ' its entry in the undo pile.',
          'I said what undo means with two callers: one pile undoes the other'
            + ' caller\'s change. I asked whether each caller needs its own.',
          'I said the clock is the caller\'s code and is called while the lock is'
            + ' held, so it must be quick and must not call the store.',
          'I named one thing I would NOT do in five minutes, and why.',
          'I owned one weakness of my own code without being asked.',
        ]),
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'model', kind: 'result', covers: ['K21', 'K03', 'K15', 'K04'],
      short: 'After the round',
      question: 'After the round: the model answer, part by part',
      parts: [
        gate('u18-g6', '\\s*VERDICT: (PASS|FAIL)\\s+part [1-4]:.*',
          `Paste the last VERDICT line the grader printed for you, whichever part`
          + ` it was and whatever it said. Everything below is the answer; it stays`
          + ` shut until the round is over.`),
        p(`What follows is one way to take this round, built and run:`
          + ` ${k('prep/rounds/u18/model/part1')} to ${k('part4')}, each folder the`
          + ` whole answer as it stood when that part passed. First the number the`
          + ` format is really asking for, then the four parts in the order they`
          + ` were typed.`),
        part('cost', 'What each part cost the parts before it', [
          table(['part', 'lines added', 'lines of an earlier part rewritten',
            'lines removed', 'names, types or signatures changed'], [
            ['two: scan', N('17', 'cost.txt'), N('0', 'cost.txt'), N('0', 'cost.txt'),
              N('0', 'cost.txt')],
            ['three: time to live, as of', N('59', 'cost.txt'), N('3', 'cost.txt'),
              N('0', 'cost.txt'), N('0', 'cost.txt')],
            ['four: undo, redo', N('42', 'cost.txt'), N('3', 'cost.txt'),
              N('0', 'cost.txt'), N('0', 'cost.txt')],
          ]),
          RUN('cost.txt', 'lab/record.js'),
          p(`Three parts were added to part one, and ${N('6', 'cost.txt')} lines`
            + ` that already worked were touched. Each of the six is one call`
            + ` inside a method, replaced by another call; you will see all six`
            + ` marked below. Compare your own attempt: count the lines you had to`
            + ` rewrite at part three. That count is what a ladder grades, whether`
            + ` or not the interviewer says so.`),
          figLadder,
        ].join('\n')),

        part('m1', 'Part one: two decisions, said before typing', [
          dialogue([
            { who: 'you', text: `"Before I type: a missing key reads`
              + ` as null? Delete tells me whether it removed something? Null keys`
              + ` and values I will refuse. One thread for now?"` },
            { who: 'them', text: `"Yes to all four."` },
            { who: 'you', text: `"You said four parts and that the`
              + ` earlier tests keep running. So two small things now. The value`
              + ` goes in a small class, not a bare string, because later parts`
              + ` usually add something per key. And set and delete both go`
              + ` through one private method, because later parts usually add`
              + ` something that has to hear about every change. Both are a few`
              + ` lines. Get, set and delete are each one hash lookup."` },
          ]),
          p(`That is kit practice: it is how this preparation opens a ladder, not`
            + ` a finding about what interviewers want. The two decisions are the`
            + ` cache's own: everything per entry is a field on one object, and`
            + ` every change goes through one place. The files, in the order they`
            + ` are typed.`),
          FILE({ stage: M(1), file: 'Entry.java', notes: [
            { lines: '2-3', text: `One field today. It is a class so that part`
              + ` three can add a field here and no method anywhere changes its`
              + ` signature.` },
          ] }),
          flow(`The store holds one ${k('Entry')} per key. Now the store itself.`),
          FILE({ stage: M(1), file: 'KeyValueStore.java', notes: [
            { lines: '4-10', text: `The contract, typed first: one numbered line`
              + ` per requirement, and what is out of scope until asked. Every`
              + ` later part adds one numbered line here.` },
            { lines: '14-19', text: `Refuse before anything changes. A refused`
              + ` call leaves the store as it was.` },
            { lines: '26-30', text: `Decide first: a delete that finds nothing`
              + ` returns here, and never reaches ${k('write')}. Part four depends`
              + ` on that without knowing it yet.` },
            { lines: '32-39', text: `The one place a key's state changes. Today it`
              + ` is a put or a remove, and ${k('set')} and ${k('delete')} could`
              + ` have done that themselves. It is a method because of what the`
              + ` interviewer said about the format.` },
          ] }),
          flow(`The grader on it, part one alone.`),
          RUN('model-part1.txt', GRADE),
        ].join('\n')),

        part('m2', 'Part two: a second structure, kept true in one place', [
          p(`A scan that walks every key and sorts the matches is correct, and`
            + ` costs the whole store for every call. The interviewer said scans`
            + ` are frequent and keys are many. So keep the keys a second time, in`
            + ` order. In a sorted set the keys that share a prefix sit next to`
            + ` each other: find the first one that is not smaller than the`
            + ` prefix, and walk until a key no longer starts with it.`),
          p(`The other choice is to make the map itself a sorted map and keep one`
            + ` structure. It is less code. It also makes every ${k('get')} a walk`
            + ` down a tree instead of one hash lookup. The model keeps the hash`
            + ` map and adds the set; say which you chose and what it costs.`),
          FILE({ stage: M(2), file: 'KeyValueStore.java', notes: [
            { lines: '17', text: `Derived state: the same keys as the map, in`
              + ` order. It is only right if it changes whenever the map does.` },
            { lines: '37-45', text: `${k('tailSet(prefix)')} starts at the first`
              + ` key that is not smaller than the prefix. The matches are`
              + ` together, so the first key that does not start with the prefix`
              + ` ends the walk. Cost: finding the start, plus the matches. A new`
              + ` list every call, so the caller may do what it likes with it.` },
            { lines: '47-56', text: `The whole cost of part two to part one: the`
              + ` two marked lines. ${k('set')} and ${k('delete')} did not change,`
              + ` because neither of them touches the map.` },
          ] }),
          flow(`The grader ran part one again and then these; the recording is shown`
            + ` from where part two starts.`),
          RUN('model-part2.txt', GRADE, { from: 10 }),
        ].join('\n')),

        part('m3', 'Part three: a field with a default, and a third thing that hears'
          + ' every write', [
          dialogue([
            { who: 'you', text: `"Who tells me the time? I would`
              + ` rather be handed a clock than read the system's, so your tests`
              + ` can move it."` },
            { who: 'them', text: `"You are handed one. The old`
              + ` constructor stays."` },
            { who: 'you', text: `"Then the old constructor gets a`
              + ` clock that never moves. I store the deadline as an absolute`
              + ` tick, worked out once at the set. No deadline is the largest`
              + ` long, so one comparison covers both cases. For reads as of a`
              + ` tick I keep every write per key, sorted by tick, and look up`
              + ` the last one at or before the tick: a logarithm in the number`
              + ` of writes to that key. It grows without limit; you said that is`
              + ` fine today."` },
          ]),
          FILE({ stage: M(3), file: 'Entry.java', notes: [
            { lines: '4-9', text: `The new field has a default that changes`
              + ` nothing: an entry made the old way never expires. That is why`
              + ` parts one and two pass again without a line of theirs being`
              + ` looked at.` },
          ] }),
          flow(`The entry can now say when it stops being readable. The store has`
            + ` to ask it on every read, and remember every write.`),
          FILE({ stage: M(3), file: 'KeyValueStore.java', notes: [
            { lines: '23-25', text: `The clock is the caller's. The history is a`
              + ` sorted map by key, so that the scan as of a tick can walk a`
              + ` prefix the same way part two does.` },
            { lines: '27-33', text: `The old constructor is kept and given a`
              + ` clock that never moves. Every test of parts one and two builds`
              + ` its store through it.` },
            { lines: '42-48', text: `The deadline is one absolute tick, worked out`
              + ` here once. Nothing later needs to know what the time to live`
              + ` was.` },
            { lines: '50-53', text: `Rewritten line one of three: the lookup is`
              + ` now ${k('find')}, which knows about deadlines.` },
            { lines: '55-59', text: `Rewritten line two: the same lookup. An`
              + ` expired key is not there, so deleting it is not a change.` },
            { lines: '61-69', text: `Rewritten line three: a key in the sorted set`
              + ` may be past its deadline, so the scan asks ${k('find')} before`
              + ` it adds it.` },
            { lines: '71-79', text: `The last write at or before the tick. A`
              + ` delete was recorded as a write of nothing. The entry carries its`
              + ` own deadline, so a deadline that passed with no write is still`
              + ` seen.` },
            { lines: '91-95', text: `An expired entry counts as absent, and is`
              + ` left where it is: this method changes nothing. That is a`
              + ` choice. It keeps every read free of writes; it also means a`
              + ` dead entry stays in the map until its key is written again.` },
            { lines: '97-108', text: `The whole cost of the history to the write`
              + ` path: the two marked lines. Every way a key changes is recorded,`
              + ` because there is only one way.` },
          ] }),
          flow(`Parts one and two ran again first and passed; the recording is shown`
            + ` from where part three starts.`),
          RUN('model-part3.txt', GRADE, { from: 20 }),
          predict({
            id: 'u18-p3', keys: 'part 1|part one|earlier|every|all|get|plain|no ttl',
            q: `Here is another part three, below: part one was a map of strings,`
              + ` and the deadlines went into a second map beside it, where "no`
              + ` entry" means "no deadline". Read ${k('expired')} at the bottom`
              + ` of the file. It passes its author's first test, a key with a`
              + ` time to live. Which tests does it fail?`,
            a: `Nearly every test of parts one and two, run again. A key with no`
              + ` deadline reads its deadline as ${k('0')}, the clock of the old`
              + ` constructor says ${k('0')}, and a tick is not before itself: every plain key is`
              + ` "expired" the moment it is set. The default was not neutral.` }),
          FILE({ stage: ROUND, file: 'lab/wrong/part3/KeyValueStore.java', notes: [
            { lines: '13-15', text: `Three maps, each keyed by the same strings,`
              + ` each to be kept in step with the others by hand.` },
            { lines: '36-40', text: `The deadline lives beside the value, not`
              + ` with it. Every method that writes must remember both maps.` },
            { lines: '64-69', text: `The history holds values only, so a read as`
              + ` of a tick cannot know a deadline passed.` },
            { lines: '81-84', text: `The defect. "No deadline" is ${k('0')}, and the`
              + ` comparison treats it as a deadline. It should have been a value`
              + ` that no clock reaches.` },
          ] }),
          flow(`The grader on it, asked for part three. Read the first two blocks:`
            + ` they are the earlier parts.`),
          RUN('wrong-part3.txt', GRADE),
          p(`${N('21', 'wrong-part3.txt')} of ${N('28', 'wrong-part3.txt')} lines`
            + ` do not hold, and ${N('13', 'wrong-part3.txt')} of them are lines of`
            + ` parts one and two that had passed. Lines ${k('3.1')} and ${k('3.4')}, the two that`
            + ` only set keys with a time to live, pass. That is the ladder's`
            + ` trap: the new part's happy path is green, and the regression is in`
            + ` tests you stopped looking at.`),
        ].join('\n')),

        part('m4', 'Part four: a change remembers the whole entry it replaced', [
          dialogue([
            { who: 'you', text: `"A step is a set or a delete that`
              + ` changed something. For each one I keep the key, the entry that`
              + ` was there before and the entry that is there after. Undo writes`
              + ` the 'before' back through the same write method; redo writes`
              + ` the 'after'. Two piles; a new change empties the second. Each`
              + ` is constant time."` },
            { who: 'them', text: `"A key had a deadline, I overwrite`
              + ` it, I undo. What comes back?"` },
            { who: 'you', text: `"The old entry, whole: the value and`
              + ` the same absolute deadline. If that tick has passed, the undo`
              + ` still happens and the key still reads as gone. I do not need a`
              + ` special case, because the deadline is a tick and not a`
              + ` duration."` },
          ]),
          FILE({ stage: M(4), file: 'Change.java', notes: [
            { lines: '2-5', text: `Two whole entries, not two strings. The`
              + ` deadline travels with the value because it is a field of the`
              + ` same object.` },
          ] }),
          flow(`The store keeps two piles of these, and the three public methods`
            + ` that change it go through one more private method.`),
          FILE({ stage: M(4), file: 'KeyValueStore.java', notes: [
            { lines: '30-31', text: `Done, newest on top; and what has been`
              + ` undone and can be done again.` },
            { lines: '41-46', text: `Rewritten line one of three:`
              + ` ${k('write')} became ${k('change')}.` },
            { lines: '48-54', text: `Rewritten line two.` },
            { lines: '61-65', text: `Rewritten line three. The guard above it is`
              + ` from part one: a delete that finds nothing never becomes a`
              + ` step.` },
            { lines: '97-103', text: `Undo is a write of the old entry. It goes`
              + ` through ${k('write')}, so the sorted set and the history hear`
              + ` of it with no code here.` },
            { lines: '105-111', text: `Redo is the mirror: the same change,`
              + ` written forward again, deadline unchanged.` },
            { lines: '113-119', text: `A caller's change: look, write, remember,`
              + ` and empty what could be redone. Undo and redo call`
              + ` ${k('write')} directly, so they are never remembered as`
              + ` changes themselves.` },
            { lines: '127-138', text: `Not a line of ${k('write')} changed in`
              + ` part four. Two more callers arrived, and everything it keeps`
              + ` true stayed true for them.` },
          ] }),
          flow(`Parts one to three ran again first and passed; the recording is shown`
            + ` from just before part four starts.`),
          RUN('model-part4.txt', GRADE, { from: 32 }),
          p(`Step through it. Ten calls on the part-four answer; the boxes are`
            + ` read from the store's own map after each call.`),
          shown(stepper({
            id: 'st-ladder',
            caption: 'An overwrite undone, and a delete undone after its deadline.',
            tracks: [
              { label: 'the model answer, part 4', stage: ROUND, rec: R('trace.json'),
                by: 'lab/drivers/Trace.java' },
            ],
            predicts: {
              2: { about: 'tick 4: undo()', keys: '10|ten|old deadline|same',
                q: 'a was set with a deadline at tick 10, then overwritten with'
                  + ' no deadline. This undo takes the overwrite back. What does'
                  + ' a hold now, and until when?',
                a: 'The value 1, until tick 10. The whole old entry came back,'
                  + ' and its deadline is the tick it always was.' },
              6: { about: 'tick 12: undo()', keys: 'null|gone|absent|not there|dead|true',
                q: 'It is tick 12. This undo takes back the delete of b, whose'
                  + ' deadline was tick 9. What does undo return, and what does'
                  + ' get(b) say?',
                a: 'It returns true, and get(b) is null. The entry is back in the'
                  + ' map with its old deadline, which has passed, so every read'
                  + ' treats it as absent.' },
              8: { about: 'tick 12: delete(a)', keys: 'false|no|not|same|3|three',
                q: 'a is still in the map, past its deadline. What does'
                  + ' delete(a) return, and how many changes can be undone'
                  + ' afterwards?',
                a: 'It returns false, and the pile is as it was: three. An'
                  + ' expired key is not there, so there was nothing to change.' },
            },
          })),
          RUN('trace.txt', 'lab/drivers/Trace.java'),
          p(`The wrong version here is small and easy to write: a change that`
            + ` remembers the VALUE it replaced, as a string. Everything else is`
            + ` the model answer. Above is the wrong one, below is the model.`),
          shown(diffBench({
            broken: { stage: ROUND, file: 'lab/wrong/part4/KeyValueStore.java',
              from: 100, to: 123, label: 'remembers the value', word: 'wrong' },
            fixed: { stage: M(4), file: 'KeyValueStore.java', from: 97, to: 119,
              label: 'remembers the entry', word: 'model' },
          })),
          RUN('wrong-part4.txt', GRADE, { from: 33 }),
          p(`All of parts one to three pass again, and so do the plain undo`
            + ` lines. ${N('4', 'wrong-part4.txt')} of ${N('40', 'wrong-part4.txt')}`
            + ` do not: every one is undo meeting a deadline. A key that was about`
            + ` to expire comes back for ever. Nothing in part four's prompt`
            + ` mentions time; the interaction is yours to see.`),
          shown(pointedAt(ROUND, [
            { file: 'lab/wrong/part4/Change.java', why: `the same class with two`
              + ` strings where the model has two entries` },
            { file: 'lab/oracle/Part1.java to Part4.java', why: `the requirement`
              + ` lines; each seeded line compares the store with a model too`
              + ` simple to be wrong: a plain map, a sorted map, a log of every`
              + ` write, a pile of whole copies` },
          ])),
        ].join('\n')),

        part('m5', 'The close, as it could be said', [
          dialogue([
            { who: 'you', text: `"One lock, inside the store, taken by every`
              + ` public method. Inside, because then nobody can forget it, and`
              + ` because a change and its entry in the undo pile have to be one`
              + ` step: that is the private change method, and it would run`
              + ` under one hold of the lock."` },
            { who: 'you', text: `"Reads need it too. A hash map or a tree that is`
              + ` being written is not safe to read. But in my code a read`
              + ` changes nothing: an expired entry is skipped, not removed. So a`
              + ` read-write lock is a fair choice here, with scans running side`
              + ` by side. In the cache I would not use one, because there a read`
              + ` moves the entry in the eviction order, so every read is a`
              + ` write."` },
            { who: 'you', text: `"The clock is your code and I call it under the`
              + ` lock, so it has to be quick and must not call the store. What I`
              + ` would ask you: undo is one pile for everyone. With two callers,`
              + ` my undo takes back your change. If that is wrong, each caller`
              + ` gets its own pile, and an undo has to check that nobody else`
              + ` has written the key since."` },
            { who: 'you', text: `"What I would not do in five minutes is split`
              + ` the lock per key: the sorted set and the piles are shared by`
              + ` every key. And two things I own: the history never shrinks, and`
              + ` a key that expired stays in the map until it is written again.`
              + ` A sweep on write, a few at a time, fixes the second."` },
          ]),
          p(`The comparison with the cache is the point of the close. The same`
            + ` question, "which lock", has a different answer on a different`
            + ` structure, and the reason is one sentence about what a read does.`
            + ` That reasoning was built in <a href="u04.html#reads">the unit on`
            + ` threads</a>; a pile per caller is`
            + ` <a href="u22.html#history">the history of unit 22</a>.`),
        ].join('\n')),

        part('say', 'The lines to keep', [
          SAY(`"I added three parts to the first one and rewrote six lines that`
            + ` already worked, each of them one call. No name, type or signature`
            + ` of an earlier part changed."`, 'cost.txt'),
          SAY(`"Undo puts back the whole entry, so the deadline comes back with`
            + ` the value. A version that remembers only the value fails four of`
            + ` forty lines, every one of them undo meeting a deadline."`,
          'wrong-part4.txt'),
          shown(say(`"When a part adds something per key, it is a field with a`
            + ` default that changes nothing. When it adds something over all`
            + ` keys, it is kept true in the one method every change goes`
            + ` through. Then I run every earlier part again before I say I am`
            + ` done."`, { from: 'kit practice' })),
          p(`What the runs do not prove. The seeded lines compare the store with`
            + ` a simple model on one fixed seed each; they are not a proof. No`
            + ` run here uses two threads: the close is spoken, and nothing in`
            + ` this unit shows the store safe or unsafe under them. And the six`
            + ` rewritten lines are the model's count on this ladder, not a law;`
            + ` a different part three could have cost more.`),
        ].join('\n')),

        part('rubric', 'Grade the whole round', [
          p(`The grader scored the code. Score the rest yourself. This list is`
            + ` this preparation's practice.`),
          rub('u18-rr', [
            'At every part I wrote questions before I typed, and at least half of'
              + ' the hidden ones were mine.',
            'I said the cost of each new method before writing it.',
            'I ran the earlier parts again myself before the grader did.',
            'At part three I rewrote fewer than ten lines of parts one and two.',
            'At part four I rewrote fewer than ten lines of parts one to three.',
            'No earlier test failed at any later part.',
            'I saw that undo meets the deadline before the grader told me.',
            `I finished part three inside its ${g(25)} minutes.`,
            'When I was stuck I said so aloud, and said what I would try next.',
          ]),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'names', kind: 'result', covers: ['K21', 'K15'],
      short: 'Patterns and principles here',
      nofig: 'two tables of names against code already shown in the section above',
      question: 'Which patterns and principles did the model answer use?',
      parts: [
        gate('u18-g7', '\\s*VERDICT: (PASS|FAIL)\\s+part [1-4]:.*',
          `Paste your last VERDICT line here too. The names below name the answer.`),
        p(`Each name is given after the code that earned it, in the section above.`
          + ` The last column is where you built the same idea on the cache.`),
        table(['name', 'where in the model answer', 'the line to say',
          'where it would be wrong', 'the same idea on the cache'], [
          ['Encapsulation of a change (one write path)',
            `${k('write')}; ${k('set')}, ${k('delete')}, ${k('undo')} and`
              + ` ${k('redo')} all end in it`,
            '"There is one way a key changes, so anything that must hear of every'
              + ' change has one place to listen."',
            'A store with one writer and nothing derived: then it is three lines'
              + ' of ceremony.',
            `<a href="u05.html">the one way out, unit 5</a>`],
          ['Neutral default (null object)',
            `${k('Entry.expiresAt')} is the largest long; the old constructor's`
              + ` clock never moves`,
            '"No deadline is a deadline no clock reaches, so there is one'
              + ' comparison and the old tests never see the new field."',
            `A default that means something, like ${k('0')}: the wrong part three above.`,
            `<a href="u03.html#deadline">the deadline, unit 3</a>`],
          ['Dependency inversion',
            `${k('LongSupplier clock')} handed to the constructor`,
            '"The store asks for the time; it does not know where time comes'
              + ' from. That is why the tests are exact and instant."',
            'An interface with one implementation and no test that needs a'
              + ' second.',
            `<a href="u03.html#deadline">the injected clock, unit 3</a>`],
          ['Command, with a memento',
            `${k('Change')} (key, before, after); ${k('done')} and`
              + ` ${k('undone')}`,
            '"A change is an object that holds what it replaced. Undo writes that'
              + ' back; redo writes the other half. Two piles."',
            'When "before" is large: then store what to do, not what was there.',
            `<a href="u22.html#pile">undo and redo, unit 22</a>`],
          ['Open / closed, as a count',
            `the table of costs: ${N('0', 'cost.txt')} declarations changed`,
            '"Three parts on, and nothing the first part declared has a new name,'
              + ' type or signature."',
            'Said without the count. Six lines were rewritten; say six.',
            `<a href="u13.html">the cost of change, unit 13</a>`],
          ['Fail fast',
            `the first lines of ${k('set')}, ${k('scan')}, ${k('scanAsOf')}`,
            '"A bad argument is refused where it enters, before anything'
              + ' changes."',
            'Refusing what the caller could reasonably mean, such as an empty'
              + ' prefix.',
            `<a href="u06.html">decide, then change, unit 6</a>`],
          ['Derived state at the point of change',
            `${k('sorted')} and ${k('history')}, both written only in`
              + ` ${k('write')}`,
            '"The index and the history are copies of what the map knows, so they'
              + ' are updated in the same method, never beside it."',
            'When the copy is cheap to rebuild on demand and rarely read.',
            `<a href="u15.html#scan">the prefix scan</a> and`
              + ` <a href="u15.html#asof">the as-of read</a>, unit 15`],
        ]),
        p(`Where the model answer is NOT the cache, and should not be defended as`
          + ` if it were.`),
        table(['here', 'on the cache', 'why they differ'], [
          ['a read removes nothing; a dead entry waits in the map',
            'a read that finds an expired entry takes it out, and a write clears'
              + ' a few more',
            'The cache has a capacity, so a dead entry costs a live one its'
              + ' place. Here nothing is ever full.'],
          ['undo remembers one entry per change',
            'undo is the write-set that applying a change returned',
            'There are no transactions in this round, so a change is always one'
              + ' key.'],
          ['one pile of changes for every caller', 'a history per session',
            'The prompt has one caller. Say so, and ask.'],
          ['an undo is refused never', 'an undo is refused if another session'
            + ' wrote the key since',
            'The same reason: one caller.'],
        ]),
        check({
          q: `The model keeps the current entries in a map AND every write in the`
            + ` history. Could the map be deleted, and ${k('get')} answered from`
            + ` the history alone? What would it cost?`,
          a: `Yes: the current value of a key is its value as of now, the last`
            + ` write in its history. ${k('get')} would become a lookup in a`
            + ` sorted map of that key's writes instead of one hash lookup, and`
            + ` ${k('scan')} would walk every key ever written, not only the ones`
            + ` there now. The map is derived state kept for speed. Saying that`
            + ` you know it is derived is worth more than deleting it.` }),
      ],
    },
  ],

  card: {
    one: 'In a ladder, every earlier test keeps running. So at each part there are'
      + ' two questions: does the new part pass, and what did I touch that already'
      + ' worked.',
    say: '"Before I type this part: what does it add per key, and what does it add'
      + ' over all keys? I will say where each one goes, and then run every earlier'
      + ' part again."',
    carries: 'The tower rule of this whole preparation: the next part is the whole'
      + ' of the last one plus one thing, and nothing that was on is switched off.',
    reverses: 'On the cache the code already existed and the clock was generous.'
      + ' Here the file is blank and a part has ten minutes, so you choose which'
      + ' habits are worth their lines before you know what the next part is.',
  },

  sources: `What is asked: research/DELTA.md (the four-part round and the staged`
    + ` assessment). The answers behind each prompt are this preparation's own; the`
    + ` round is graded by prep/rounds/u18/grade.sh, and every recording is made by`
    + ` prep/rounds/u18/lab/run-all.sh.`,
};
