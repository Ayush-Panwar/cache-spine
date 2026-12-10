'use strict';
// Unit 23: surviving a restart, in eight steps, on the store of unit twenty-two.
// Nothing is shown finished first: the file of changes, the packing, the wiring into
// the cache, the checksum, the cut, the record of several changes, and the snapshot
// each arrive at the step whose run needed them. The stage's files come last.

const fs = require('fs');
const path = require('path');
const {
  c3, t, k, n, p, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');
const src = require('../src');

const S = 'stage-16-durable';
const R = name => 'lab/u23/runs/' + name;
const STEP = (no, file) => `lab/u23/steps/s${no}/${file}`;
const stepRun = no => run({ stage: S, file: R(`s${no}.txt`), by: STEP(no, 'Run.java') });
// A step's recording has two halves: the step before, failing; then this step.
const runLines = no => src.readRun(S, R(`s${no}.txt`)).replace(/\n$/, '').split('\n');
const cutAt = (no, needle) => {
  const i = runLines(no).findIndex(l => l.startsWith(needle));
  if (i < 0) throw new Error(`u23: no line "${needle}" in s${no}.txt`);
  return i + 1;
};
const need = (no, needle) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), to: cutAt(no, needle) - 1,
  caption: 'the first part: the code as it stood' });
const then = (no, needle) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), from: cutAt(no, needle),
  caption: 'the rest of the same recording' })
  // one recording, shown in two places: the second keeps an id of its own
  .replace(/id="(run-[^"]+)"/, 'id="$1-rest"');
const X = name => run({ stage: S, file: R(`x-${name}.txt`),
  by: 'lab/u23/drivers/Interactions.java' });

// Line numbers are looked up in the file, never typed: a note or a diff that names
// a line finds it by the text that is on it.
const linesOf = file => fs.readFileSync(path.resolve(__dirname, '..', '..', 'code',
  'stages', S, file), 'utf8').replace(/\r/g, '').split('\n');
const at = (file, needle, from) => {
  const ls = linesOf(file);
  for (let i = (from || 1) - 1; i < ls.length; i++) {
    if (ls[i].includes(needle)) return i + 1;
  }
  throw new Error(`u23: "${needle}" is not in ${file}`);
};
/** From the line holding `needle` to the end of the method it opens. */
const endOf = (file, needle, close) => {
  const a = at(file, needle);
  const ls = linesOf(file);
  for (let i = a; i < ls.length; i++) if (ls[i] === (close || '    }')) return i + 1;
  throw new Error(`u23: no end after "${needle}" in ${file}`);
};
const span = (file, needle, close) => `${at(file, needle)}-${endOf(file, needle, close)}`;
const last = file => linesOf(file).length - 1;      // the closing brace of the class

// One side of a before/after pair: a method, a few lines around a line, or the end.
const method = (file, needle, upTo) => ({ file, from: at(file, needle),
  to: endOf(file, upTo || needle) });
const around = (file, needle, before, after) => ({ file,
  from: at(file, needle) - before, to: at(file, needle) + after });
const lines = (file, from, to) => ({ file, from, to });
const pair = (a, b, labels) => diffBench({
  broken: { stage: S, ...a, label: (labels || ['before', 'after'])[0], word: 'before' },
  fixed: { stage: S, ...b, label: (labels || ['before', 'after'])[1], word: 'after' },
});

const J = no => STEP(no, 'Journal.java');
const C = no => STEP(no, 'Cache.java');
const JOURNAL = 'repository/Journal.java';
const CACHE = 'services/Cache.java';
const BUILDER = 'services/CacheBuilder.java';
const LOOP = 'services/CommandLoop.java';
const ORACLE = 'lab/oracle/RandomOps.java';
const WRONG = 'lab/u23/wrong/InPlaceJournal.java';
const RESTARTS = at(ORACLE, 'private static void restarts(');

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

const figLost = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Two processes, one after the
 other. The first holds three entries in memory: a is 10, c is 3, t is short. It stops.
 The second starts with the same builder calls and holds nothing. Under both is the
 disk, and nothing was ever written to it.">${ARROW('la')}${SVG_G}
 <text x="30" y="24">the first process</text>
 ${box(30, 36, 280, 70)}
 <text x="46" y="62" ${MONO}>a=10   c=3   t=short</text>
 <text x="46" y="90" font-size="11">in memory: the map, the rule, the deadlines</text>
 <text x="410" y="24">the next process</text>
 ${box(410, 36, 280, 70)}
 <text x="426" y="62" ${MONO}>{}</text>
 <text x="426" y="90" font-size="11">same builder calls, nothing to start from</text>
 ${line(316, 70, 402, 70, 'la')}
 <text x="330" y="60" font-size="11">it stops</text>
 ${box(30, 146, 660, 50, 'stroke-dasharray="5 4"')}
 <text x="46" y="176">the disk: nothing was written, so nothing can be read back</text>
 </g></svg>`,
  caption: `Everything the store knows is in one process's memory. What is asked for:
the next process starts with what the last one had committed.`,
});

const figRecord = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="The anatomy of a record. A
 record is one line of the log. First a checksum of the rest of the line. Then one
 change: the letter S for set, the key packed, the value packed, and the tick the entry
 expires at. A delete is the letter D and the key. A record can hold several changes,
 with a tab between them, and one checksum over all of them.">${SVG_G}
 <text x="30" y="24">one change, one record (steps 2, 3 and 5)</text>
 ${box(30, 36, 100, 40)}<text x="42" y="61" ${MONO}>f06421a6</text>
 ${box(140, 36, 34, 40)}<text x="151" y="61" ${MONO}>S</text>
 ${box(184, 36, 60, 40)}<text x="200" y="61" ${MONO}>YQ</text>
 ${box(254, 36, 60, 40)}<text x="270" y="61" ${MONO}>MQ</text>
 ${box(324, 36, 220, 40)}<text x="336" y="61" ${MONO}>9223372036854775807</text>
 ${box(554, 36, 40, 40)}<text x="564" y="61" ${MONO}>\\n</text>
 <text x="30" y="96" font-size="11">checksum of</text>
 <text x="30" y="110" font-size="11">the rest (step 5)</text>
 <text x="140" y="96" font-size="11">set</text>
 <text x="184" y="96" font-size="11">key "a",</text>
 <text x="184" y="110" font-size="11">packed</text>
 <text x="254" y="96" font-size="11">value "1",</text>
 <text x="254" y="110" font-size="11">packed (step 3)</text>
 <text x="324" y="96" font-size="11">expires at this tick; the largest long: never</text>
 <text x="554" y="96" font-size="11">ends the</text>
 <text x="554" y="110" font-size="11">record</text>
 <text x="30" y="156">several changes, one record (step 7)</text>
 ${box(30, 168, 100, 40)}<text x="42" y="193" ${MONO}>b34c1540</text>
 ${box(140, 168, 130, 40)}<text x="152" y="193" ${MONO}>S YQ MTA ...</text>
 ${box(280, 168, 40, 40, 'stroke-dasharray="5 4"')}<text x="288" y="193" ${MONO}>tab</text>
 ${box(330, 168, 70, 40)}<text x="342" y="193" ${MONO}>D Yg</text>
 ${box(410, 168, 40, 40, 'stroke-dasharray="5 4"')}<text x="418" y="193" ${MONO}>tab</text>
 ${box(460, 168, 130, 40)}<text x="472" y="193" ${MONO}>S Yw Mw ...</text>
 ${box(600, 168, 40, 40)}<text x="610" y="193" ${MONO}>\\n</text>
 <text x="30" y="230" font-size="11">one checksum over the whole line: the commit is
 all there, or the line does not count</text>
 </g></svg>`,
  caption: `A record is one line. The pieces arrive one at a time over the next steps;
this is where each one sits.`,
});

const figPath = figure({
  svg: `<svg viewBox="0 0 720 210" role="img" aria-label="One write, in order, on a
 time line. The writer takes the cache's lock. It changes the map. It appends the
 record to the log and flushes it. It releases the lock. Only after that can another
 session take the lock and see the change. So the record is in the log before the
 change is visible to anyone else.">${ARROW('pa')}${SVG_G}
 ${line(30, 60, 700, 60, 'pa')}
 <text x="670" y="50">time</text>
 ${box(40, 76, 110, 48)}<text x="52" y="96">take the lock</text>
 ${box(170, 76, 130, 48)}<text x="182" y="96">change the map</text>
 <text x="182" y="114" font-size="11">write(node)</text>
 ${box(320, 76, 150, 48)}<text x="332" y="96">append the record</text>
 <text x="332" y="114" font-size="11">journal.set, flushed</text>
 ${box(490, 76, 110, 48)}<text x="502" y="96">release it</text>
 ${line(620, 150, 620, 66, 'pa')}
 <text x="440" y="170">another session can first see the change here</text>
 <text x="40" y="170" font-size="11">the lock is held from the first box to the
 last</text>
 <text x="40" y="196" font-size="11">a reader that arrives in between waits on the
 lock (run further down)</text>
 </g></svg>`,
  caption: `Where the journal sits in a write. The map changes first and the record
follows, but both are inside one hold of the lock, so nobody else sees the gap.`,
});

