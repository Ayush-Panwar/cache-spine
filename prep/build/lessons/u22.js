'use strict';
// Unit 22: undo and redo, in seven steps, on the store of unit twenty-one. Nothing is
// shown finished first: the kept write-set, the pile, the number on a put-back, the
// pair that swaps, the second pile, History and Command, the refusal inside a
// transaction and the two command words each arrive at the step whose run needed
// them. The stage's files come last, as the result.

const fs = require('fs');
const path = require('path');
const {
  c3, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');
const src = require('../src');

const S = 'stage-15-undo';
const R = name => 'lab/u22/runs/' + name;
const STEP = (no, file) => `lab/u22/steps/s${no}/${file}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });
const X = name => run({ stage: S, file: R(`x-${name}.txt`),
  by: 'lab/u22/drivers/Interactions.java' });

// Line numbers are looked up in the file, never typed: a note or a diff that names
// a line finds it by the text that is on it.
const linesOf = file => fs.readFileSync(path.resolve(__dirname, '..', '..', 'code',
  'stages', S, file), 'utf8').replace(/\r/g, '').split('\n');
const at = (file, needle, from) => {
  const ls = linesOf(file);
  for (let i = (from || 1) - 1; i < ls.length; i++) {
    if (ls[i].includes(needle)) return i + 1;
  }
  throw new Error(`u22: "${needle}" is not in ${file}`);
};
/** From the line holding `needle` to the end of the method or class it opens. */
const endOf = (file, needle, close) => {
  const a = at(file, needle);
  const ls = linesOf(file);
  for (let i = a; i < ls.length; i++) if (ls[i] === (close || '    }')) return i + 1;
  throw new Error(`u22: no end after "${needle}" in ${file}`);
};
const span = (file, needle, close) => `${at(file, needle)}-${endOf(file, needle, close)}`;
const between = (file, a, b) => `${at(file, a)}-${at(file, b, at(file, a))}`;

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

const figReturn = figure({
  svg: `<svg viewBox="0 0 720 190" role="img" aria-label="Three boxes in a row. On the
 left the write-set handed in: x is 3. In the middle the cache's applyAll, one hold of
 the lock. On the right the write-set it hands back: x is 2, and it expects x to be at
 write 3 when it is applied. Applying the set handed back makes x 2 again. Unit
 twenty-one's session calls applyAll and throws that returned set away.">${ARROW('ra')}${SVG_G}
 ${box(30, 30, 180, 70)}<text x="44" y="54">the set handed in</text>
 <text x="44" y="82" ${MONO}>{x=3}</text>
 ${line(210, 65, 266, 65, 'ra')}
 ${box(270, 30, 180, 70)}<text x="284" y="54" font-weight="600">Cache.applyAll</text>
 <text x="284" y="82" font-size="11">one hold of the lock</text>
 ${line(450, 65, 506, 65, 'ra')}
 ${box(510, 30, 180, 70, 'stroke-dasharray="5 4"')}<text x="524" y="54">the set handed back</text>
 <text x="524" y="76" ${MONO}>{x=2}</text>
 <text x="524" y="92" font-size="11">expects x at write 3</text>
 <text x="30" y="138">What it overwrote, in the same shape as what it was given.</text>
 <text x="30" y="160">Apply the set handed back and x is 2 again. Unit twenty-one's
 session drops it.</text>
 </g></svg>`,
  caption: `The way back was already being computed. Nobody kept it.`,
});

const figNumber = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Two rows of four boxes. Top
 row, step 3: SET x 1 leaves x at write 1. SET x 2 leaves x at write 2. The first undo
 puts 1 back as a new write, write 3. The second undo expects x at write 1, finds write
 3, and is refused. Bottom row, step 4: the same two SETs. The first undo puts 1 back
 and gives it its old number, write 1. The second undo expects write 1, finds write 1,
 and removes x.">${ARROW('nu')}${SVG_G}
 <text x="30" y="22" font-weight="600">step 3: a put-back is numbered like any new write</text>
 ${box(30, 34, 140, 50)}<text x="42" y="56" ${MONO}>SET x 1</text>
 <text x="42" y="74" font-size="11">x=1, write 1</text>
 ${box(195, 34, 140, 50)}<text x="207" y="56" ${MONO}>SET x 2</text>
 <text x="207" y="74" font-size="11">x=2, write 2</text>
 ${box(360, 34, 140, 50)}<text x="372" y="56" ${MONO}>undo</text>
 <text x="372" y="74" font-size="11">x=1, write 3</text>
 ${box(525, 34, 165, 50, 'stroke-dasharray="5 4"')}<text x="537" y="56" ${MONO}>undo</text>
 <text x="537" y="74" font-size="11">expects 1, finds 3: refused</text>
 ${line(170, 59, 191, 59, 'nu')}${line(335, 59, 356, 59, 'nu')}${line(500, 59, 521, 59, 'nu')}
 <text x="30" y="142" font-weight="600">step 4: a put-back carries the number it had</text>
 ${box(30, 154, 140, 50)}<text x="42" y="176" ${MONO}>SET x 1</text>
 <text x="42" y="194" font-size="11">x=1, write 1</text>
 ${box(195, 154, 140, 50)}<text x="207" y="176" ${MONO}>SET x 2</text>
 <text x="207" y="194" font-size="11">x=2, write 2</text>
 ${box(360, 154, 140, 50)}<text x="372" y="176" ${MONO}>undo</text>
 <text x="372" y="194" font-size="11">x=1, write 1 again</text>
 ${box(525, 154, 165, 50)}<text x="537" y="176" ${MONO}>undo</text>
 <text x="537" y="194" font-size="11">expects 1, finds 1: x gone</text>
 ${line(170, 179, 191, 179, 'nu')}${line(335, 179, 356, 179, 'nu')}${line(500, 179, 521, 179, 'nu')}
 <text x="30" y="236" font-size="11">The session's own first undo looked, to the cache,
 like somebody else's write.</text>
 </g></svg>`,
  caption: `The conflict check of unit twenty-one cannot tell who wrote. It can be
told that nothing new was written.`,
});

const figSwap = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="One command drawn three
 times. When made it holds forward, the set x is 2, and backward is empty. After
 execute, backward holds what applying forward overwrote: x is 1; the store has x 2.
 After undo, forward holds what applying backward overwrote: x is 2 again; the store
 has x 1. The two slots feed each other, so the command can go back and forward any
 number of times.">${ARROW('sw')}${SVG_G}
 ${box(20, 30, 210, 120)}<text x="34" y="52" font-weight="600">made</text>
 <text x="34" y="96" ${MONO}>forward  {x=2}</text>
 <text x="34" y="120" ${MONO}>backward -</text>
 ${box(255, 30, 210, 120)}<text x="269" y="52" font-weight="600">execute()</text>
 <text x="269" y="70" font-size="11" ${MONO}>backward = applyAll(forward)</text>
 <text x="269" y="96" ${MONO}>forward  {x=2}</text>
 <text x="269" y="120" ${MONO}>backward {x=1}</text>
 ${box(490, 30, 210, 120)}<text x="504" y="52" font-weight="600">undo()</text>
 <text x="504" y="70" font-size="11" ${MONO}>forward = applyAll(backward)</text>
 <text x="504" y="96" ${MONO}>forward  {x=2}</text>
 <text x="504" y="120" ${MONO}>backward {x=1}</text>
 ${line(230, 90, 251, 90, 'sw')}${line(465, 90, 486, 90, 'sw')}
 <text x="34" y="176">the store: x=1</text>
 <text x="269" y="176">the store: x=2</text>
 <text x="504" y="176">the store: x=1</text>
 <text x="20" y="212" font-size="11">Each call fills the other slot with what it
 overwrote. execute() again is the redo.</text>
 </g></svg>`,
  caption: `A change is two write-sets, and each one's application produces the
other.`,
});

const figPiles = figure({
  svg: `<svg viewBox="0 0 720 240" role="img" aria-label="Three panels, each with two
 piles, done and undone. First, after SET x 1 and SET x 2: done holds command 2 on top
 of command 1, undone is empty. Second, after one undo: done holds command 1, undone
 holds command 2. Third, after a new change SET y 9: done holds command 3 on top of
 command 1, and undone has been emptied: command 2 is gone for good.">${SVG_G}
 <text x="20" y="22" font-weight="600">SET x 1, SET x 2</text>
 <text x="20" y="46" font-size="11">done</text><text x="125" y="46" font-size="11">undone</text>
 ${box(20, 56, 95, 34)}<text x="30" y="78" ${MONO}>#2 x=2</text>
 ${box(20, 96, 95, 34)}<text x="30" y="118" ${MONO}>#1 x=1</text>
 ${box(125, 96, 95, 34, 'stroke-dasharray="3 5"')}
 <text x="260" y="22" font-weight="600">undo</text>
 <text x="260" y="46" font-size="11">done</text><text x="365" y="46" font-size="11">undone</text>
 ${box(260, 96, 95, 34)}<text x="270" y="118" ${MONO}>#1 x=1</text>
 ${box(365, 96, 95, 34)}<text x="375" y="118" ${MONO}>#2 x=2</text>
 <text x="500" y="22" font-weight="600">a new change: SET y 9</text>
 <text x="500" y="46" font-size="11">done</text><text x="605" y="46" font-size="11">undone</text>
 ${box(500, 56, 95, 34)}<text x="510" y="78" ${MONO}>#3 y=9</text>
 ${box(500, 96, 95, 34)}<text x="510" y="118" ${MONO}>#1 x=1</text>
 ${box(605, 96, 95, 34, 'stroke-dasharray="3 5"')}
 <text x="20" y="166">undo: the top of done is taken back and moves to undone.</text>
 <text x="20" y="188">redo: the top of undone is applied again and moves to done.</text>
 <text x="20" y="210">a new change: it goes on done, and undone is emptied. #2 cannot
 come back.</text>
 </g></svg>`,
  caption: `Two piles and three moves. The third move is the one people forget.`,
});

const SES = 'services/Session.java';
const CACHE = 'services/Cache.java';
const WC = 'services/WriteCommand.java';
const HIS = 'services/History.java';
const LOOP = 'services/CommandLoop.java';

module.exports = {
  repMinutes: 35,
  lede: `You hold the store of unit twenty-one: one cache with no capacity, sessions,