const figTorn = figure({
  svg: `<svg viewBox="0 0 720 200" role="img" aria-label="The log file as a row of
 records. Two whole records, each ending in a line break, and then half a record with
 no line break: the process died while writing it. Replay keeps a mark after the last
 whole record. Everything after the mark is cut off the file, so the next record
 starts on a line of its own.">${ARROW('ta')}${SVG_G}
 <text x="30" y="24">the log, as bytes</text>
 ${box(30, 40, 180, 44)}<text x="42" y="67" ${MONO}>record 1 \\n</text>
 ${box(210, 40, 180, 44)}<text x="222" y="67" ${MONO}>record 2 \\n</text>
 ${box(390, 40, 120, 44, 'stroke-dasharray="5 4"')}
 <text x="402" y="67" ${MONO}>half a rec</text>
 ${line(390, 150, 390, 90, 'ta')}
 <text x="300" y="170">good: the byte after the last whole record</text>
 <text x="530" y="60" font-size="11">no line break, or a checksum</text>
 <text x="530" y="76" font-size="11">that does not match</text>
 <text x="30" y="120" font-size="11">step 5: stop reading here</text>
 <text x="30" y="136" font-size="11">step 6: and cut the file back to it</text>
 </g></svg>`,
  caption: `A process can die between any two bytes. The checksum finds the half
record; the cut removes it.`,
});

const figSnap = figure({
  svg: `<svg viewBox="0 0 720 300" role="img" aria-label="SAVE in three moves, with
 what a new process would read if the old one died after each. Before: snapshot
 number 1 and log 1. Move one: the live entries are written to snapshot.tmp; a crash
 here leaves snapshot 1 and log 1, the old pair, whole. Move two: snapshot.tmp is
 renamed onto snapshot, in one step; from here the snapshot says number 2. Move three:
 log 1 is deleted and log 2 is opened; a crash before this still reads snapshot 2,
 which needs no log yet.">${ARROW('sa')}${SVG_G}
 <text x="30" y="24">before</text>
 ${box(30, 36, 130, 40)}<text x="42" y="61" ${MONO}>snapshot (1)</text>
 ${box(170, 36, 90, 40)}<text x="182" y="61" ${MONO}>log-1</text>
 <text x="300" y="61" font-size="11">a start reads snapshot 1, then log-1</text>
 <text x="30" y="106">1. write beside it</text>
 ${box(30, 118, 130, 40)}<text x="42" y="143" ${MONO}>snapshot (1)</text>
 ${box(170, 118, 90, 40)}<text x="182" y="143" ${MONO}>log-1</text>
 ${box(270, 118, 130, 40, 'stroke-dasharray="5 4"')}
 <text x="282" y="143" ${MONO}>snapshot.tmp</text>
 <text x="420" y="143" font-size="11">a crash here: the old pair is whole</text>
 <text x="30" y="188">2. rename, one step</text>
 ${box(30, 200, 130, 40)}<text x="42" y="225" ${MONO}>snapshot (2)</text>
 ${box(170, 200, 90, 40)}<text x="182" y="225" ${MONO}>log-1</text>
 <text x="300" y="225" font-size="11">a crash here: snapshot 2 names log-2; log-1
 is not read</text>
 <text x="30" y="268">3. delete log-1, open log-2</text>
 ${box(300, 250, 130, 40)}<text x="312" y="275" ${MONO}>snapshot (2)</text>
 ${box(440, 250, 90, 40)}<text x="452" y="275" ${MONO}>log-2</text>
 </g></svg>`,
  caption: `The snapshot appears under its name in one step. At every moment the
directory holds one snapshot that is whole, and it says which log follows it.`,
});