transactions. A client now changes its mind after a change is already in the store,
and wants it taken back; then wants it again. Seven small steps get there. The cache
already hands back what every write-set overwrote, so the first step is only to keep
it. Each later step is a run that shows what the step before cannot do, and the one
piece that serves it. Every name arrives at the step that needed it, and the stage's
files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'back', kind: 'mechanism', covers: ['V13.01', 'K15'],
      short: 'A change the client wants back',
      question: 'What can unit twenty-one\'s store not do for a change that is already committed?',
      parts: [
        p(`ROLLBACK takes back writes that never reached the store. This unit is about`
          + ` the other case: the write is in the store, others may have read it, the`
          + ` listener was told, and the client says "take that back". Taking back a`
          + ` committed change is an ${t('undo of a committed change', 'undo')}. Applying it again afterwards is a`
          + ` ${t('redo of an undone change', 'redo')}.`),
        { part: 'step1', title: 'Step 1: the store as it stands',
          html:
          p(`Change nothing. The program below is unit twenty-one's session and`
            + ` command line, copied with only the package line changed. A client`
            + ` sets ${k('x')} to ${g(1)}, then to ${g(2)}, and wants the ${g(1)}`
            + ` back.`)
          + predict({ id: 'p-s1a',
            q: `Which method of unit twenty-one's ${k('Session')} takes back a`
              + ` ${k('SET')} that was made outside a transaction?`,
            keys: 'none|no|nothing|rollback',
            a: `None. ${k('rollback')} only drops an open layer, and this write`
              + ` never waited in one: outside a transaction a write is a set of`
              + ` one, applied at once.` })
          + predict({ id: 'p-s1b',
            q: `${k('Cache.applyAll')} has a return type that nothing in unit`
              + ` twenty-one reads. With ${k('x')} at ${g(2)}, the run applies the`
              + ` set ${k('{x=3}')}. What comes back?`,
            keys: '2|x=2|old|overwr',
            a: `A write-set holding ${k('x=2')}: what the call overwrote, in the`
              + ` same shape as what it was handed. It also says what it expects`
              + ` to find when it is applied: ${k('x')} as this call left it.` })
          + predict({ id: 'p-s1c',
            q: `Unit thirteen's command line gets the line ${k('UNDO')}. What does`
              + ` it answer, and does the loop stop?`,
            keys: 'ERR|unknown|error',
            a: `${k('ERR unknown command UNDO')}, and the loop goes on. A word`
              + ` that is not in the table of handlers gets an error line back.` })
          + stepRun(1)
          + figReturn
          + p(`The run counted the methods of the session with undo or redo in the`
            + ` name: ${n('0', S, R('s1.txt'))}. The command line answered`
            + ` ${k('ERR unknown command UNDO')}. And the last three lines did an`
            + ` undo by hand: apply a set, keep what comes back, apply that. The`
            + ` cache has had the way back since unit twenty-one, where the page`
            + ` said that nothing read it yet. What is missing is somebody who`
            + ` keeps it.`)
          + check({
            q: `Why does ${k('applyAll')} build what it overwrote inside the lock,`
              + ` instead of the session asking ${k('get')} first and remembering`
              + ` the answer?`,
            a: `Ask-then-write is two holds of the lock, and another session's`
              + ` write can land between them. The remembered value is then not`
              + ` the value the write replaced, and an undo would put back`
              + ` something that was never under it. Only the code that does the`
              + ` overwrite knows, at that moment, what it overwrote.` })
          + say(`The store can already say what a change overwrote: applying a`
            + ` write-set returns the old values as a write-set. Unit twenty-one's`
            + ` session has ${n('0', S, R('s1.txt'))} methods that use it.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'last', kind: 'mechanism', covers: ['V13.01', 'K15'],
      short: 'Keep what the last change overwrote',
      nofig: 'the set that comes back is drawn one section up; this section is the'
        + ' one field that keeps it',
      question: 'What is the smallest change that gives one undo?',
      parts: [
        { part: 'step2', title: 'Step 2: one field in the session',
          html:
          p(`Every change of a session already goes through one private method,`
            + ` ${k('apply')}: a single ${k('SET')}, a single ${k('DEL')} and the`
            + ` COMMIT of a transaction all end there. Unit twenty-one left it as a`
            + ` one-line method for exactly this. So the smallest undo is one`
            + ` field:`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'Session.java'),
              from: at(STEP(1, 'Session.java'), '// innermost on top'),
              to: at(STEP(1, 'Session.java'), 'private final Deque<WriteLayer<K, V>> layers'),
              word: 'step 1', label: 'unit twenty-one: the fields' },
            fixed: { stage: S, file: STEP(2, 'Session.java'),
              from: at(STEP(2, 'Session.java'), '// innermost on top'),
              to: at(STEP(2, 'Session.java'), 'private WriteLayer<K, V> last;'),
              word: 'step 2', label: 'step 2: what the last change overwrote' } })
          + flow(`${k('apply')} keeps what comes back, and ${k('undo')} applies it.`
            + ` Said before the code: ${k('undo')} costs one cache write per write`
            + ` in the kept set, under one hold of the lock, because it is`
            + ` ${k('applyAll')}.`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'Session.java'),
              from: at(STEP(1, 'Session.java'), 'private void apply('),
              to: endOf(STEP(1, 'Session.java'), 'private void apply('),
              word: 'step 1', label: 'unit twenty-one: apply' },
            fixed: { stage: S, file: STEP(2, 'Session.java'),
              from: at(STEP(2, 'Session.java'), 'private void apply('),
              to: endOf(STEP(2, 'Session.java'), 'public boolean undo()'),
              word: 'step 2', label: 'step 2: keep it, and apply it' } })
          + predict({ id: 'p-s2a',
            q: `There is no code here for "the inverse of a delete". ${k('DEL x')},`
              + ` then ${k('undo')}. What does ${k('applyAll')} return for a set`
              + ` that deletes ${k('x')}, and what does applying that do?`,
            keys: 'value|old|put|back|x=',
            a: `It returns a set holding the value ${k('x')} had. Applying it`
              + ` writes that value. A delete's undo is a write and a write's undo`
              + ` is a delete or a write, and the session never has to know which:`
              + ` it applies whatever came back.` })
          + predict({ id: 'p-s2b',
            q: `${k('SET t v')} to live ${g(10)} ticks at tick ${g(0)}.`
              + ` ${k('DEL t')} at tick ${g(4)}, then ${k('undo')}. Is ${k('t')}`
              + ` there at tick ${g(9)}? At tick ${g(10)}?`,
            keys: 'yes|no|9|10|gone',
            a: `There at ${g(9)}, gone at ${g(10)}. Unit twenty-one made a waiting`
              + ` write carry a deadline, an absolute tick, not a length. The set`
              + ` that comes back holds the old deadline, so the entry returns`
              + ` with the life it had left, not with ten fresh ticks.` })
          + stepRun(2, { to: 8 })
          + p(`A ${k('SET')}, a ${k('DEL')} and a deadline, with no code for any of`
            + ` the three. The set that ${k('applyAll')} returns is a small`
            + ` copy of exactly the keys the change touched, taken by the`
            + ` cache, handed to the session to keep, and handed back unopened.`
            + ` That shape has a name, ${t('memento')}: the owner of some state`
            + ` hands out a record of it that only the owner can read and restore.`)
          + predict({ id: 'p-s2c',
            q: `${k('SET x 2')}, ${k('SET x 3')}, ${k('undo')}, ${k('undo')}. One`
              + ` field. What does the second ${k('undo')} return, and what is`
              + ` ${k('x')}?`,
            keys: 'false|2|nothing',
            a: `${k('false')}, and ${k('x')} stays ${g(2)}. One field remembers`
              + ` one change. The first undo used it up.` })
          + stepRun(2, { from: 9 })
          + check({
            q: `Could ${k('last')} simply be left in place after an undo, so that`
              + ` a second undo applies it again?`,
            a: `It would be refused. The kept set expects each key as the change`
              + ` left it, and the undo has changed that. And if it were not`
              + ` refused it would write the same old value again, which is not`
              + ` "one step further back". Going further back needs the set that`
              + ` the change before returned, and that one was overwritten in the`
              + ` field.` })
          + say(`Undo is "apply what the change overwrote". The session keeps the`
            + ` write-set that ${k('applyAll')} returns; one field gives one undo,`
            + ` for a set, a delete and a deadline alike. A second undo in a row`
            + ` returned ${n('false', S, R('s2.txt'))}.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'pile', kind: 'mechanism', covers: ['V13.01', 'K15'],
      short: 'A pile, and the number on a put-back',
      question: 'Why is the session\'s second undo refused by its own first undo?',
      parts: [
        { part: 'step3', title: 'Step 3: the field becomes a pile',
          html:
          p(`The last change made is the first to be taken back, so the kept sets`
            + ` are a stack. ${k('ArrayDeque')} again, as for the layers:`)
          + diffBench({
            broken: { stage: S, file: STEP(2, 'Session.java'),
              from: at(STEP(2, 'Session.java'), '// what this session\'s last change'),
              to: at(STEP(2, 'Session.java'), 'private WriteLayer<K, V> last;'),
              word: 'step 2', label: 'step 2: one' },
            fixed: { stage: S, file: STEP(3, 'Session.java'),
              from: at(STEP(3, 'Session.java'), '// what each of this session\'s'),
              to: at(STEP(3, 'Session.java'), 'private final Deque<WriteLayer<K, V>> done'),
              word: 'step 3', label: 'step 3: a pile' } })
          + diffBench({
            broken: { stage: S, file: STEP(2, 'Session.java'),
              from: at(STEP(2, 'Session.java'), 'private void apply('),
              to: endOf(STEP(2, 'Session.java'), 'public boolean undo()'),
              word: 'step 2', label: 'step 2' },
            fixed: { stage: S, file: STEP(3, 'Session.java'),
              from: at(STEP(3, 'Session.java'), 'private void apply('),
              to: endOf(STEP(3, 'Session.java'), 'public boolean undo()'),
              word: 'step 3', label: 'step 3: push, and peek before pop' } })
          + predict({ id: 'p-s3a',
            q: `${k('undo')} looks at the top with ${k('peek')}, applies it, and`
              + ` only then removes it with ${k('pop')}. Why not ${k('pop')}`
              + ` first?`,
            keys: 'throw|refus|conflict|lost|stay',
            a: `${k('applyAll')} can refuse the set. If the set had already been`
              + ` popped, a refused undo would be lost for good. With ${k('peek')}`
              + ` first, a refused undo is still on the pile.` })
          + predict({ id: 'p-s3b',
            q: `${k('SET x 1')}, ${k('SET x 2')}, ${k('undo')}, ${k('undo')}, on`
              + ` unit twenty-one's cache. The first undo gives ${k('x = 1')}. The`
              + ` second should remove ${k('x')}. Does it?`,
            keys: 'no|refus|conflict',
            a: `No. It is refused with a conflict on ${k('x')}, and no other`
              + ` session exists in the run.` })
          + stepRun(3)
          + figNumber
          + p(`Read the three numbers. ${k('SET x 1')} left ${k('x')} at write`
            + ` ${g(1)}, and the set kept for it says "remove ${k('x')}, and expect`
            + ` it at write ${g(1)}". ${k('SET x 2')} moved ${k('x')} to write`
            + ` ${g(2)}. The first undo put the ${g(1)} back, and it went down the`
            + ` one write path, which numbers every write: write`
            + ` ${n('3', S, R('s3.txt'))}. The set below it on the pile still`
            + ` expects write ${g(1)}. Unit twenty-one's rule is that a set is`
            + ` refused when a key it saw has changed, and by its number the key`
            + ` has changed. The check cannot know that the "change" was this`
            + ` session restoring the very value the set was waiting for.`)
          + check({
            q: `Two cheaper fixes come to mind. One: an undo set carries no`
              + ` expectation at all. Two: after each undo, walk the pile and`
              + ` rewrite the numbers the lower sets expect. What is wrong with`
              + ` each?`,
            a: `One: with no expectation, an undo writes over whatever is there,`
              + ` including another client's later write. A section further down`
              + ` runs exactly that design. Two: the session would be editing`
              + ` numbers it was only meant to carry, for every key of every set`
              + ` below, and another session that read ${k('x')} when it was`
              + ` ${g(1)} would still be told it had changed, though it holds the`
              + ` same value with the same deadline again.` }) },
        { part: 'step4', title: 'Step 4: a write that puts a value back carries its number',
          html:
          p(`The honest statement of what an undo does is not "write ${g(1)}". It`
            + ` is "make ${k('x')} what it was". What it was includes the number of`
            + ` the write that made it. So the set that ${k('applyAll')} returns`
            + ` should carry that number, and applying it should restore it. The`
            + ` write gains a third field:`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'Write.java'), word: 'unit twenty-one',
              label: 'unit twenty-one: a value and a deadline' },
            fixed: { stage: S, file: 'models/Write.java', word: 'step 4',
              label: 'step 4: and, for a put-back, a version' } })
          + p(`The two-argument constructor stays, so every caller unit twenty-one`
            + ` wrote still compiles and still makes a new write: version zero`
            + ` means "number me". In the cache it is two places inside`
            + ` ${k('applyAll')}. Its cost does not change: one cache write per`
            + ` write of the set.`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'Cache.java'),
              from: at(STEP(1, 'Cache.java'), 'long now = clock.now();',
                at(STEP(1, 'Cache.java'), 'public WriteLayer<K, V> applyAll')),
              to: endOf(STEP(1, 'Cache.java'), 'public WriteLayer<K, V> applyAll'),
              word: 'unit twenty-one', label: 'unit twenty-one: the second half of applyAll' },
            fixed: { stage: S, file: CACHE,
              from: at(CACHE, 'long now = clock.now();',
                at(CACHE, 'public WriteLayer<K, V> applyAll')),
              to: endOf(CACHE, 'public WriteLayer<K, V> applyAll'),
              word: 'step 4', label: 'step 4: the number goes out, and comes back' } })
          + p(`Going out: the old value is recorded with ${k('old.version')}.`
            + ` Coming back: the write path numbers the entry as always, and then,`
            + ` if the write carries a number, that number replaces the fresh one.`
            + ` The session does not change at all. Step 3's file runs again, with`
            + ` one import pointing at this stage's cache:`)
          + predict({ id: 'p-s4a',
            q: `${k('SET x 1')}, ${k('SET x 2')}, ${k('DEL x')}, then three undos.`
              + ` After the first undo, at which write is ${k('x')}?`,
            keys: '2|two',
            a: `Write ${g(2)}: the number ${k('SET x 2')} gave it. And after the`
              + ` second undo, write ${g(1)}. Each set on the pile finds the key`
              + ` exactly as it expects it.` })
          + stepRun(4, { to: 8 })
          + check({
            q: `Another session read ${k('x')} when it was ${g(1)} at write ${g(1)},`
              + ` inside a transaction that is still open. Meanwhile this session`
              + ` set ${k('x')} to ${g(2)} and undid it. The other transaction`
              + ` commits and passes the check. Is that a hole?`,
            a: `No. It read value ${g(1)} with a certain deadline, and that is`
              + ` what the key holds again: same value, same deadline, same`
              + ` number. Everything it decided still rests on true facts. What it`
              + ` cannot see is that the key was something else for a while. If a`
              + ` caller needs "nobody touched this in between", a number per`
              + ` value is not enough and the store would have to count changes`
              + ` per key. Say so if asked.` })
          + say(`A write that puts an old value back carries that value's version,`
            + ` and the cache restores it. So the key is again exactly what every`
            + ` earlier observer saw, and the next undo on the pile applies.`
            + ` ${n('3', S, R('s4.txt'))} undos in a row went back to write`
            + ` ${g(2)}, write ${g(1)}, then absent.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'swap', kind: 'mechanism', covers: ['V13.01', 'F26', 'K15'],
      short: 'Redo: a change is a pair that swaps',
      question: 'Where does the set for a redo come from?',
      parts: [
        { part: 'step5', title: 'Step 5: two write-sets in one object, and a second pile',
          html:
          stepRun(4, { from: 9 })
          + p(`Step 1 again, one level up. Each undo calls ${k('applyAll')}, which`
            + ` returns what the undo overwrote, and the session drops it. That`
            + ` returned set is the way forward again. So a change is not one set.`
            + ` It is two: the one that does it and the one that takes it back,`
            + ` and applying either one produces the other.`)
          + figSwap
          + p(`Two sets that belong together, plus the cache they are applied to,`
            + ` is a small class. Said before the code: ${k('execute')} and`
            + ` ${k('undo')} each cost one ${k('applyAll')}, one cache write per`
            + ` write of the set.`)
          + fileBench({ stage: S, file: STEP(5, 'WriteCommand.java'), notes: [
            { lines: between(STEP(5, 'WriteCommand.java'), 'private final Cache<K, V> cache;',
              'private WriteLayer<K, V> backward;'),
              text: `The two slots are not ${k('final')}: each call refills the`
                + ` other one.` },
            { lines: span(STEP(5, 'WriteCommand.java'), 'public void execute()'),
              text: `Do it, or do it again. What it overwrote becomes the way back.` },
            { lines: span(STEP(5, 'WriteCommand.java'), 'public void undo()'),
              text: `Take it back. What that overwrote becomes the way forward,`
                + ` with the numbers of step 4 in it.` },
          ] })
          + predict({ id: 'p-s5a',
            q: `Why does ${k('undo')} store what it gets back into ${k('forward')},`
              + ` when ${k('forward')} already holds the original set?`,
            keys: 'version|number|expect|saw|fresh',
            a: `The original set was made before the change and expects the key as`
              + ` it was then, or expects nothing. The returned set expects the key`
              + ` as the undo left it and carries the version to restore. Only the`
              + ` returned one makes a redo land on exactly the state the first`
              + ` execution made.` })
          + flow(`The session holds commands now, and a second pile for the ones`
            + ` it took back:`)
          + diffBench({
            broken: { stage: S, file: STEP(4, 'Session.java'),
              from: at(STEP(4, 'Session.java'), '// what each of this session\'s'),
              to: at(STEP(4, 'Session.java'), 'private final Deque<WriteLayer<K, V>> done'),
              word: 'step 4', label: 'step 4: a pile of sets' },
            fixed: { stage: S, file: STEP(5, 'Session.java'),
              from: at(STEP(5, 'Session.java'), '// this session\'s changes'),
              to: at(STEP(5, 'Session.java'), 'undone = new ArrayDeque<>();'),
              word: 'step 5', label: 'step 5: two piles of commands' } })
          + diffBench({
            broken: { stage: S, file: STEP(4, 'Session.java'),
              from: at(STEP(4, 'Session.java'), 'private void apply('),
              to: endOf(STEP(4, 'Session.java'), 'public boolean undo()'),
              word: 'step 4', label: 'step 4' },
            fixed: { stage: S, file: STEP(5, 'Session.java'),
              from: at(STEP(5, 'Session.java'), 'private void apply('),
              to: endOf(STEP(5, 'Session.java'), 'public boolean redo()'),
              word: 'step 5', label: 'step 5: undo moves a command across; redo moves it back' } })
          + predict({ id: 'p-s5b',
            q: `${k('SET x 1')}, ${k('SET x 2')}, ${k('DEL x')}; then undo, undo,`
              + ` redo, redo. What is ${k('x')} after each of the four?`,
            keys: '2|1|null|gone',
            a: `${g(2)}, ${g(1)}, ${g(2)}, gone. Two steps back and the same two`
              + ` steps forward.` })
          + stepRun(5, { to: 7 })
          + p(`Now the case the piles have not met. A client undoes a change, makes`
            + ` a different change, and then says redo.`)
          + predict({ id: 'p-s5c',
            q: `${k('SET total 10')}, ${k('SET total 20')}, ${k('undo')}. Then`
              + ` ${k('SET note total-is-10')}, a different key. Then ${k('redo')}.`
              + ` With step 5's code, is the redo applied?`,
            keys: 'yes|applied|true|20',
            a: `Yes. The command for ${k('total 20')} is still on the undone pile,`
              + ` nothing touched ${k('total')} since the undo, so no conflict`
              + ` stops it. The store ends with ${k('total = 20')} beside a note`
              + ` that says ten.` })
          + stepRun(5, { from: 8 })
          + check({
            q: `If the new write had been to ${k('total')} itself, would the redo`
              + ` have been applied?`,
            a: `No: the version check would refuse it, since ${k('total')} is no`
              + ` longer as the undo left it. The check protects a key. It cannot`
              + ` protect a history. The stale redo gets through exactly when the`
              + ` new change is somewhere else, which is the case nobody notices.` })
          + say(`A change is a pair of write-sets, and applying either returns the`
            + ` other, so one object can go back and forward for ever. With two`
            + ` piles and nothing else, a redo survived a new write: the store`
            + ` held total = ${n('20', S, R('s5.txt'))} beside a note saying ten.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'history', kind: 'mechanism', covers: ['V13.01', 'F26', 'K15'],
      short: 'Two piles with one rule: History',
      question: 'What must a new change do to the changes that were undone?',
      parts: [
        figPiles,
        { part: 'step6', title: 'Step 6: a new change empties the undone pile',
          html:
          p(`An undone change belongs to a future the client walked away from.`
            + ` Once the client makes a different change, that future is gone: the`
            + ` undone pile must be emptied. It is one line, ${k('undone.clear()')},`
            + ` and it has to sit beside the ${k('push')} that records a change,`
            + ` every time.`)
          + p(`That is the moment the two piles stop being fields of the session.`
            + ` They have a rule of their own now, with three moves that must stay`
            + ` together, and none of the three needs to know what a session, a`
            + ` cache or a write-set is. All they do to a command is two things:`
            + ` tell it to take itself back, and tell it to apply itself again.`
            + ` So the piles get a class, and what they hold gets the smallest`
            + ` type that says those two things:`)
          + fileBench({ stage: S, file: 'models/Command.java', notes: [
            { lines: between('models/Command.java', 'void execute();', 'void undo();'),
              text: `Do it, or do it again; and take it back. No type parameter:`
                + ` nothing here says what kind of change it is.` },
          ] })
          + flow(`Step 5's class now says that it is one. That is the whole`
            + ` change to it:`)
          + diffBench({
            broken: { stage: S, file: STEP(5, 'WriteCommand.java'),
              from: at(STEP(5, 'WriteCommand.java'), 'public final class'),
              to: at(STEP(5, 'WriteCommand.java'), 'private final Cache<K, V> cache;'),
              word: 'step 5', label: 'step 5' },
            fixed: { stage: S, file: WC,
              from: at(WC, 'public final class'),
              to: at(WC, 'private final Cache<K, V> cache;'),
              word: 'step 6', label: 'step 6: it is a Command' } })
          + flow(`And the piles. Said before the code: ${k('did')} is one push and`
            + ` a clear, which costs the number of undone commands it drops.`
            + ` ${k('undo')} and ${k('redo')} are a peek, a pop and a push around`
            + ` one call on the command.`)
          + fileBench({ stage: S, file: HIS, notes: [
            { lines: between(HIS, 'private final Deque<Command> done', 'private final Deque<Command> undone'),
              text: `Step 5's two piles, moved here. They hold ${k('Command')}s,`
                + ` so this class compiles without the cache.` },
            { lines: span(HIS, 'public void did(Command command)'),
              text: `The third move. A change is recorded, and the undone ones`
                + ` are dropped in the same call, so no caller can do one without`
                + ` the other.` },
            { lines: span(HIS, 'public boolean undo()'),
              text: `Step 3's order: peek, call, then move. If the command throws,`
                + ` neither pile has changed.` },
            { lines: span(HIS, 'public boolean redo()'),
              text: `The mirror image.` },
          ] })
          + flow(`The session keeps one ${k('History')} and gets shorter:`)
          + diffBench({
            broken: { stage: S, file: STEP(5, 'Session.java'),
              from: at(STEP(5, 'Session.java'), '// this session\'s changes'),
              to: at(STEP(5, 'Session.java'), 'undone = new ArrayDeque<>();'),
              word: 'step 5', label: 'step 5' },
            fixed: { stage: S, file: STEP(6, 'Session.java'),
              from: at(STEP(6, 'Session.java'), 'private final History history'),
              to: at(STEP(6, 'Session.java'), 'private final History history'),
              word: 'step 6', label: 'step 6' } })
          + diffBench({
            broken: { stage: S, file: STEP(5, 'Session.java'),
              from: at(STEP(5, 'Session.java'), 'private void apply('),
              to: endOf(STEP(5, 'Session.java'), 'public boolean redo()'),
              word: 'step 5', label: 'step 5' },
            fixed: { stage: S, file: STEP(6, 'Session.java'),
              from: at(STEP(6, 'Session.java'), 'private void apply('),
              to: endOf(STEP(6, 'Session.java'), 'public boolean redo()'),
              word: 'step 6', label: 'step 6: the session says when; History knows the order' } })
          + predict({ id: 'p-s6a',
            q: `In ${k('apply')}, ${k('command.execute()')} comes before`
              + ` ${k('history.did(command)')}. What is on the pile if the cache`
              + ` refuses the set, as it does for a COMMIT with a conflict?`,
            keys: 'nothing|not|no',
            a: `Nothing. ${k('execute')} throws, ${k('did')} is never reached. A`
              + ` change that did not happen cannot be undone, and it has not`
              + ` emptied the undone pile either.` })
          + predict({ id: 'p-s6b',
            q: `${k('BEGIN')}, ${k('SET a 1')}, ${k('SET b 2')}, ${k('DEL x')},`
              + ` ${k('COMMIT')}. How many commands does that put on the pile, and`
              + ` what does one undo do?`,
            keys: 'one|1|all|three|whole',
            a: `One. COMMIT hands ${k('apply')} one write-set of three writes, and`
              + ` a write-set is what a command wraps. One undo takes back all`
              + ` three under one hold of the lock, so nobody sees a transaction`
              + ` half undone. No line of code was written for this.` })
          + predict({ id: 'p-s6c',
            q: `Step 5's script again, on this session: ${k('SET total 10')},`
              + ` ${k('SET total 20')}, ${k('undo')}, ${k('SET note total-is-10')},`
              + ` ${k('redo')}. What does the redo return, and what is the total?`,
            keys: 'false|10|nothing',
            a: `${k('false')}, and the total stays ${g(10)}. The new change went`
              + ` through ${k('did')}, which emptied the undone pile.` })
          + stepRun(6, { to: 7 })
          + p(`Three kinds of change, one class, and the same`
            + ` ${n('1', S, R('s6.txt'))} undo for a transaction of`
            + ` ${n('3', S, R('s6.txt'))} writes. This arrangement is the`
            + ` ${t('command pattern', 'Command pattern')}: a change is an object`
            + ` with "do" and "take back", and whoever keeps the objects needs to`
            + ` know nothing else about them. The textbook picture has a class per`
            + ` kind of change, each with a hand-written inverse. Here the inverse`
            + ` is never written: it is whatever ${k('applyAll')} returned.`)
          + check({
            q: `There is exactly one class that implements ${k('Command')}. Is the`
              + ` interface earning its place?`,
            a: `Partly, and it is fair to say so. What it buys today:`
              + ` ${k('History')} has no type parameters and no import from the`
              + ` cache, so the rule of the two piles can be read, tested and`
              + ` reused on its own. What it is waiting for: a change that is not`
              + ` a write-set, such as a ${k('CLEAR')}, would be a second class`
              + ` and ${k('History')} would not change. If no second kind ever`
              + ` comes, a pile of ${k('WriteCommand')}s would have done.` })
          + say(`History is two piles with one rule: undo moves the top of done`
            + ` across, redo moves it back, and a new change empties the undone`
            + ` pile. It holds commands and knows nothing else. After a new write`
            + ` the redo returned ${n('false', S, R('s6.txt'))}, and one undo took`
            + ` back a whole transaction.`,
          { from: 'measured', stage: S, run: R('s6.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'refuse', kind: 'mechanism', covers: ['V13.01', 'K15'],
      short: 'Inside a transaction, and on the command line',
      nofig: 'two refusals of three lines each and two table entries; the piles they'
        + ' guard are drawn one section up',
      question: 'What should UNDO mean while a transaction is open?',
      parts: [
        { part: 'step7', title: 'Step 7: undo is for committed changes; ROLLBACK is for the rest',
          html:
          p(`Step 6's session lets a client say undo with a transaction open. The`
            + ` same run, its last lines:`)
          + predict({ id: 'p-s7a',
            q: `${k('SET p 1')} is committed. ${k('BEGIN')}, ${k('SET p 2')}, then`
              + ` ${k('undo')}. The client probably means "take back my`
              + ` ${k('SET p 2')}". What does step 6's undo take back?`,
            keys: 'p 1|first|committed|before',
            a: `${k('SET p 1')}. The pile holds committed changes only, and`
              + ` ${k('SET p 2')} is not committed: it is waiting in a layer.` })
          + stepRun(6, { from: 8 })
          + p(`The undo reached past the open transaction and removed the value the`
            + ` transaction was built on. The session still reads its own waiting`
            + ` ${g(2)}; the store holds nothing; and the COMMIT is refused,`
            + ` because the key changed after the transaction first saw it. The`
            + ` client asked to take back one write and lost the transaction.`)
          + p(`There are two honest meanings and the design picks one. Inside a`
            + ` transaction nothing is committed yet, and the way back from`
            + ` uncommitted writes already exists: ROLLBACK. So undo and redo are`
            + ` refused while a layer is open, and the message says what to use.`
            + ` Constant time: one look at the stack of layers.`)
          + diffBench({
            broken: { stage: S, file: STEP(6, 'Session.java'),
              from: at(STEP(6, 'Session.java'), '/** Take back this session'),
              to: endOf(STEP(6, 'Session.java'), 'public boolean redo()'),
              word: 'step 6', label: 'step 6' },
            fixed: { stage: S, file: SES,
              from: at(SES, 'Take back this session\'s last committed change') - 1,
              to: endOf(SES, 'public boolean redo()'),
              word: 'step 7', label: 'step 7: refused while a transaction is open' } })
          + flow(`And the command line. Unit thirteen left it as a table from a word`
            + ` to a handler, so two words are two entries. A refusal is an`
            + ` exception, and ${k('run')} already turns any exception into an`
            + ` ${k('ERR')} line.`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'CommandLoop.java'),
              from: at(STEP(1, 'CommandLoop.java'), 'handlers.put("BEGIN"'),
              to: at(STEP(1, 'CommandLoop.java'), 'handlers.put("ROLLBACK"') + 1,
              word: 'unit twenty-one', label: 'unit twenty-one' },
            fixed: { stage: S, file: LOOP,
              from: at(LOOP, 'handlers.put("BEGIN"'),
              to: at(LOOP, 'handlers.put("REDO"') + 1,
              word: 'step 7', label: 'step 7: UNDO and REDO' } })
          + predict({ id: 'p-s7b',
            q: `${k('SET x 1')}, ${k('SET x 2')}, ${k('BEGIN')}, ${k('SET x 3')},`
              + ` ${k('UNDO')}, ${k('ROLLBACK')}, ${k('UNDO')}, ${k('UNDO')},`
              + ` ${k('UNDO')}. What do the four ${k('UNDO')} lines answer?`,
            keys: 'ERR|OK|nothing',
            a: `An ${k('ERR')} line naming ROLLBACK; then ${k('OK')}, ${k('OK')},`
              + ` and ${k('nothing to undo')}. The rolled-back ${k('SET x 3')}`
              + ` was never on the pile.` })
          + predict({ id: 'p-s7c',
            q: `At the end the client has undone everything and says ${k('REDO')}`
              + ` three times. Two changes were undone. What do the three lines`
              + ` answer, and what is ${k('x')} afterwards?`,
            keys: 'OK|nothing|2',
            a: `${k('OK')}, ${k('OK')}, ${k('nothing to redo')}, and ${k('x')} is`
              + ` ${g(2)} again. Undoing everything loses nothing, as long as no`
              + ` new change is made in between.` })
          + stepRun(7)
          + check({
            q: `"Nothing to undo" is an answer, and "undo inside a transaction" is`
              + ` an error. Why are they treated differently?`,
            a: `An empty pile is a normal state the client can reach by undoing`
              + ` everything, so ${k('undo')} returns ${k('false')} and the loop`
              + ` prints a plain line. Calling undo with a transaction open is a`
              + ` request the session will not carry out, however full the pile`
              + ` is, so it throws. A caller can branch on the first and must fix`
              + ` the second.` })
          + say(`Only committed changes are on the pile, so only they can be`
            + ` undone; inside a transaction undo is refused and ROLLBACK is the`
            + ` way back. Over ${n('20', S, R('s7.txt'))} command lines both were`
            + ` refused inside the transaction and the store ended where the`
            + ` redos left it.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'walk', kind: 'mechanism', covers: ['K15', 'V13.01', 'F26'],
      short: 'Fourteen operations, two piles',
      nofig: 'the section is a stepper over a recording: the store and both piles'
        + ' after each of fourteen operations',
      question: 'What do the store and the two piles hold after each operation?',
      parts: [
        p(`The finished session through fourteen operations. The boxes are what the`
          + ` store holds, each with the number of the write that made it. Under`
          + ` them are ann's two piles, read out of her ${k('History')} after every`
          + ` operation. The write numbers skip: every application takes a fresh`
          + ` number from the counter, and a put-back then hands the entry its old`
          + ` one. Answer before each step that asks.`),
        stepper({
          id: 'st-undo',
          caption: 'Ann sets, deletes, undoes and redoes; bob writes once.',
          tracks: [
            { label: 'one session, and bob once', stage: S, rec: R('trace.json'),
              by: 'lab/u22/drivers/Trace.java' },
          ],
          predicts: {
            3: { about: 'UNDO', keys: '2|two',
              q: 'x was set to 1, set to 2 and deleted. What does the store hold'
                + ' after this undo, and at which write is it?',
              a: 'x = 2 at write 2: the value the delete removed, with the number'
                + ' it had. The delete\'s command moves to the undone pile.' },
            7: { about: 'SET x 3', keys: 'empt|clear|gone|dropped|lost',
              q: 'Two commands are on the undone pile. Ann now makes a new change.'
                + ' What happens to them?',
              a: 'They are dropped. The new command goes on the done pile and the'
                + ' undone pile is emptied.' },
            8: { about: 'REDO', keys: 'false|nothing|no',
              q: 'What does this redo return?',
              a: 'false: nothing to redo. The store does not change.' },
            10: { about: 'UNDO', keys: 'x|3|one|all',
              q: 'The top of the done pile is a transaction of three writes: a, b,'
                + ' and a delete of x. What does the store hold after one undo?',
              a: 'Only x = 3. All three writes are taken back together.' },
            13: { about: 'UNDO', keys: 'refus|conflict|no|stay',
              q: 'Bob has just set a to 9. Ann\'s top command wrote a, b and x.'
                + ' What does her undo do to the store and to her piles?',
              a: 'Nothing, to either. The set is refused whole for the conflict on'
                + ' a, so b is not touched, and the command stays on top of done.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u22/drivers/Trace.java' }),
        table(['the move', 'done pile', 'undone pile', 'the store'], [
          ['a new change', 'the command goes on top', 'emptied',
            'the command\'s forward set is applied'],
          ['undo', 'the top leaves', 'it arrives on top',
            'the command\'s backward set is applied'],
          ['redo', 'it arrives on top', 'the top leaves',
            'the command\'s forward set is applied'],
          ['an undo or redo that is refused', 'unchanged', 'unchanged', 'unchanged'],
          ['ROLLBACK, or a COMMIT that is refused', 'unchanged', 'unchanged',
            'unchanged'],
        ]),
        check({
          q: `After the refused undo at the end, ann still has three commands on`
            + ` her done pile. Can she undo the second one, ${k('SET x 3')}, and`
            + ` skip the blocked one?`,
          a: `No. The piles are stacks: only the top can move. A blocked command`
            + ` blocks everything under it until the key is as the command left`
            + ` it. That is a real limit of this design, and a section below runs`
            + ` it. Undoing out of order would need each command to be checked`
            + ` against every later one that touched the same keys.` }),
        say(`Over fourteen operations ann made ${n('5', S, R('trace.txt'))}`
          + ` commands. A new change emptied her undone pile, one undo took back a`
          + ` transaction of three writes, and an undo over bob's write was`
          + ` refused and left both piles and the store as they were.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'result', kind: 'result', covers: ['K15', 'V13.01'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 7 is the product. In the folders a reviewer expects it is one new`
          + ` file in ${k('models/')}, two in ${k('services/')}, one new entry file,`
          + ` and added lines in ${k('Write')}, ${k('Cache')}, ${k('Session')},`
          + ` ${k('CommandLoop')} and ${k('Main')}. Typed in this order: the`
          + ` command, the write, the cache, the write command, the history, the`
          + ` session, the command line, the entry files. One line of an earlier`
          + ` unit is rewritten, in ${k('applyAll')}, and one line of`
          + ` ${k('Session.apply')}; nothing an earlier unit shipped changed its`
          + ` name, its type or its signature.`),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the old values come from ${k('applyAll')} and are not read by`
              + ` the session before it writes.`,
            `Why there is no class for "undo a set" and none for "undo a delete".`,
            `Why a put-back carries the old version, and what breaks without it.`,
            `Why a command has two slots that refill each other.`,
            `Why a new change empties the undone pile, and why the version check`
              + ` does not make that unnecessary.`,
            `Why ${k('History')} holds ${k('Command')}s and not`
              + ` ${k('WriteCommand')}s, and what that is worth with one`
              + ` implementation.`,
            `Why undo is refused inside a transaction rather than taking back`
              + ` the last waiting write.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/Command.java', notes: [
          { lines: between('models/Command.java', 'void execute();', 'void undo();'),
            text: `Step 6. The two things ${k('History')} asks of a change.` },
        ] }),
        flow(`The write gains the number of a put-back.`),
        fileBench({ stage: S, file: 'models/Write.java', notes: [
          { lines: String(at('models/Write.java', 'public final long version;')),
            text: `Step 4. Zero for a new write.` },
          { lines: span('models/Write.java', 'public Write(V value, long expiresAt) {'),
            text: `Step 4. Unit twenty-one's constructor, kept: every existing`
              + ` caller makes a new write.` },
        ] }),
        flow(`The cache: one line rewritten and four added, all inside`
          + ` ${k('applyAll')}. Everything else is as unit twenty-one left it.`),
        fileBench({ stage: S, file: CACHE, notes: [
          { lines: between(CACHE, 'before.put(key, old == null || old.absent', ': new Write<>(old.value, old.expiresAt, old.version));'),
            text: `Step 4, going out. What was overwritten is recorded with the`
              + ` number of the write that made it.` },
          { lines: between(CACHE, '// put back, not written anew', 'map.get(key).version = write.version;'),
            text: `Step 4, coming back. The write path has just numbered the`
              + ` entry; a put-back replaces that number with the one it carries.` },
        ] }),
        flow(`The pair of sets, as a command.`),
        fileBench({ stage: S, file: WC, notes: [
          { lines: span(WC, 'public void execute()'),
            text: `Step 5. Do, or redo.` },
          { lines: span(WC, 'public void undo()'),
            text: `Step 5. Take back.` },
        ] }),
        flow(`The two piles and their one rule.`),
        fileBench({ stage: S, file: HIS, notes: [
          { lines: span(HIS, 'public void did(Command command)'),
            text: `Step 6. Record, and drop what was undone.` },
          { lines: span(HIS, 'public boolean undo()'),
            text: `Step 3's order, kept: a refused command stays where it was.` },
        ] }),
        flow(`The session: a history, three lines in ${k('apply')}, two methods.`),
        fileBench({ stage: S, file: SES, notes: [
          { lines: String(at(SES, 'private final History history = new History();')),
            text: `Step 6. One history per session: a client undoes its own`
              + ` changes, not everybody's.` },
          { lines: span(SES, 'private void apply(WriteLayer<K, V> set)'),
            text: `Step 5 and step 6. Execute first; record only what happened.` },
          { lines: span(SES, 'public boolean undo()'),
            text: `Step 7. Refused while a layer is open.` },
          { lines: span(SES, 'public boolean redo()'),
            text: `Step 7.` },
        ] }),
        flow(`The command line: two entries in the table.`),
        fileBench({ stage: S, file: LOOP, notes: [
          { lines: between(LOOP, 'handlers.put("UNDO"', 'handlers.put("REDO"'),
            text: `Step 7. ${k('false')} becomes a plain line; an exception`
              + ` becomes an ${k('ERR')} line in ${k('run')}.` },
        ] }),
        flow(`The concern's entry file, and the lines in ${k('Main')}.`),
        fileBench({ stage: S, file: 'UndoMain.java', notes: [
          { lines: between('UndoMain.java', 'ManualClock clock = new ManualClock();', 'Session<String, String> s = new Session<>(store);'),
            text: `One store with no capacity and a clock moved by hand.` },
          { lines: between('UndoMain.java', 'Cache<String, String> small', 'Session<String, String> t = new Session<>(small);'),
            text: `The same session class on a cache that has a capacity.` },
        ] }),
        flow(`What it prints. The last line is the lab's own: it counts the`
          + ` headings and the refusals.`),
        run({ stage: S, file: R('undo.txt'), by: 'UndoMain.java' }),
        flow(`And ${k('Main')}: one more requirement, and three ledger lines.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: String(at('Main.java', 'A client can undo and redo its changes.')),
            text: `Requirement nineteen.` },
          { lines: String(at('Main.java', 'WriteCommand     15')),
            text: `The ledger: each new class, and the stage that added it.` },
        ] }),
        flow(`The core demo is the same in every stage, and the lab checks it`
          + ` against stage 1's recording. Then every earlier entry file, run on`
          + ` this stage, against what it printed in unit twenty-one's:`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        flow(`The thirteen earlier entry files, from ${k('RulesMain')} to`
          + ` ${k('TransactMain')}:`),
        run({ stage: S, file: R('tower.txt'), by: 'lab/u22/run-all.sh' }),
        p(`And the files this stage did not touch. Undo reached no eviction rule,`
          + ` no expiry rule, no commit rule, not the layer, not ${k('CacheBuilder')}, and`
          + ` none of the earlier entry files:`),
        pointedAt(S, Object.entries(src.readDiff(S).files)
          .filter(([, rec]) => rec.status !== 'new' && rec.status !== 'changed')
          .map(([file]) => ({ file, why: 'as unit twenty-one left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'against', kind: 'result', covers: ['F25', 'F26', 'V13.01', 'K15'],
      short: 'Against every earlier concern',
      nofig: 'six recordings, each forced by one program and each with its own'
        + ' question; the piles are drawn in the steps above',
      question: 'What happens when an undo meets expiry, transactions, another session, a capacity, the listener and threads?',
      parts: [
        p(`Each earlier concern is still on, and undo has to hold all of them. Six`
          + ` meetings, each forced by one run of one program. None is timed.`),
        { part: 'x-expiry', title: 'Expiry: an undo never gives an entry more life than it had',
          html:
          predict({ id: 'p-x1',
            q: `${k('SET u v')} to live ${g(5)} ticks, then ${k('DEL u')} at once.`
              + ` Five ticks pass. ${k('undo')}. What does it return, and is`
              + ` ${k('u')} back?`,
            keys: 'true|no|gone|not',
            a: `It returns ${k('true')}, and ${k('u')} is not back. The set to`
              + ` apply holds ${k('u')} with its old deadline, and unit`
              + ` twenty-one's ${k('applyAll')} turns a write that is already past`
              + ` its deadline into a delete. The undo happened; what it restores`
              + ` would have expired by now.` })
          + X('expiry')
          + p(`The first half is step 2's deadline again, with the listener on: the`
            + ` entry that came back expired at tick`
            + ` ${n('10', S, R('x-expiry.txt'))}, its old deadline, and`
            + ` ${k('EXPIRED')} was told once. In the second half nothing came`
            + ` back, the listener heard nothing, and the redo after it deleted a`
            + ` key that was not there. The owned oddity: ${k('undo')} answers`
            + ` ${k('true')} although the client sees no change. It moved a`
            + ` command across the piles; it did not promise the value.`) },
        { part: 'x-transact', title: 'Transactions: only what reached the store is on the pile',
          html: X('transact')
          + p(`A rolled-back transaction and a refused COMMIT put`
            + ` ${n('0', S, R('x-transact.txt'))} commands on the pile: ${k('apply')}`
            + ` records a command only after ${k('execute')} returned. The last`
            + ` lines show a second effect of the same refused COMMIT. The pile's`
            + ` top was still ${k('SET z 0')}, bob had written ${k('z')} since,`
            + ` and so the undo was refused too. That is the next meeting.`) },
        { part: 'x-other', title: 'Another session: the undo is refused, and stays',
          html:
          predict({ id: 'p-x2',
            q: `Ann sets ${k('shared')} to ${k('mine')}. Bob sets it to`
              + ` ${k('theirs')}. Ann's undo is refused. Then bob undoes his own`
              + ` write. Can ann undo now?`,
            keys: 'yes|can|applies',
            a: `Yes. Bob's undo put ${k('mine')} back with the number ann's SET`
              + ` gave it. Ann's command expects exactly that number. Step 4's`
              + ` put-back works across sessions, not only down one pile.` })
          + X('other')
          + p(`Ann's undo was refused ${n('2', S, R('x-other.txt'))} times and`
            + ` bob's value stood both times. This is the stage's weak spot and it`
            + ` is better said than found: the refused command stayed on top of`
            + ` her pile, and ${k('SET a 1')} under it, a key nobody else touched,`
            + ` was out of her reach until bob stepped back. A client whose top`
            + ` command is blocked for good has lost its whole undo history. The`
            + ` ways out are all policy: drop a blocked command, let the client`
            + ` discard it by name, or undo by key instead of by order. None is`
            + ` built.`) },
        { part: 'x-evicted', title: 'Capacity on: an evicted entry, and an undo that needs room',
          html:
          p(`Sessions are written for the store, with no capacity. Nothing stops a`
            + ` caller putting one on a bounded cache, and then eviction is one`
            + ` more thing that changes a key behind a command's back.`)
          + X('evicted')
          + p(`Evicted counts as changed, as it did for a COMMIT in unit`
            + ` twenty-one: the undo is refused. The second half is the other`
            + ` direction. An undo that puts an entry back is a write, a write on`
            + ` a full cache needs room, and the write path made room the way it`
            + ` always does: ${n('1', S, R('x-evicted.txt'))} entry was evicted`
            + ` and the listener was told. An undo on a bounded cache can push out`
            + ` an entry that had nothing to do with it.`) },
        { part: 'x-exits', title: 'Exits: every value an undo pushes out is told once',
          html:
          predict({ id: 'p-x3',
            q: `${k('SET x 1')}, ${k('SET x 2')}, ${k('undo')}. The undo replaces`
              + ` ${g(2)} by ${g(1)}. What does the listener hear at the undo?`,
            keys: 'REPLACED|replaced|x=2',
            a: `${k('REPLACED x=2')}. To the funnel of unit five an undo is a`
              + ` write like any other: the value it pushes out is an exit, and`
              + ` every exit is told once.` })
          + X('exits')
          + p(`No cause called "undone" exists, and none is needed: the listener is`
            + ` told what left, not why the client changed its mind. The refused`
            + ` undo told nobody, because the check comes before the first change.`
            + ` The earlier prep's page on what a listener is told is`
            + ` ${c3('u24', 'notify', 'listeners, causes and counters')}.`) },
        { part: 'x-threads', title: 'Threads: a history belongs to one session',
          html:
          p(`${k('History')} has no lock, and needs none: a session belongs to one`
            + ` client and one thread, and so does its history. What is shared is`
            + ` the cache, and every undo and redo reaches it through`
            + ` ${k('applyAll')}, under the one lock.`)
          + X('threads')
          + p(`${n('6000', S, R('x-threads.txt'))} undos and redos on keys of their`
            + ` own, none wrong. On the key they all share, an undo is sometimes`
            + ` refused; how often differs from run to run, so the program does`
            + ` not print it. What this run does not prove: that two threads may`
            + ` share one session. They may not. Two threads on one session would`
            + ` race on the piles themselves.`) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'sheet', kind: 'result', covers: ['F25', 'F26', 'K15', 'V13.01'],
      short: 'The wrong version, and the sheet',
      nofig: 'a wrong session shown whole beside its run, then the oracle\'s file;'
        + ' the pair of sets it is compared with is drawn in step 5',
      question: 'Why not give each kind of command a hand-written inverse?',
      parts: [
        { part: 'wrong', title: 'The version many people write first',
          html:
          p(`It is the textbook picture of the pattern, and for a text editor it`
            + ` is right. One class per kind of change. A SET remembers the value`
            + ` that was there and its inverse puts it back; a DELETE remembers`
            + ` what it removed. Writing the opposite operation by hand is an`
            + ` ${t('inverse operation')}.`)
          + fileBench({ stage: S, file: 'lab/u22/wrong/InverseSession.java', notes: [
            { lines: span('lab/u22/wrong/InverseSession.java', 'public void set(K key, V value, long ttl)'),
              text: `Two calls on the cache: read the old value, then write. Each`
                + ` takes the lock on its own.` },
            { lines: span('lab/u22/wrong/InverseSession.java', 'public void undo() {', '        }'),
              text: `It puts back a value. Whatever the key holds by now is`
                + ` overwritten, and the old deadline is not known here.` },
          ] })
          + predict({ id: 'p-wrong',
            q: `On the hand-written inverse: ${k('SET t v')} to live ${g(10)}`
              + ` ticks, ${k('DEL t')} at tick ${g(4)}, ${k('undo')}. What is`
              + ` ${k('t')} at tick ${g(50)}?`,
            keys: 'v|still|there|forever',
            a: `Still ${k('v')}. The inverse remembered a value and put a value`
              + ` back, with no deadline. An entry that should have died at tick`
              + ` ten lives for ever.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u22/drivers/WrongRun.java' })
          + p(`Three failures. The deadline is lost. Another client's committed`
            + ` write is erased and nobody is told why. And the old value is read`
            + ` in one call and overwritten in another, so under threads the`
            + ` remembered value may not be the one the write replaced. Each can`
            + ` be patched: remember the deadline, compare before writing, hold a`
            + ` lock across both calls. The patches add up to ${k('applyAll')}`
            + ` returning what it overwrote. And a transaction would still need a`
            + ` third class. Where the hand-written inverse is right: when the`
            + ` thing changed has no single place that can say what was`
            + ` overwritten, as in an editor where "insert text" and "delete`
            + ` range" are different operations on a buffer.`) },
        { part: 'invariants', title: 'Two lines on the sheet',
          html:
          table(['', 'the promise', 'where it is checked'], [
            [k('I25'), 'undo then redo leaves the state it found',
              'three sessions against a model that keeps, for each client, a done'
              + ' and an undone pile of pairs of sets; every undo and redo must'
              + ' agree with the model on true, false or conflict, and every key'
              + ' is compared afterwards'],
            [k('I26'), 'only committed changes can be undone',
              'the oracle asks for an undo or redo only when the client has no'
              + ' open layer; the refusal inside a transaction is run by'
              + ' UndoMain and by the meeting with transactions above'],
          ])
          + p(`The sheet itself, ${k('Invariants.java')}, did not change: these two`
            + ` are about what a session can do, not about the cache's own`
            + ` structure. They are checked in the oracle's sessions run, which`
            + ` unit twenty-one added and this unit grows by two operations. The`
            + ` model applies a set the way the cache does, version and all, with`
            + ` no lock and no cache.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: span('lab/oracle/RandomOps.java', 'private static final class Client {'),
              text: `The model of one client: its open layers, and two piles of`
                + ` pairs. A pair is the set that does a change and the set that`
                + ` takes it back.` },
            { lines: between('lab/oracle/RandomOps.java', 'if (op >= 94 && client.layers.isEmpty()) {', 'want = true;'),
              text: `Undo or redo, in the model first: apply the right half of`
                + ` the top pair; a refusal leaves the pair where it was.` },
            { lines: between('lab/oracle/RandomOps.java', 'boolean got = false;', '+ "/" + wantConflict);'),
              text: `Then on the real session. The two must agree on the answer`
                + ` and on whether it was a conflict.` },
          ] })
          + flow(`Its last line counts every run of the oracle, the earlier units'`
            + ` and this one:`)
          + run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' })
          + p(`What it does not prove: the sessions run on one thread, in a random`
            + ` order, and the store has no capacity. The meeting with threads and`
            + ` the meeting with a capacity are the runs in the section above.`) },
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'names', kind: 'result', covers: ['K15'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind it`
          + ` in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Command`,
            `${k('Command')}, ${k('WriteCommand')}, ${k('History')}; and the`
            + ` handler table in ${k('CommandLoop')}`,
            `"A change is an object that can take itself back. Undo is two stacks`
            + ` of those."`,
            `${k('History')} is a class`
            + ` with no import from the cache; one undo took back a transaction of`
            + ` three writes with no code written for it`,
            `when changes cannot be taken back at all, such as a message already`
            + ` sent: an object with an ${k('undo')} that cannot work is a lie`],
          [`Memento`,
            `the write-set that ${k('Cache.applyAll')} returns; the two slots of`
            + ` ${k('WriteCommand')}`,
            `"Applying a write-set returns what it overwrote, as a write-set.`
            + ` That returned set is the undo."`,
            `a set, a delete, a deadline and a transaction are undone by one`
            + ` class; the hand-written inverse lost the deadline and erased`
            + ` another client's write`,
            `when the state touched is large: the memento holds a copy of every`
            + ` old value for as long as the command is on a pile`],
          [`Single responsibility`,
            `${k('History')} against ${k('WriteCommand')} against`
            + ` ${k('Session')}`,
            `"History knows the order. The command knows how. The session knows`
            + ` when it is allowed."`,
            `the rule "a new change empties redo" is one line in one method that`
            + ` every change must pass`,
            `splitting further, a class per pile, would put that one rule across`
            + ` two files`],
          [`Dependency inversion`,
            `${k('History')} holds ${k('Command')}, an interface in`
            + ` ${k('models/')}`,
            `"The piles depend on the two verbs, not on what a change is."`,
            `${k('History')} has no type parameters; a change that is not a`
            + ` write-set would be a new class and no edit there`,
            `with one implementation and none in sight it is ceremony: a pile of`
            + ` ${k('WriteCommand')}s would do`],
          [`Open/closed principle`,
            `${k('History')} against a new kind of ${k('Command')}`,
            `"A new kind of undoable change is a new class. The history is closed`
            + ` to edits for it."`,
            `claimed for ${k('History')} only: this stage did edit ${k('Write')},`
            + ` ${k('Cache')} and ${k('Session')}`,
            `claimed for the stage as a whole`],
          [`Tell, don't ask`,
            `${k('WriteCommand')} calls ${k('applyAll')} and keeps what comes`
            + ` back; it never reads a value first`,
            `"The cache is told to apply, and says what it overwrote, inside one`
            + ` hold of the lock."`,
            `no gap between reading the old value and replacing it; the wrong`
            + ` version needed two calls`,
            `for a plain read: asking is the point`],
          [`Encapsulation`,
            `the two piles are private fields of ${k('History')}; the version`
            + ` inside a returned set is never read by the session`,
            `"The session carries the way back. It cannot open it."`,
            `the lab's recorder had to read the piles by reflection, because`
            + ` nothing else can`,
            `if a caller must show the user a list of what can be undone: then`
            + ` the history needs a read-only view`],
        ]),
        p(`And three names an interviewer may offer that this code does NOT have.`
          + ` A macro command: a transaction is not a command made of`
          + ` commands, it is one command whose set has several writes. Event`
          + ` sourcing: the store is not rebuilt from the list of commands; the`
          + ` piles hold only what one session may still take back. An undo log in`
          + ` the database sense: nothing here is written before the change so`
          + ` that a crash can be repaired; the next unit is about surviving a`
          + ` restart.`),
        say(`Undo and redo on a key-value store are asked for by Coinbase, as the`
          + ` fourth of four parts unlocked one after another, where the earlier`
          + ` parts' tests run again against the later code.`,
        { from: 'sourced', source: 'research/DELTA.md' }),
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'rebuild', kind: 'practice', covers: ['K15', 'V13.01', 'F25', 'F26'],
      short: 'Rebuild it, then the value as of a time',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put undo and redo on your own store, and then say what a key held at an earlier tick?',
      parts: [
        ladder([
          { name: 'Read', text: ' the seven steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of the history and of the command'
            + ' that carry the unit.' },
          { name: 'Cold', text: ' the stage from unit twenty-one\'s; then the value'
            + ' as of a time in fifteen minutes.' },
        ]),
        p(`First the lines that carry the unit. In ${k('History')}, four are blank:`
          + ` the third move, and the three calls that must come in the right`
          + ` order.`),
        completion({ stage: S, file: HIS,
          from: at(HIS, 'public void did(Command command)'),
          to: endOf(HIS, 'public boolean redo()'),
          blank: [at(HIS, 'undone.clear();'), at(HIS, 'done.peek().undo();'),
            at(HIS, 'undone.push(done.pop());'), at(HIS, 'undone.peek().execute();')],
          hint: 'Look before you move. A new change ends the future you left.' }),
        flow(`And in the command, the two lines that feed each other.`),
        completion({ stage: S, file: WC,
          from: at(WC, 'public void execute()'), to: endOf(WC, 'public void undo()'),
          blank: [at(WC, 'backward = cache.applyAll(forward);'),
            at(WC, 'forward = cache.applyAll(backward);')],
          hint: 'Each call fills the other slot with what it overwrote.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit twenty-one's stage, not from an empty`
          + ` folder: copy ${k('prep/code/stages/stage-14-transact')} (its`
          + ` ${k('models/')}, ${k('services/')}, ${k('strategies/')},`
          + ` ${k('repository/')} and ${k('Main.java')}) into`
          + ` ${k('prep/drills/u22')} and grow it. The path is the one you read:`),
        steps([
          `Keep what ${k('applyAll')} returns in the session; ${k('undo')} applies`
            + ` it. Say why a delete needs no code of its own.`,
          `A pile of them; ${k('peek')} before ${k('pop')}. Run two undos in a row`
            + ` and watch the second be refused.`,
          `${k('Write.version')}, and the two places in ${k('applyAll')}. Say what`
            + ` "what it was" includes.`,
          `${k('WriteCommand')}: two slots, ${k('execute')} and ${k('undo')}. A`
            + ` second pile; ${k('redo')}.`,
          `${k('Command')} and ${k('History')}; ${k('did')} empties the undone`
            + ` pile. Say its cost.`,
          `The two refusals in ${k('Session')}; ${k('UNDO')} and ${k('REDO')} in`
            + ` ${k('CommandLoop')}.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u22/drill/grade.sh',
          prompt: `Starting from a copy of unit twenty-one's stage in`
            + ` ${k('prep/drills/u22')}: add undo and redo. No notes, no page.`,
          print: [
            'You have the store of unit twenty-one: sessions, transactions, one'
              + ' cache.',
            'session.undo() takes back this session\'s last committed change: one'
              + ' SET, one DELETE, or one whole transaction. It returns false if'
              + ' there is nothing to undo.',
            'session.redo() applies again the change last undone; false if there'
              + ' is none. Any new change by this session empties redo.',
            'Undos can be repeated: each takes back the change before.',
            'An undone delete brings the entry back with the deadline it had, not'
              + ' a fresh one. If that deadline has passed, undo returns true and'
              + ' the entry stays gone.',
            'Inside a transaction undo and redo throw IllegalStateException.'
              + ' A rolled-back or refused transaction leaves nothing to undo.',
            'If a key of the change has been changed since by someone else, has'
              + ' expired or has been evicted, undo throws ConflictException,'
              + ' changes nothing, tells no listener, and can be tried again'
              + ' later.',
            'Undo then redo leaves every key as it found it, the number of its'
              + ' write included (cache.version(key)).',
            'CommandLoop: UNDO and REDO answer OK, or "nothing to undo" and'
              + ' "nothing to redo"; a refusal is an ERR line.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-15-undo')}. It reads your folder through`
          + ` ${k('Session')}, ${k('CacheBuilder')}, the cache's public methods,`
          + ` ${k('ConflictException')} and ${k('CommandLoop')}. It never looks at`
          + ` how a session remembers its changes. This is what it prints for the`
          + ` finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u22/drill/grade.sh' }),
        p(`And for unit twenty-one's stage, where you start. The last line is the`
          + ` lab's own: it records that the grader did refuse.`),
        run({ stage: S, file: R('grade-before.txt'), by: 'lab/u22/drill/grade.sh' }),
        p(`It cannot see WHERE your old values come from: a session that asks`
          + ` ${k('get')} before each write passes all`
          + ` ${n('18', S, R('grade-reference.txt'))} checks, because they run on`
          + ` one thread. The check on that is the question you answered in step`
          + ` 1.`),
        { part: 'absorb', title: 'Fifteen minutes: the value a key held at an earlier tick',
          html:
          p(`The round's version of this unit is one sentence, late, with the clock`
            + ` running: "I also want the value at a given timestamp, for a key`
            + ` and a sub-key". Reading a key as it was at an earlier moment is an`
            + ` ${t('as-of read')}. It sounds like undo, and the first thing to`
            + ` say aloud is that it is not: undo changes the present; an as-of`
            + ` read looks at the past and changes nothing. Do it on your rebuilt`
            + ` stage, or on a copy of this stage's files.`)
          + cold({
            minutes: 15, stage: S, grader: 'lab/u22/drill/absorb.sh',
            prompt: `Add ${k('getAsOf(key, tick)')} to the cache in`
              + ` ${k('prep/drills/u22')}. Say aloud, before you type, which`
              + ` existing methods of the cache every value passes through,`
              + ` coming and going, and what you will say about a sub-key.`,
            print: [
              'cache.getAsOf(key, tick): the value the key held at that tick: the'
                + ' latest change at or before it. Null if the key had no value'
                + ' then.',
              'A delete, an eviction and an expiry all end a value: from that'
                + ' tick on the key reads as gone. A value past its deadline is'
                + ' gone as of the deadline, swept or not.',
              'A transaction\'s write is in the past from its COMMIT, not from'
                + ' its SET. A rolled-back write was never there.',
              'An undo is a change at the time of the undo. It does not rewrite'
                + ' the past.',
              'A key and a sub-key: the caller passes the two joined as one key, such as'
                + ' u7/email. Each pair has its own past.',
              'It is one more thing kept true on a cache other threads are'
                + ' using.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it stands,`
            + ` with no such method in it. The last line is the lab's own: it`
            + ` records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u22/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab and`
            + ` not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u22/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: did you write any code about undo or about`
              + ` transactions? Where did you record a change? And what bounds`
              + ` the memory?`,
            a: `You should have written none. A value arrives through the one`
              + ` write path and leaves through the one way out, both under the`
              + ` lock; a line in each records the tick and what the key holds`
              + ` from then on, in a sorted map per key. An undo and a COMMIT go`
              + ` through the same two places, so "an undo does not rewrite the`
              + ` past" and "in the past from its COMMIT" are answered by code`
              + ` that was already there. The read is a floor lookup, O(log`
              + ` changes of the key), plus a look at the deadline. Nothing`
              + ` bounds the memory: every change of every key is kept for ever.`
              + ` Say that before you are asked, and offer a limit per key or a`
              + ` horizon in ticks. The sub-key needed no code; "all sub-keys of`
              + ` a key" would, and that is a scan by prefix.` })
          + say(`A value as of a time, per key and sub-key, is asked for by`
            + ` Coinbase on a store with a key and a sub-key, and as "the latest`
            + ` value at or before a timestamp" by Confluent and Uber.`,
          { from: 'sourced', source: 'research/DELTA.md' }) },
      ],
    },
  ],

  card: {
    one: 'Applying a write-set returns what it overwrote, as a write-set. A command'
      + ' holds the pair; History holds two piles of commands. Undo applies the'
      + ' backward set, redo the forward one, and a new change empties redo.',
    say: '"I do not write inverses. The cache applies a set of writes under one'
      + ' lock and hands back what it overwrote, with each value\'s version. That'
      + ' returned set is the undo, and applying it hands back the redo. Two'
      + ' stacks; a new change clears the redo stack; undo is refused if someone'
      + ' else changed the key, and inside a transaction, where rollback is the'
      + ' way back."',
    carries: 'One way into the cache, applyAll: decide, then mutate, under one hold'
      + ' of the lock. A deadline is an absolute tick, so it survives an undo.'
      + ' First commit wins applies to an undo as to a commit.',
    reverses: 'Until now a write was always numbered as new. A put-back takes the'
      + ' number its value had, so that the key is what earlier observers saw.',
  },
};