module.exports = {
  repMinutes: 40,
  lede: `You hold the store of unit twenty-two: sessions, transactions, undo. Stop the
process and all of it is gone. The briefs that ask for a key-value store go on to ask
that it survive a restart. Eight small steps put that on the same core. Every change
is appended to a file before anyone else can see it. A commit is one line of that file.
A line the process died in the middle of is found by its checksum and cut off. SAVE
writes everything live to a second file and starts the first one again. A new process
reads both back. Every step is a program that was run, every name arrives at the step
that needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'lost', kind: 'mechanism', covers: ['V14.01', 'K16'],
      short: 'Stop the process',
      question: 'What does unit twenty-two\'s store have after the process stops?',
      parts: [
        figLost,
        { part: 'step1', title: 'Step 1: the store as it stands',
          html:
          p(`Change nothing. Take the store of unit twenty-two, make three sets and`
            + ` commit one transaction of three changes. Then stop the process and`
            + ` start a new one with the same builder calls.`)
          + predict({ id: 'p-s1a',
            q: `The first process held three entries. How many does the next one`
              + ` hold, and where would it have got them from?`,
            keys: '0|zero|none|nothing',
            a: `None. The map, the eviction rule and the deadlines are objects in`
              + ` one process's memory. ${k('CacheBuilder')} takes no directory and no class`
              + ` writes a file, so there is nowhere to get them from.` })
          + predict({ id: 'p-s1b',
            q: `The transaction was committed before the stop. Does COMMIT make`
              + ` its three changes any safer than a plain set?`,
            keys: 'no',
            a: `No. COMMIT moves the writes from the session's layer into the`
              + ` same map, in the same memory. "Committed" has meant "visible to`
              + ` everyone" so far. It has not meant "kept".` })
          + predict({ id: 'p-s1c',
            q: `The simplest cure: write the whole store to a file after every`
              + ` set. What does one set cost then?`,
            keys: 'all|every|whole|n|size',
            a: `A pass over every entry, for every set. The cost of a write`
              + ` would grow with the size of the store. The next step writes`
              + ` only the change.` })
          + stepRun(1)
          + p(`${n('3', S, R('s1.txt'))} entries before, ${n('0', S, R('s1.txt'))}`
            + ` after. A store that keeps its contents across a restart is called`
            + ` ${t('durable store', 'durable')}. Two questions decide the design, and`
            + ` both are about the moment the process dies, which can be any moment:`
            + ` what must already be on disk, and can a new process always make sense`
            + ` of what it finds there?`)
          + check({
            q: `Unit eight put a store behind the cache, and wrote to it later, in`
              + ` batches. Why is that not the answer here?`,
            a: `That store is the system of record for a cache in front of it, and`
              + ` writing later means a window in which the newest writes are only in`
              + ` memory: ${c3('u32', 'behind', 'write-behind, and what it can lose')}.`
              + ` Here this object IS the store. A write that returned must be there`
              + ` after a restart, so it has to reach the disk before the call`
              + ` returns.` })
          + say(`Everything the store knows is in memory. After a restart it held`
            + ` ${n('0', S, R('s1.txt'))} of its ${n('3', S, R('s1.txt'))} entries.`
            + ` To survive, each change must be on disk before the call returns.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'log', kind: 'mechanism', covers: ['V14.01', 'F29', 'K16'],
      short: 'A file of changes',
      question: 'What is the least that can be written for each change, and read back?',
      parts: [
        figRecord,
        { part: 'step2', title: 'Step 2: one line per change, appended',
          html:
          p(`The cheapest thing to write for a change is the change itself, on the`
            + ` end of a file. Rewriting the whole store on every set would cost a`
            + ` pass over every entry. One line added to the end costs the length of`
            + ` the line. A file that is only ever added to at its end is a`
            + ` ${t('append-only log', 'log')}, one line of it is a`
            + ` ${t('log record', 'record')}, and reading it from the top to rebuild`
            + ` the state is ${t('replay')}.`)
          + p(`The store's keys and values are of any type, and a file holds text.`
            + ` So the first new type is the smallest: how a key or a value becomes`
            + ` text and comes back. It is an interface, with the one case every run`
            + ` here uses already in it:`)
          + fileBench({ stage: S, file: 'repository/Codec.java', notes: [
            { lines: `${at('repository/Codec.java', 'String encode(T value);')}-`
              + `${at('repository/Codec.java', 'T decode(String text);')}`,
              text: `Two methods, each the other backwards. The journal never asks`
                + ` what type a key is.` },
            { lines: span('repository/Codec.java', 'Codec<String> STRING', '    };'),
              text: `Text is already text. A caller with another type hands over`
                + ` its own two methods.` },
          ] })
          + flow(`Then the class that owns the file. This is its first version, in`
            + ` the lab. It has four things: write a set, write a delete, read them`
            + ` all back, close. Said before the code: writing a change costs the`
            + ` length of its line; reading back costs the length of the file.`)
          + fileBench({ stage: S, file: J(2), notes: [
            { lines: span(J(2), 'public void set(K key, V value, long expiresAt)'),
              text: `A set says three things: the key, the value, and the tick the`
                + ` entry expires at. Not how long it lives: the tick it ends.` },
            { lines: span(J(2), 'public void delete(K key)'),
              text: `A delete says one: this key is gone.` },
            { lines: span(J(2), 'private void append(String payload)'),
              text: `${k('flush')} hands the line to the operating system before`
                + ` the method returns. After that the line outlives this process.` },
            { lines: span(J(2), 'public List<Map.Entry<K, Write<V>>> replay()'),
              text: `Read first, then open the file for appending. It returns the`
                + ` changes as a list; what to do with them is the caller's.` },
            { lines: span(J(2), 'private void parse('),
              text: `A change comes back as the ${k('Write')} of unit twenty-one: a`
                + ` value and a deadline, or a delete.` },
          ] })
          + predict({ id: 'p-s2a',
            q: `Set a, set b, set t for ten ticks, delete b. A second process reads`
              + ` the file. What does it come to? And if it read the file twice?`,
            keys: 'a|t|same',
            a: `a and t; b was set and then deleted. Read twice, the same: each`
              + ` record says what a key IS, so saying it again changes nothing.` })
          + need(2, 'a value with a space')
          + p(`${n('4', S, R('s2.txt'))} changes came back. Each record is an`
            + ` ${t('absolute record', 'absolute statement')}: "a is one, for ever",`
            + ` "b is gone". That is why reading the file twice gives the same`
            + ` store. An operation that can be repeated with no further effect is`
            + ` ${t('idempotent')}; the section on earlier concerns runs it against`
            + ` the other kind of record.`) },
        { part: 'step3', title: 'Step 3: a key or a value cannot break the line',
          html:
          predict({ id: 'p-s2b',
            q: `Now set g to the value ${k('two words')}. The line is split on`
              + ` spaces when it is read back. What happens at the next start?`,
            keys: 'throw|fail|words|number|break',
            a: `The line has five fields, not four. The reader takes the fourth,`
              + ` ${k('words')}, for the deadline and cannot read it as a number. The`
              + ` store cannot start.` })
          + then(2, 'a value with a space')
          + p(`The format gives two characters a meaning: the space between fields`
            + ` and the line break that ends a record. A key or a value may hold`
            + ` either. So each is packed into letters that are neither, before it`
            + ` goes on the line. ${k('Base64')} does that. An empty text would pack to`
            + ` nothing and leave two spaces side by side, so it is written as one`
            + ` dash.`)
          + pair(method(J(2), 'public void set(K key', 'public void delete(K key)'),
            method(J(3), 'public void set(K key', 'public void delete(K key)'))
          + flow(`Reading unpacks what writing packed:`)
          + pair(method(J(2), 'private void parse('), method(J(3), 'private void parse('))
          + flow(`And the two small methods, at the end of the class:`)
          + pair(lines(J(2), last(J(2)), last(J(2))),
            lines(J(3), at(J(3), 'private static String pack'), last(J(3))))
          + predict({ id: 'p-s3a',
            q: `A key is ${k('a key')} and its value is ${k('S x y 5')}: a value`
              + ` made to look like a record. How many fields does its line have?`,
            keys: '4|four',
            a: `Four, like every line. The spaces inside the key and the value`
              + ` are packed away; the only spaces left are the journal's own.` })
          + stepRun(3)
          + p(`${n('5', S, R('s3.txt'))} sets, one of them made to look like a`
            + ` record, and each is one line of four fields. The dash for the empty`
            + ` value is on the third line.`)
          + check({
            q: `Why not put the value in quotes, or escape the space with a`
              + ` backslash?`,
            a: `Both work, and both need a reader that walks the line character by`
              + ` character and knows the escape rules. Packing keeps the reader at`
              + ` "split on spaces". What it gives up: the file cannot be read by`
              + ` eye, and a packed value is a third longer.` })
          + say(`Every change is one line added to the end of a file: set, key,`
            + ` value, the tick it expires at; or delete, key. Keys and values are`
            + ` packed so they cannot break the line. A new process reads the file`
            + ` from the top. ${n('5', S, R('s3.txt'))} awkward values came back as`
            + ` written.`, { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'wired', kind: 'mechanism', covers: ['V14.01', 'F27', 'K16'],
      short: 'Into the cache, under the lock',
      question: 'Where in the cache is a record written, and when?',
      parts: [
        figPath,
        { part: 'step4', title: 'Step 4: two lines in the cache, and a rebuild',
          html:
          p(`The journal works on its own. Now the cache has to call it. Every`
            + ` entry enters the map through one method, ${k('write')}, and leaves`
            + ` it through one, ${k('exit')}, the funnel of unit five. So there are`
            + ` exactly two places to put a call. First the cache needs somewhere`
            + ` to hold the journal:`)
          + pair(around(C(1), 'private long seq;', 1, 1), around(C(4), 'private long seq;', 1, 2))
          + flow(`The one write path gets three lines. They sit after the map has`
            + ` changed and before the method returns, and the whole method runs`
            + ` under the cache's lock.`)
          + pair(around(C(1), 'node.version = ++seq;', 2, 2),
            around(C(4), 'node.version = ++seq;', 2, 5))
          + flow(`The one way out gets one line. Not every exit is a delete, so it`
            + ` asks ${k('logged(cause)')}, which is below.`)
          + pair(around(C(1), 'tell(node, cause);', 2, 1), around(C(4), 'tell(node, cause);', 2, 2))
          + flow(`A new process must rebuild before anyone can use it. The`
            + ` constructor does it, if ${k('CacheBuilder')} was given a directory:`)
          + pair(around(C(1), 'this.policy = wrap(b.policy.get());', 1, 1),
            around(C(4), 'this.policy = wrap(b.policy.get());', 1, 2))
          + flow(`And the two methods those lines call. Said before the code:`
            + ` ${k('logged')} is constant time; ${k('recover')} is one cache write`
            + ` per record in the file.`)
          + pair(lines(C(1), last(C(1)), last(C(1))),
            lines(C(4), at(C(4), '// ---- surviving a restart ----'), last(C(4))))
          + p(`Three things in ${k('recover')} are worth a sentence each. A record`
            + ` whose deadline has passed is treated as a delete, with the test`
            + ` ${k('applyAll')} already uses. The field ${k('journal')} is set only`
            + ` after the loop, so the writes that rebuild the store are not logged`
            + ` a second time. And the two queues are emptied: a rebuild tells no`
            + ` listener and queues nothing for the store behind, because nothing`
            + ` new happened.`)
          + p(`${k('logged')} names the exits that are the client's doing: a`
            + ` remove, a clear, and an entry taken along with one it depended on.`
            + ` An expiry is not logged, because the record of the set already`
            + ` carries the deadline. A replaced value is not, because the set that`
            + ` replaced it is. An eviction is not: it is the cache making room,`
            + ` not the client changing its data, and the store of these three`
            + ` units is built with no capacity.`)
          + flow(`${k('close')} closes the file, and ${k('CacheBuilder')} gets its switch.`
            + ` With no directory given, ${k('journalDir')} is null, ${k('journal')}`
            + ` stays null, and every line above is skipped: the neutral default.`)
          + pair(method(C(1), 'public void close()'), method(C(4), 'public void close()'))
          + pair(lines(STEP(1, 'CacheBuilder.java'),
            at(STEP(1, 'CacheBuilder.java'), '* A configuration that cannot mean anything') - 1,
            at(STEP(1, 'CacheBuilder.java'), '* A configuration that cannot mean anything') - 1),
          lines(STEP(4, 'CacheBuilder.java'),
            at(STEP(4, 'CacheBuilder.java'), '* Keep a log and snapshots') - 1,
            at(STEP(4, 'CacheBuilder.java'), '* A configuration that cannot mean anything') - 1))
          + predict({ id: 'p-s4a',
            q: `The three sets and the transaction of three changes from step 1`
              + ` again. How many records are in the log?`,
            keys: '6|six',
            a: `Six: one per change. The transaction's three changes are three`
              + ` records, written at COMMIT, because that is when they pass`
              + ` through ${k('write')} and ${k('exit')}. Hold on to that; step 7`
              + ` comes back to it.` })
          + predict({ id: 'p-s4b',
            q: `Ten ticks pass and t expires in the running process. Does that add`
              + ` a record? And does a process started after it get t back?`,
            keys: 'no',
            a: `No, and no. The record of the set says "until tick ten". The new`
              + ` process reads it, sees the tick has passed, and skips it.` })
          + predict({ id: 'p-s4c',
            q: `The new process rebuilds by sending each record through`
              + ` ${k('write')}, which has the journal call in it. Does the rebuild`
              + ` append the records a second time?`,
            keys: 'no',
            a: `No. ${k('journal')} is still null while ${k('recover')} runs its`
              + ` loop; it is set on the line after. The log has the same number`
              + ` of records after the rebuild as before.` })
          + stepRun(4)
          + p(`${n('6', S, R('s4.txt'))} records, and the store that came back is`
            + ` the one that died. Appending the record before the change can be`
            + ` seen is the idea behind a ${t('write-ahead log')}: the log is ahead`
            + ` of every reader. Here the map changes a few lines before the`
            + ` record is appended, but both happen inside one hold of the lock,`
            + ` and nobody else can look until it is released.`)
          + check({
            q: `Why is the journal call inside ${k('write')}, under the lock, and`
              + ` not after the lock is released, where unit five put the`
              + ` listener?`,
            a: `The listener is the caller's code, and it may be slow or may call`
              + ` back in, so it runs after the lock. The journal is the store's`
              + ` own, and two things depend on it being inside. Another session`
              + ` must not see a change whose record is not yet on disk. And two`
              + ` writes to one key must reach the file in the order they reached`
              + ` the map; the lock is what orders them. The cost is that every`
              + ` write holds the lock for one flush.` })
          + say(`The cache has one way in and one way out, so the journal is two`
            + ` calls, both under the lock. A change is in the log before another`
            + ` session can see it. A new process replays the file through the`
            + ` same write path. ${n('6', S, R('s4.txt'))} changes made`
            + ` ${n('6', S, R('s4.txt'))} records and rebuilt the same store.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'torn', kind: 'mechanism', covers: ['F28', 'V14.01', 'K16'],
      short: 'Half a record',
      question: 'What if the process dies in the middle of writing a record?',
      parts: [
        p(`A process does not die between records. It dies between any two`
          + ` bytes, so the last line of the file may be half a line: a`
          + ` ${t('torn write', 'torn record')}. The tool against it is a`
          + ` ${t('checksum')}: a small number worked out from every byte of a`
          + ` line and written in front of it. Change or drop a byte and the`
          + ` number no longer matches.`),
        figTorn,
        { part: 'step5', title: 'Step 5: a checksum in front of every record',
          html:
          p(`Step 4's code is run against two tears. In the first the process dies inside the value. In the`
            + ` second only the last digit and the line break are missing.`)
          + predict({ id: 'p-s5a',
            q: `At tick five, t is set for a hundred ticks: its record ends in`
              + ` ${n('105', S, R('s5.txt'))}.`
              + ` The process dies two bytes early. What does step 4's code make of`
              + ` the line?`,
            keys: '10|wrong|deadline|early',
            a: `A whole, valid record with the deadline ${n('10', S, R('s5.txt'))}.`
              + ` Nothing looks wrong.`
              + ` The entry comes back and expires ninety-five ticks early. The tear`
              + ` inside the value is the kinder one: it throws.` })
          + need(5, 'with this step')
          + p(`Without a checksum, one tear stopped the start and the other was`
            + ` read as tick ${n('10', S, R('s5.txt'))} where the set had said`
            + ` ${n('105', S, R('s5.txt'))}. The reader cannot tell half a record`
            + ` from a whole one by looking at it. So the writer says what the`
            + ` whole one was: it puts a checksum of the line in front of`
            + ` the line.`)
          + pair(method(J(3), 'private void append('), method(J(5), 'private void append('))
          + flow(`Reading checks each line, and stops at the first that fails:`)
          + pair(method(J(3), 'public List<Map.Entry<K, Write<V>>> replay()'),
            method(J(5), 'public List<Map.Entry<K, Write<V>>> replay()'))
          + flow(`The three methods behind those two lines. ${k('CRC32')} is the`
            + ` JDK's; each call costs the length of the line.`)
          + pair(lines(J(3), at(J(3), 'private static String pack') - 1,
            at(J(3), 'private static String pack') - 1),
          lines(J(5), at(J(5), 'private static String line'),
            endOf(J(5), 'private static long checksum')))
          + predict({ id: 'p-s5b',
            q: `The same two tears against the new code. What does the next`
              + ` start hold in each case?`,
            keys: 'a|only a|one',
            a: `Only a, both times. The torn line fails its checksum and is not`
              + ` read, whether it would have thrown or would have passed for a`
              + ` record.` })
          + then(5, 'with this step')
          + check({
            q: `Replay stops at the first bad line. Why not skip it and carry on`
              + ` with the lines after it?`,
            a: `In a file that is only appended to, a torn line can only be the`
              + ` last one: there was no process left to write another. A bad line`
              + ` with good ones after it is not a torn write; it is damage in the`
              + ` middle, and applying the records after a hole would rebuild a`
              + ` store that never existed. Stopping is the safe reading of both.` }) },
        { part: 'step6', title: 'Step 6: cut the half record off',
          html:
          p(`Step 5 leaves the half record in the file. The new process opens the`
            + ` file to append, and its first record goes where the old one`
            + ` stopped.`)
          + predict({ id: 'p-s6a',
            q: `After the restart, f is set. The call returns normally and f is in`
              + ` memory. Is f there after the NEXT restart?`,
            keys: 'no|lost|gone',
            a: `No. Its record was written on the end of the torn half, on the`
              + ` same line. That line fails its checksum, replay stops there, and`
              + ` f is lost: a write that returned, lost with no error. Every write`
              + ` after it would be lost too.` })
          + need(6, 'with this step')
          + p(`The fix is to remove what was not a record. Replay reads the file`
            + ` as bytes, keeps the position after the last whole record, and cuts`
            + ` the file back to it before opening it for appending. A line counts`
            + ` only if it ends in a line break and its checksum matches.`)
          + pair(method(J(5), 'public List<Map.Entry<K, Write<V>>> replay()'),
            method(J(6), 'public List<Map.Entry<K, Write<V>>> replay()'))
          + predict({ id: 'p-s6b',
            q: `With the cut in place: how many lines does the log have after`
              + ` the restart, and after f is set?`,
            keys: '1|one|2|two',
            a: `One, then two. The half record is gone from the file, and f's`
              + ` record starts on a line of its own.` })
          + then(6, 'with this step')
          + say(`Every record starts with a checksum of itself. Replay stops at`
            + ` the first line that fails, and cuts the file back to the last`
            + ` whole record, so the next record starts on its own line. Without`
            + ` the checksum a torn deadline of ${n('105', S, R('s5.txt'))} was`
            + ` read as ${n('10', S, R('s5.txt'))}.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'onerecord', kind: 'mechanism', covers: ['F27', 'V14.01', 'K16'],
      short: 'A commit is one record',
      nofig: 'the record of several changes is the lower half of the drawing in'
        + ' the section on the file of changes',
      question: 'What does a restart do to a commit that was half logged?',
      parts: [
        { part: 'step7', title: 'Step 7: begin and end around a write-set',
          html:
          p(`Unit twenty-one made a commit all or nothing in memory:`
            + ` ${k('applyAll')} applies the whole write-set under one hold of the`
            + ` lock. On disk it is still three records, as step 4 counted. A`
            + ` process can die between the second and the third.`)
          + predict({ id: 'p-s7a',
            q: `A commit sets a to ten, deletes b and sets c. The process dies`
              + ` with two of the three records on disk. What does the next`
              + ` process hold?`,
            keys: 'half|a=10|two',
            a: `a is ten and b is gone, and there is no c. Two thirds of a`
              + ` transaction. All-or-nothing held in memory and failed across the`
              + ` restart.` })
          + need(7, 'with this step')
          + p(`As ${n('3', S, R('s7.txt'))} records the commit came back as two of`
            + ` its changes. The checksum already makes ONE line all or nothing.`
            + ` So the commit becomes one line. The journal gets a way to say`
            + ` "what follows is one record":`)
          + pair(around(J(6), 'private BufferedWriter out;', 0, 0),
            around(J(7), 'private BufferedWriter out;', 0, 1))
          + pair(lines(J(6), at(J(6), 'public void set(K key'), endOf(J(6), 'public void delete(K key)')),
            lines(J(7), at(J(7), '/** One record for everything'), endOf(J(7), 'private void add(')))
          + flow(`With no record open, ${k('add')} appends at once, as before. With`
            + ` one open it collects, a tab between changes, and ${k('end')} writes`
            + ` the line. An ${k('end')} with nothing collected writes nothing.`
            + ` Reading splits a line on tabs first:`)
          + pair(method(J(6), 'private void parse('), method(J(7), 'private void parse('))
          + flow(`In the cache the frame goes around the loop of ${k('applyAll')}.`
            + ` It opens after the version check, so a refused commit writes`
            + ` nothing. The lines between are the same lines one level deeper,`
            + ` which is why so many are marked.`)
          + pair(method(C(6), 'public WriteLayer<K, V> applyAll('),
            method(C(7), 'public WriteLayer<K, V> applyAll('))
          + flow(`${k('clear')} is the other operation that is many exits and one`
            + ` intent, so it gets the same frame:`)
          + pair(method(C(6), 'public void clear()'), method(C(7), 'public void clear()'))
          + predict({ id: 'p-s7b',
            q: `The commit is now one line. The process dies two thirds of the`
              + ` way into it. What does the next process hold?`,
            keys: 'none|before|a=1|nothing|1',
            a: `The store as it was before the commit: a is one and b is two.`
              + ` The line fails its checksum, so none of its three changes is`
              + ` read.` })
          + predict({ id: 'p-s7c',
            q: `While the transaction is open, before COMMIT, how many records`
              + ` has it written?`,
            keys: '0|none|zero|no',
            a: `None. Its changes wait in the session's layer, and the journal`
              + ` is called only from the cache.` })
          + then(7, 'with this step')
          + check({
            q: `Why is ${k('journal.end()')} in a ${k('finally')}?`,
            a: `${k('applyAll')} can still throw half way: a bounded cache may`
              + ` refuse one write of the set (unit twenty-one ran it). The writes`
              + ` before it are already in the map. ${k('finally')} makes sure the`
              + ` record of exactly those is written, so the log says what memory`
              + ` holds, and the open record is closed for the next writer.` })
          + say(`A transaction is one record: one line, one checksum. After a`
            + ` crash it is in the log whole or it is not there. As`
            + ` ${n('3', S, R('s7.txt'))} records a commit came back as two of its`
            + ` three changes; as one record it came back as none.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'snapshot', kind: 'mechanism', covers: ['V14.01', 'K16'],
      short: 'A snapshot, and a new log',
      question: 'The log only grows. What bounds it, and what if SAVE itself is interrupted?',
      parts: [
        p(`A log holds every change ever made, and a start reads all of it. The`
          + ` cure is a second file: every live entry, written out whole. That`
          + ` file is a ${t('snapshot')}.`),
        figSnap,
        { part: 'step8', title: 'Step 8: SAVE',
          html:
          predict({ id: 'p-s8a',
            q: `Three keys, each written a hundred times. How many records does`
              + ` the next start read, to rebuild how many entries?`,
            keys: '300|three hundred',
            a: `Three hundred records, for three entries. The log remembers`
              + ` every value a key ever had; a start needs only the last.` })
          + need(8, 'with the stage')
          + p(`${n('300', S, R('s8.txt'))} records to rebuild`
            + ` ${n('3', S, R('s8.txt'))} entries. What a start needs is the`
            + ` state, not the history. So now and then the store writes every`
            + ` live entry to the snapshot, and starts the`
            + ` log again from empty. A start reads the snapshot, then the log`
            + ` after it.`)
          + p(`From here the code is the stage's own. The journal learns which`
            + ` log goes with which snapshot: they share a number.`)
          + pair(lines(J(7), at(J(7), 'private final Codec<V> values;'),
            at(J(7), 'private StringBuilder record;')),
          lines(JOURNAL, at(JOURNAL, 'private final Codec<V> values;'),
            at(JOURNAL, 'private StringBuilder record;')))
          + flow(`Replay reads the snapshot first. Its first line is the number;`
            + ` every other line is a record like any in the log. A snapshot line`
            + ` that fails its checksum is not a torn tail to cut. It is damage,`
            + ` and the start is refused.`)
          + pair(method(J(7), 'public List<Map.Entry<K, Write<V>>> replay()'),
            method(JOURNAL, 'public List<Map.Entry<K, Write<V>>> replay()'))
          + flow(`Writing it. Said before the code: one line per live entry, so`
            + ` it costs a pass over the store.`)
          + pair(lines(J(7), at(J(7), 'public void close()') - 2, at(J(7), 'public void close()') - 2),
            lines(JOURNAL, at(JOURNAL, '* Write every live entry as the new snapshot') - 1,
              endOf(JOURNAL, 'public void snapshot(')))
          + pair(lines(J(7), at(J(7), 'private void parse(') - 1, at(J(7), 'private void parse(') - 1),
            lines(JOURNAL, at(JOURNAL, 'public Path log()'), endOf(JOURNAL, 'private Path log(long generation)')))
          + flow(`The cache's side is one method. It collects the live entries`
            + ` and hands them over, all under the lock, so no write can fall`
            + ` between the snapshot and the log that follows it.`)
          + pair(lines(C(7), at(C(7), 'public CacheStats stats()') - 1, at(C(7), 'public CacheStats stats()') - 1),
            lines(CACHE, at(CACHE, '* SAVE: write every live entry') - 1, endOf(CACHE, 'public void save()')))
          + flow(`And the command line gets its word, one line in the table of`
            + ` handlers that unit thirteen built:`)
          + pair(around(STEP(7, 'CommandLoop.java'), 'handlers.put("REDO"', 1, 1),
            around(LOOP, 'handlers.put("REDO"', 1, 2))
          + predict({ id: 'p-s8b',
            q: `The same three hundred sets, then SAVE, then one set and one`
              + ` delete. What does the next start read?`,
            keys: '3|three|2|two|snapshot',
            a: `The three entries of the snapshot, then the two records written`
              + ` after it. The three hundred went with the old log.` })
          + then(8, 'with the stage')
          + p(`After SAVE the same store is ${n('3', S, R('s8.txt'))} entries in`
            + ` the snapshot and the ${n('2', S, R('s8.txt'))} records written`
            + ` since.`) },
        { part: 'wrong', title: 'The snapshot written onto the old one',
          html:
          p(`${k('snapshot')} writes to ${k('snapshot.tmp')} and then renames.`
            + ` The plainer version opens ${k('snapshot')} itself and writes the`
            + ` entries into it. It is a few lines shorter, and it is the first`
            + ` thing that comes to mind.`)
          + pair(method(WRONG, 'public void snapshot('), method(JOURNAL, 'public void snapshot('),
            ['written in place', 'the stage'])
          + predict({ id: 'p-wrong',
            q: `A snapshot of four entries is being written in place, and the`
              + ` process dies after two. What does the next start find, and does`
              + ` it know anything is wrong?`,
            keys: '2|two|half|no',
            a: `Opening the file to write emptied it. It now holds a new number`
              + ` and two entries, each with a good checksum. The start reads two`
              + ` entries, looks for the log of the new number, finds none, and`
              + ` reports nothing. Two entries are gone, and so is everything`
              + ` the old log held.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u23/drivers/WrongRun.java' })
          + p(`A rename replaces the name in one step: the directory holds the`
            + ` old file or the new one under that name, never part of each. That`
            + ` is an ${t('atomic rename')}. The half-written file is only ever`
            + ` ${k('snapshot.tmp')}, which no start reads. Whether a rename is`
            + ` one step is a promise of the file system, asked for here with`
            + ` ${k('ATOMIC_MOVE')}; this run kills a process, not a machine, and`
            + ` does not test that promise.`)
          + check({
            q: `SAVE holds the cache's lock while it writes every entry to disk.`
              + ` What does that cost, and who pays?`,
            a: `Every reader and writer waits for the whole snapshot: a pass`
              + ` over the store plus the disk. For a small store that is nothing;`
              + ` for a large one it is the store standing still. The fifteen`
              + ` minute rep at the end of this page is the fix: copy under the`
              + ` lock, write outside it.` })
          + say(`SAVE writes every live entry to a file beside the old snapshot,`
            + ` renames it into place in one step, and starts a new log with the`
            + ` same number. Written in place, a snapshot that died half way left`
            + ` ${n('2', S, R('wrong.txt'))} of ${n('4', S, R('wrong.txt'))}`
            + ` entries and said nothing.`,
          { from: 'measured', stage: S, run: R('wrong.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'walk', kind: 'mechanism', covers: ['K16', 'V14.01', 'F28'],
      short: 'Thirteen operations, memory and disk',
      nofig: 'the stepper is the drawing: memory above, the directory below, one'
        + ' operation at a time',
      question: 'After each operation, what is in memory and what is on disk?',
      parts: [
        p(`The finished store through thirteen operations. The boxes are what the`
          + ` running process holds. Under them is the directory, each record put`
          + ` into words. Answer before each step that asks.`),
        stepper({
          id: 'st-durable',
          caption: 'One store, three deaths: a plain one, one after a deadline, one in the middle of a record.',
          tracks: [
            { label: 'the stage', stage: S, rec: R('trace.json'),
              by: 'lab/u23/drivers/Trace.java' },
          ],
          predicts: {
            4: { about: 'BEGIN, SET a 10, DEL b, SET c 3', keys: 'none|no|0|nothing',
              q: 'A transaction is opened and three changes are made in it. How'
                + ' many records does that add to the log?',
              a: 'None. The changes wait in the session. Nothing passes through'
                + ' the cache until COMMIT.' },
            5: { about: 'COMMIT', keys: '1|one',
              q: 'COMMIT. How many records now, and what does the new one say?',
              a: 'One more: a is 10, b is gone, c is 3, on one line.' },
            7: { about: '10 ticks pass; the process dies; a new one starts',
              keys: 'no|skip|not',
              q: 'Ten ticks pass with the process down. Is t in the rebuilt'
                + ' store? Is its record still in the log?',
              a: 'Not in the store: replay reads the record and skips it. The'
                + ' record stays in the log until the next SAVE.' },
            8: { about: 'SAVE', keys: 'empty|0|snapshot|two',
              q: 'SAVE. What is in the snapshot, and what is in the log?',
              a: 'The two live entries are in the snapshot. The log is a new,'
                + ' empty file with the next number; the record of t went with'
                + ' the old one.' },
            11: { about: 'a new process starts', keys: 'd|no e|cut|a, c, d',
              q: 'The process died half way into e\'s record. Which keys does'
                + ' the new process hold, and what happens to the half record?',
              a: 'a, c and d: the snapshot, then the one whole record. The half'
                + ' fails its checksum and is cut off the file.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u23/drivers/Trace.java' }),
        table(['the process dies', 'what is on disk', 'what the next start does'], [
          ['between two operations', 'whole records only', 'replays all of them'],
          ['in the middle of a record', 'whole records, then half a line',
            'replays the whole ones, cuts the half off'],
          ['in the middle of SAVE, before the rename',
            'the old snapshot, its log, and a part-written snapshot.tmp',
            'reads the old pair; the next SAVE writes over the tmp'],
          ['in SAVE, after the rename', 'the new snapshot; maybe the old log too',
            'reads the new snapshot; it names the new log, so the old one is not read'],
        ]),
        check({
          q: `In the recording, t's record stays in the log after t has expired,`
            + ` until SAVE. Is that a leak?`,
          a: `It is the cost of a log: it holds history, and history is only`
            + ` dropped by a snapshot. A store that is never saved replays every`
            + ` expired entry at every start, and skips each one. SAVE is what`
            + ` bounds both the file and the start.` }),
        say(`A start reads the snapshot, then every whole record of the log that`
          + ` follows it, and cuts off a torn tail. Over`
          + ` ${n('13', S, R('trace.txt'))} recorded operations the store died`
          + ` three times and came back each time with what had been committed.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'result', kind: 'result', covers: ['K16', 'V14.01', 'F27', 'F28', 'F29'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 8 is the product. In the folders a reviewer expects it is two new`
          + ` files in ${k('repository/')}, one new entry file, and added lines in`
          + ` ${k('Cache')}, ${k('CacheBuilder')}, ${k('CommandLoop')} and`
          + ` ${k('Main')}. Typed in this order: the codec, the journal, the`
          + ` cache, its builder class, the command line, the entry files. Nothing an`
          + ` earlier unit shipped changed its name, its type or its signature.`),
        defend({
          lead: ` Eight things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why a change is appended to a log instead of the store being`
              + ` rewritten.`,
            `Why a record says what a key IS, with an absolute deadline, and what`
              + ` that buys at replay.`,
            `Why the journal is called inside ${k('write')} and ${k('exit')},`
              + ` under the lock.`,
            `Why every record carries a checksum, and why replay stops at the`
              + ` first that fails.`,
            `Why the torn half is cut off the file and not just skipped.`,
            `Why a commit is one record.`,
            `Why the snapshot is written beside the old one and renamed.`,
            `Why expiry and eviction write no record.`,
          ],
        }),
        fileBench({ stage: S, file: 'repository/Codec.java', notes: [] }),
        flow(`The journal, whole. Its costs, said before the code: ${k('set')},`
          + ` ${k('delete')} and ${k('end')} cost the length of one record;`
          + ` ${k('replay')} costs the length of the snapshot and the log;`
          + ` ${k('snapshot')} costs one line per live entry.`),
        fileBench({ stage: S, file: JOURNAL, notes: [
          { lines: `${at(JOURNAL, '* Not thread-safe')}-${at(JOURNAL, 'order of records the order of commits.')}`,
            text: `It has no lock of its own, on purpose. The cache's lock is the`
              + ` one lock, and it is also what puts the records in order.` },
          { lines: span(JOURNAL, 'public void end()'),
            text: `An empty record writes nothing: a commit with no changes, or`
              + ` a clear of an empty store.` },
          { lines: span(JOURNAL, 'private void append(String payload)'),
            text: `One ${k('flush')} per record. It reaches the operating system,`
              + ` which is enough to outlive the process. Nothing here forces the`
              + ` disk, so a power cut is a larger promise than this class makes.` },
          { lines: `${at(JOURNAL, 'byte[] bytes = Files.readAllBytes(log);')}-`
            + `${at(JOURNAL, 'channel.truncate(good);') + 2}`,
            text: `${k('good')} moves only past a line that ended in a line break`
              + ` and passed its checksum. Whatever is after it is cut.` },
          { lines: span(JOURNAL, 'public void snapshot('),
            text: `Written beside, renamed, then the old log deleted and the new`
              + ` one opened. The number is raised only after the rename.` },
          { lines: span(JOURNAL, 'private static String checked('),
            text: `Null means "not a record". The log stops there; the snapshot`
              + ` refuses to load.` },
        ] }),
        flow(`The cache. Every marked line is one of the steps above; nothing`
          + ` else in the file moved.`),
        fileBench({ stage: S, file: CACHE, notes: [
          { lines: String(at(CACHE, 'private Journal<K, V> journal;')),
            text: `Null unless a directory was given. Every use below`
              + ` asks first.` },
          { lines: String(at(CACHE, 'if (b.journalDir != null) recover(b);')),
            text: `Before the sweeper starts and before the constructor returns:`
              + ` nobody can reach a store that is half rebuilt.` },
          { lines: `${at(CACHE, 'if (journal != null && !node.absent) {')}-`
            + `${at(CACHE, 'if (journal != null && !node.absent) {') + 2}`,
            text: `The one write path. ${k('node.expiresAt')} is the absolute`
              + ` tick, worked out when the node was made.` },
          { lines: String(at(CACHE, 'if (journal != null && logged(cause)) journal.delete(node.key);')),
            text: `The one way out. A dependent taken along is logged by the`
              + ` recursive call two lines down.` },
          { lines: span(CACHE, 'private void recover('),
            text: `Replay goes through ${k('write')} and ${k('erase')}, so every`
              + ` earlier concern holds for a rebuilt entry too.` },
          { lines: span(CACHE, 'public void save()'),
            text: `One hold of the lock for the copy and the writing. Simple, and`
              + ` it stops the store for as long as the disk takes.` },
        ] }),
        flow(`${k('CacheBuilder')} holds the three settings until ${k('build')}:`),
        fileBench({ stage: S, file: BUILDER, notes: [
          { lines: span(BUILDER, 'public CacheBuilder<K, V> durable('),
            text: `The switch. Not calling it is the neutral default.` },
        ] }),
        flow(`The command line, with its one new row:`),
        fileBench({ stage: S, file: LOOP, notes: [
          { lines: String(at(LOOP, 'handlers.put("SAVE"')),
            text: `One more row in the table of commands. ${k('done')} turns a`
              + ` refusal into an error line.` },
        ] }),
        flow(`The concern's own entry file, and what it printed:`),
        fileBench({ stage: S, file: 'DurableMain.java', notes: [
          { lines: span('DurableMain.java', 'private static Cache<String, String> open('),
            text: `"A new process" in every run on this page is this: a new cache`
              + ` built on the same directory, with the old one never closed.` },
        ] }),
        flow(`It prints this. The last line is the lab's check that it ran to`
          + ` its end:`),
        run({ stage: S, file: R('durable.txt'), by: 'DurableMain.java' }),
        flow(`${k('Main')} gains a requirement and a ledger line, and nothing in`
          + ` its demo:`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: `${at('Main.java', '20. The contents survive a restart')}`,
            text: `The requirement, numbered.` },
          { lines: `${at('Main.java', 'Journal          16')}`,
            text: `The ledger line, with the stage that added it.` },
        ] }),
        flow(`So it prints what it printed in unit one:`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        decisions({
          title: 'What this code decided',
          rows: [
            ['When is a change on disk?', 'before the call returns, and before'
              + ' another session can see it', `${k('x-visible.txt')}, below`],
            ['What does a record say?', 'what the key is, and the tick it ends',
              `${k('s2.txt')}, ${k('x-ttl.txt')}`],
            ['What is a commit on disk?', 'one record', `${k('s7.txt')}`],
            ['What is done with a torn tail?', 'it is cut off at the next start',
              `${k('s6.txt')}`],
            ['What is done with a damaged snapshot?', 'the start is refused',
              `${k('Journal.replay')}; not run here`],
            ['Does SAVE stop the store?', 'yes, for the whole snapshot',
              `${k('absorb-before.txt')}, in the last section`],
            ['Is the undo history kept?', 'no: only the store\'s contents',
              `${k('x-undo.txt')}`],
          ],
          where: `How these are asked for in a round is the business of the round`
            + ` units; here they are the values the code holds.`,
        }),
        p(`And the files this stage did not touch. Durability reached no eviction`
          + ` rule, no expiry rule, not ${k('Session')}, and none of the earlier`
          + ` entry files:`),
        pointedAt(S, Object.entries(src.readDiff(S).files)
          .filter(([, rec]) => rec.status !== 'new' && rec.status !== 'changed')
          .map(([file]) => ({ file, why: 'as unit twenty-two left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'against', kind: 'result', covers: ['F27', 'F28', 'F29', 'V14.01'],
      short: 'Against every earlier concern',
      nofig: 'eight recordings, each forced by one program and each with its own'
        + ' question; the write path they test is drawn in step 4',
      question: 'What happens when the log meets transactions, expiry, threads and undo?',
      parts: [
        p(`Each earlier concern is still on, and the log has to hold all of them.`
          + ` Eight meetings, each forced by one run of one program. None is`
          + ` timed: they count records, or compare a rebuilt store with the one`
          + ` that died.`),
        { part: 'x-txn', title: 'Transactions: one record, or none',
          html:
          predict({ id: 'p-x1',
            q: `How many records does each of these write: an open transaction,`
              + ` a ROLLBACK, a COMMIT with nothing in it, a COMMIT refused for a`
              + ` conflict?`,
            keys: '0|none|zero',
            a: `None, four times. Nothing reaches the cache before COMMIT; an`
              + ` empty record is not written; and the frame opens after the`
              + ` version check, so a refused commit never opens one.` })
          + X('txn')
          + p(`The commit was ${n('1', S, R('x-txn.txt'))} record. So was the`
            + ` ${k('clear')}: two exits, one line.`) },
        { part: 'x-ttl', title: 'Expiry: the record carries the tick, not the length',
          html:
          predict({ id: 'p-x2',
            q: `t is set for ten ticks at tick zero. The process is down from`
              + ` then until tick four. When does t expire in the new process?`,
            keys: '10|ten',
            a: `At tick ten. The record says "until tick ten", and the time the`
              + ` process was down counts. Had the record said "for ten ticks",`
              + ` every restart would have given the entry a new life.` })
          + X('ttl')
          + p(`Gone at tick ${n('10', S, R('x-ttl.txt'))}, as the set asked. This`
            + ` is the reason unit twenty-one turned a time to live into a`
            + ` deadline at the SET: a deadline means the same thing whenever it`
            + ` is read. The claim about "for ten ticks" is reasoning; no run`
            + ` here builds that version.`) },
        { part: 'x-threads', title: 'Threads: the order of records is the order of writes',
          html: X('threads')
          + p(`${n('1000', S, R('x-threads.txt'))} records from four threads and`
            + ` no line is two records run together, because one thread at a time`
            + ` holds the lock while it appends. The last record of each key is`
            + ` the value the key holds in memory: the file and the map saw the`
            + ` writes in the same order. Which thread wrote last differs from`
            + ` run to run; that the three lines agree does not.`) },
        { part: 'x-undo', title: 'Undo: logged like any change',
          html:
          predict({ id: 'p-x3',
            q: `Set f, set f again, delete f, then undo twice. How many records`
              + ` in all? And after a restart, can a session undo anything?`,
            keys: '5|five|no',
            a: `Five. An undo is a write through the same path, so it is a`
              + ` record like any other. After a restart there is nothing to`
              + ` undo: the piles live in the session, and the session died.` })
          + X('undo')
          + p(`The log holds what the store IS, not how a client got there.`
            + ` Keeping undo across a restart would mean logging each session's`
            + ` commands. That is another feature, and this stage does not build it.`) },
        { part: 'x-crash', title: 'A crash at every byte of a commit',
          html: X('crash')
          + p(`${n('72', S, R('x-crash.txt'))} runs: the commit's record with`
            + ` none of its bytes on disk, then one, then two, up to all of`
            + ` them. ${n('71', S, R('x-crash.txt'))} came back as the store`
            + ` before the commit and one as the store after. The one is the run`
            + ` with every byte written, line break included. There is no third`
            + ` outcome.`) },
        { part: 'x-twice', title: 'Replayed twice',
          html:
          predict({ id: 'p-x4',
            q: `Every record of the log is copied onto the end of the log, so`
              + ` each is replayed twice. What does the store come to?`,
            keys: 'same|equal|identical',
            a: `The same store. The second pass says again what each key is,`
              + ` in the same order, and ends where the first did.` })
          + X('twice')
          + p(`The last line of the run is the other kind of record. Three that`
            + ` say "add five", replayed twice, come to`
            + ` ${n('30', S, R('x-twice.txt'))}; three that say what the value`
            + ` is come to ${n('15', S, R('x-twice.txt'))}. If this store ever`
            + ` gets a counter, its record must hold the result, not the step.`) },
        { part: 'x-visible', title: 'Nobody sees a change before its record',
          html: X('visible')
          + p(`A second thread asked for the key while the journal was building`
            + ` the record. It was parked on the lock, which is a state the JVM`
            + ` reports and not a time anyone measured. When it got its answer`
            + ` the record was already in the file.`) },
        { part: 'x-limit', title: 'The soft spot: a write of the record that fails',
          html: X('limit')
          + p(`This is where the design is weak, and it is better said by you`
            + ` than found by the person asking. ${k('write')} changes the map`
            + ` and then appends the record. If the append throws and the`
            + ` process lives, the change is in memory and not in the log. A`
            + ` crash cannot cause this; a full disk can. The fix is to make the`
            + ` record first and change the map after it, or to stop the store`
            + ` on the first failed append. Neither is in this stage.`) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'sheet', kind: 'result', covers: ['K16', 'F27', 'F28', 'F29'],
      short: 'Two more lines on the sheet',
      nofig: 'the sheet is a list of rules and the oracle is code; both are shown'
        + ' as they are',
      question: 'What must always be true now, and what checks it?',
      parts: [
        table(['', 'the rule', 'checked by'], [
          [k('I27'), 'replay of the snapshot and the log equals what was committed',
            'the oracle\'s restart run: the store is killed at a random operation,'
            + ' half the time with half a record written, and rebuilt'],
          [k('I28'), 'a record is in the log before its change is visible to another'
            + ' session', 'by construction: the journal is written under the lock.'
            + ' The run above forces one case; the oracle does not check it'],
        ]),
        p(`The oracle grows by one run. It keeps a plain map of what was`
          + ` committed, with deadlines, beside the store. At a random operation`
          + ` it starts a new store on the same directory and compares every`
          + ` key.`),
        fileBench({ stage: S, file: ORACLE, notes: [
          { lines: String(at(ORACLE, 'for (long seed : SEEDS) restarts(seed);')),
            text: `The fifth run, after the stack, the threads, the levels and`
              + ` the sessions.` },
          { lines: `${at(ORACLE, '} else if (op < 86) {', RESTARTS)}-`
            + `${at(ORACLE, '} else if (op < 86) {', RESTARTS) + 1}`,
            text: `A SAVE now and then, so restarts land before and after`
              + ` snapshots.` },
          { lines: `${at(ORACLE, 'if (random.nextBoolean()) {', RESTARTS)}-`
            + `${at(ORACLE, 'if (random.nextBoolean()) {', RESTARTS) + 3}`,
            text: `Half the restarts come with half a record on the end of the`
              + ` log.` },
          { lines: `${at(ORACLE, 'String want = write == null', RESTARTS)}-`
            + `${at(ORACLE, 'String want = write == null', RESTARTS) + 2}`,
            text: `What was committed, minus what has passed its deadline.` },
        ] }),
        flow(`All five runs, over six seeds:`),
        run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' }),
        p(`${n('308400', S, R('oracle.txt'))} operations and`
          + ` ${n('126460', S, R('oracle.txt'))} checks over all five runs. What`
          + ` this does not prove: it kills a store between calls, or with a`
          + ` fixed half record. It never stops the JVM itself, and it never`
          + ` pulls the power. The first is the same thing as far as the files`
          + ` go. The second is not, and is outside what this stage claims.`),
        check({
          q: `The model in the oracle is a plain map. Why is that enough to`
            + ` check a log, a snapshot and replay?`,
          a: `Because durability adds no new behaviour to check, only a new`
            + ` moment to check it at. The store after a restart must answer`
            + ` every get as the store before it would have. A map that has`
            + ` followed the commits knows those answers.` }),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'names', kind: 'result', covers: ['K16'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Write-ahead log`,
            `${k('Journal.set')}, ${k('delete')}, called from ${k('Cache.write')}`
            + ` and ${k('exit')} under the lock`,
            `"Every change is appended to a log before anyone else can see it; a`
            + ` restart replays the log."`,
            `a store rebuilt equal to the one that died, at each of`
            + ` ${n('72', S, R('x-crash.txt'))} crash points`,
            `a cache in front of a real system of record: that data can be`
            + ` loaded again, and a flush per write buys nothing`],
          [`Memento (snapshot)`,
            `${k('Cache.save')} hands ${k('Journal.snapshot')} a list of entries`,
            `"The cache hands out its state as plain entries; the journal stores`
            + ` them without knowing what a node or a rule is."`,
            `a start that reads ${n('3', S, R('s8.txt'))} entries instead of`
            + ` ${n('300', S, R('s8.txt'))} records`,
            `when the state is too large to copy in one hold of the lock; then`
            + ` it has to be copied in pieces`],
          [`Strategy`,
            `${k('Codec')}, handed to ${k('durable')}`,
            `"How a key becomes text is the caller's; the journal only asks for`
            + ` it."`,
            `one journal for every key and value type; the lab swapped in`
            + ` codecs that stop or throw to force its runs`,
            `a store with one fixed type: the interface is then a layer with`
            + ` nothing behind it`],
          [`Builder`,
            `${k('CacheBuilder.durable')}`,
            `"Durability is one more optional setting; a cache built without it`
            + ` is the cache of the stage before."`,
            `every earlier entry file prints what it printed, with no line of`
            + ` it changed`,
            `an option every caller must set: then it belongs in the`
            + ` constructor`],
          [`Command`,
            `the ${k('SAVE')} row in ${k('CommandLoop')}`,
            `"A command is a row in a table from a word to a handler."`,
            `SAVE cost one line and no change to the loop`,
            `two or three fixed commands: an if is clearer than a table`],
          [`Single responsibility`,
            `${k('Journal')} knows files; ${k('Cache')} knows entries;`
            + ` ${k('Codec')} knows text`,
            `"The cache never opens a file and the journal never sees a node."`,
            `the snapshot was fixed in ${k('Journal')} alone; the wrong version`
            + ` differs from it in one method`,
            `splitting so far that one decision, like the order of rename and`
            + ` delete, is spread over three classes`],
          [`Open/closed`,
            `the marked lines of ${k('Cache.java')} above`,
            `"Durability was added by new classes and added lines; no line an`
            + ` earlier stage shipped was rewritten for it except to indent it."`,
            `the oracle's four earlier runs pass unchanged`,
            `when the next feature needs the record written BEFORE the map`
            + ` changes: that is a change inside ${k('write')}, not beside it`],
          [`Dependency inversion`,
            `${k('Journal')} depends on ${k('Codec')}, not on ${k('String')}`,
            `"The low-level class depends on an interface the caller`
            + ` implements."`,
            `the same as Strategy above, seen from the journal's side`,
            `the same place Strategy is wrong`],
        ]),
        p(`One name is deliberately absent. The cache asks`
          + ` ${k('journal != null')} at every call. A journal that does nothing`
          + ` would remove those questions, and that has a name too, but it is`
          + ` not what this code does, so it is not in the table.`),
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'rebuild', kind: 'practice', covers: ['K16', 'V14.01', 'F27', 'F28', 'F29'],
      short: 'Rebuild it, then a SAVE that does not stop the store',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you make your own store survive a restart, and snapshot it without stopping it?',
      parts: [
        ladder([
          { name: 'Read', text: ' the eight steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of replay and of recover that'
            + ' carry the unit.' },
          { name: 'Cold', text: ' the stage from unit twenty-two\'s; then a'
            + ' snapshot that does not block writers, in fifteen minutes.' },
        ]),
        p(`First the lines that carry the unit. In the journal's replay, four`
          + ` are blank: what counts as the end of a line, what stops the loop,`
          + ` what moves the mark, and what cuts the file.`),
        completion({ stage: S, file: JOURNAL,
          from: at(JOURNAL, 'byte[] bytes = Files.readAllBytes(log);'),
          to: at(JOURNAL, 'channel.truncate(good);') + 2,
          blank: [at(JOURNAL, 'if (bytes[i] != \'\\n\') continue;'),
            at(JOURNAL, 'if (payload == null) break;'),
            at(JOURNAL, 'good = start;'),
            at(JOURNAL, 'channel.truncate(good);')],
          hint: 'A record counts only if it is whole. Everything after the last'
            + ' one that counts goes.' }),
        flow(`And in the cache's rebuild, three: the test that skips, the flag,`
          + ` and the line that turns logging on.`),
        completion({ stage: S, file: CACHE,
          from: at(CACHE, 'private void recover('), to: endOf(CACHE, 'private void recover('),
          blank: [at(CACHE, 'if (write.isDelete() || write.expiresAt <= now) {',
            at(CACHE, 'private void recover(')),
            at(CACHE, 'fresh.dirty = false;'),
            at(CACHE, 'journal = opened;')],
          hint: 'A rebuild is not news: nothing is told, queued or logged.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not`
          + ` open here. So you start from unit twenty-two's stage, not from an`
          + ` empty folder: copy its ${k('models/')}, ${k('services/')},`
          + ` ${k('strategies/')}, ${k('repository/')} and ${k('Main.java')} into`
          + ` ${k('prep/drills/u23')} and grow it. The path is the one you read:`),
        steps([
          `${k('Codec')}, and a ${k('Journal')} that appends a line per change`
            + ` and reads them back. Say why a record holds a deadline and not a`
            + ` length.`,
          `Pack the keys and values. Say which two characters the format owns.`,
          `Wire it in: the field, the lines in ${k('write')} and ${k('exit')},`
            + ` ${k('logged')}, ${k('recover')}, ${k('durable')}. Say why the`
            + ` calls are under the lock.`,
          `The checksum: ${k('line')}, ${k('checked')}, the stop in`
            + ` ${k('replay')}.`,
          `The cut: bytes, the mark, ${k('truncate')}. Say what is lost`
            + ` without it.`,
          `${k('begin')}, ${k('end')}, ${k('add')}; the frame in`
            + ` ${k('applyAll')} and ${k('clear')}.`,
          `${k('snapshot')} with the number, the rename, the new log;`
            + ` ${k('save')}; the SAVE row. Say its cost before typing it.`,
        ]),
        cold({
          minutes: 25, stage: S, grader: 'lab/u23/drill/grade.sh',
          prompt: `Starting from a copy of unit twenty-two's stage in`
            + ` ${k('prep/drills/u23')}: make the store survive a restart. No`
            + ` notes, no page.`,
          print: [
            'You have the store of unit twenty-two.',
            'new CacheBuilder<K, V>().durable(dir, keyCodec, valueCodec).build()'
              + ' rebuilds the store from that directory and logs every change'
              + ' to it. Codec<T> has encode and decode; Codec.STRING is given.',
            'The directory holds a file named snapshot (once SAVE has run) and'
              + ' a log named log-N, the highest N being the one in use. A'
              + ' record is one line of the log.',
            'A change is on disk when the call returns. A new cache on the same'
              + ' directory, with the old one never closed, holds what was'
              + ' committed.',
            'Any key or value text survives: spaces, line breaks, empty.',
            'A time to live counts from the SET, across restarts. An entry past'
              + ' its deadline at the start is not brought back.',
            'A COMMIT is one record; an open, rolled back, empty or refused'
              + ' transaction is none.',
            'Half a record at the end of the log is cut off at the start, and'
              + ' the log goes on after it.',
            'Replaying every record twice gives the same store.',
            'cache.save() writes the snapshot (never leaving a half-written'
              + ' one under that name, and no snapshot.tmp behind) and starts a'
              + ' new empty log. SAVE on the command line answers OK.',
            'An undo is logged like any change; the undo history itself is not'
              + ' kept.',
            'save() on a cache built without a directory throws'
              + ' IllegalStateException; such a cache works as before.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-16-durable')}. It reads your folder`
          + ` through ${k('CacheBuilder')}, ${k('Session')}, the cache's public`
          + ` methods, ${k('CommandLoop')} and the files in the directory. It`
          + ` never looks at how your journal is written. This is what it`
          + ` prints for the finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'), by: 'lab/u23/drill/grade.sh' }),
        p(`It cannot see WHEN your record is written: a store that appends the`
          + ` record after releasing the lock passes all`
          + ` ${n('24', S, R('grade-reference.txt'))} checks, because they run`
          + ` on one thread. The check on that is the question you answered in`
          + ` step 4.`),
        { part: 'absorb', title: 'Fifteen minutes: a snapshot that does not block writers',
          html:
          p(`The round's version of this unit is one sentence, late, with the`
            + ` clock running: "your SAVE holds the lock; the store is large;`
            + ` writers cannot wait". Copy what must be consistent under the`
            + ` lock, and do the slow part outside it. The catch is the writes`
            + ` that arrive while the snapshot is being written: they must be`
            + ` neither lost nor read twice wrongly after a crash. The earlier`
            + ` prep keeps memory and disk as two tiers and meets the same`
            + ` question from the other side:`
            + ` ${c3('u35', 'tiers', 'memory first, then disk')}. Do it on your`
            + ` rebuilt stage, or on a copy of this stage's files.`)
          + cold({
            minutes: 15, stage: S, grader: 'lab/u23/drill/absorb.sh',
            prompt: `Change ${k('save()')} in ${k('prep/drills/u23')} so that a`
              + ` writer never waits for the snapshot to be written. Say aloud,`
              + ` before you type, which log a write made during the snapshot`
              + ` goes to, and what a start must read if the process dies before`
              + ` the rename.`,
            print: [
              'cache.save() must not hold the cache\'s lock while it encodes'
                + ' and writes the entries.',
              'A put made while the snapshot is being written returns at once,'
                + ' and is in the store after a restart.',
              'If the snapshot dies half way, nothing is lost: not the entries'
                + ' it was writing, not the writes made since it began.',
              'Everything the rebuild checked still holds.',
              'It is one more thing kept true on a store other threads are'
                + ' using.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands. The last line is the lab's own: it records that the`
            + ` grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'), by: 'lab/u23/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` and not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'), by: 'lab/u23/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: what did you do under the lock, and how many`
              + ` logs can a start find?`,
            a: `Under the lock, two things in one hold: copy the live entries,`
              + ` and start the next log. Every write before that moment is in`
              + ` the copy; every write after it is in the new log; none is in`
              + ` both or neither. Outside the lock: write the copy beside the`
              + ` old snapshot, rename, delete the old log. If the process dies`
              + ` before the rename, the directory holds the old snapshot and`
              + ` TWO logs, so a start must read every log from the snapshot's`
              + ` number upwards. That last part is the one people miss. The`
              + ` grader's third check waits up to three seconds for the writer;`
              + ` it is the one timed thing on this page, and it can only fail`
              + ` an answer that blocks.` }) },
      ],
    },
  ],

  card: {
    one: 'A change is one checksummed line appended to a log, under the cache\'s'
      + ' lock, before anyone else can see it. A commit is one line. A start reads'
      + ' the snapshot, then every whole record after it, and cuts off a torn tail.',
    say: '"Every change is appended to a log before it is visible. A record says'
      + ' what the key is and when it expires, so replay is safe to repeat. A'
      + ' transaction is one record with one checksum: after a crash it is there'
      + ' or it is not. A torn last record fails its checksum and is cut off.'
      + ' SAVE writes a snapshot beside the old one, renames it, and starts a new'
      + ' log."',
    carries: 'One way in and one way out: the journal is two calls. The one lock'
      + ' orders the records. A deadline is an absolute tick. A neutral default:'
      + ' no directory, no journal.',
    reverses: 'Until now a crash was the end of the store and nothing had to be'
      + ' true after it. Now every line of the write path is read with "and if'
      + ' the process died right here?"',
  },
};
