'use strict';
// Unit 15: seven cards, each a new OPERATION on the finished cache. No stage: the
// product is design/final, and each card's reference answer is a folder under
// prep/drills/u15/, built from design/final by prep/drills/u15/make.js and graded by
// its own drill/Check.java. The first card is grown on the page (the version most
// people type, its run, the two places every entry passes, the landed version, its
// run). The other six are reps: the sentence, what it leaves open, the clock, the
// grader, and the landing behind a fold that is opened after the attempt.

const fs = require('fs');
const path = require('path');
const {
  c3, esc, t, k, n, g, p, ul, steps, table, highlightBlock, fileBench, flow, run,
  predict, check, say, defend, figure, completion, ladder,
} = require('../dsl');

const D = '../../drills/u15';
const ROOT = path.resolve(__dirname, '..', '..', 'drills', 'u15');
const CACHE = 'services/Cache.java';

// What the reader sees is the path from the prep's root, not from the stage folders.
const vis = html => html.replace(/class="file">\.\.\/\.\.\/drills\//g,
  'class="file">prep/drills/');
const drun = (card, file, by, opts) => vis(run({ stage: card ? `${D}/${card}` : D,
  file: 'runs/' + file, by, ...(opts || {}) }));
const N = (value, card, file) => n(value, card ? `${D}/${card}` : D, 'runs/' + file);
const whole = o => vis(fileBench({ ...o, stage: `${D}/${o.card}` }));

const text = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
// The 1-based number of the first line, at or after `from`, that holds the needle.
// A needle that starts with "=" must be the whole line.
function at(lines, needle, from) {
  const whole_ = needle.startsWith('=');
  const want = whole_ ? needle.slice(1) : needle;
  const i = lines.findIndex((l, idx) => idx >= (from || 0)
    && (whole_ ? l === want : l.includes(want)));
  if (i < 0) throw new Error(`u15: no line holds "${needle}"`);
  return i + 1;
}

/**
 * A slice of a card's file, with the lines the card added marked. The marks come
 * from the card's recorded diff against design/final (DIFF.json, written by make.js
 * from the insertions it made). Notes sit beside the lines they
 * are about. `rel` is the file's path under prep/drills/u15/<card>/.
 */
function grown(o) {
  const rel = o.rel || o.file;
  const lines = text(path.join(ROOT, o.card, rel)).split('\n');
  const diff = JSON.parse(text(path.join(ROOT, o.card,
    o.rel ? 'drill/wrong/DIFF.json' : 'DIFF.json')));
  const added = new Set(diff.files[o.file].added);
  const from = at(lines, o.from);
  const to = at(lines, o.to, from);
  const coloured = highlightBlock(lines.slice(from - 1, to));
  const notes = (o.notes || []).map(nt => {
    const a = at(lines, nt.from, from - 1);
    return { a, b: nt.to ? at(lines, nt.to, a - 1) : a, text: nt.text };
  }).sort((x, y) => x.a - y.a);
  const rows = [];
  let cur = from;
  for (const nt of notes) {
    if (nt.a > cur) rows.push({ a: cur, b: nt.a - 1 });
    rows.push(nt);
    cur = nt.b + 1;
  }
  if (cur <= to) rows.push({ a: cur, b: to });
  let count = 0;
  const body = rows.map(r => {
    const code = [];
    for (let no = r.a; no <= r.b; no++) {
      if (added.has(no)) count++;
      code.push(`<span class="dl${added.has(no) ? ' add' : ''}"><span class="ln">`
        + `${no}</span>${coloured[no - from]}</span>`);
    }
    return `<div class="bench-row${r.text ? ' has-note' : ''}">`
      + `<pre class="code" tabindex="0"><code>${code.join('\n')}</code></pre>`
      + (r.text ? `<div class="note"><span class="note-lines">lines ${r.a}`
        + `${r.b > r.a ? '–' + r.b : ''}</span>${r.text}</div>`
        : '<div class="note note-empty" aria-hidden="true"></div>')
      + `</div>`;
  }).join('');
  return `<div class="diff stacked" data-fixed="${esc(rel)}"`
    + ` data-fixed-stage="${esc(D + '/' + o.card)}" data-fixed-from="${from}"`
    + ` data-fixed-to="${to}"><div class="diff-col">`
    + `<div class="bench-head"><span class="file">prep/drills/u15/${esc(o.card)}/`
    + `${esc(rel)} · lines ${from}–${to}</span><span class="counts">`
    + `${count === 1 ? '1 of these lines is not in design/final; it is marked'
      : count ? count + ' of these lines are not in design/final; they are marked'
        : 'as in design/final'}</span></div>${body}</div></div>`;
}

/** The numbers of the lines of a card's file that hold these needles, in order. */
function numbers(card, file, needles) {
  const lines = text(path.join(ROOT, card, file)).split('\n');
  let from = 0;
  return needles.map(nd => { from = at(lines, nd, from); return from; });
}

/** A timed rep: the clock, where to start, how it is graded, the prompt to print. */
function rep(o) {
  return `<div class="cold" data-grader="grade.sh" data-stage="${D}" data-selftest="">`
    + `<p class="q"><span class="tag">Cold, on the clock · ${g(o.minutes)} min</span>`
    + ` ${o.prompt}</p>`
    + `<div class="timer" data-minutes="${o.minutes}">`
    + `<span class="clock" aria-live="off">${String(o.minutes).padStart(2, '0')}:00</span>`
    + `<button type="button" class="start">Start</button>`
    + `<button type="button" class="pause" hidden>Pause</button>`
    + `<button type="button" class="reset">Reset</button></div>`
    + `<p>A fresh copy of the final solution to work on:`
    + ` ${k('bash prep/drills/u15/start.sh ' + o.card)}. Then grade it:`
    + ` ${k('bash prep/drills/u15/grade.sh ' + o.card)}. It compiles your folder with`
    + ` the card's checks and prints every check, passed or wrong, and one verdict`
    + ` line.</p>`
    + `<details class="print"><summary>The prompt on its own, to print</summary>`
    + `<div class="printable">${ul(o.print)}</div>`
    + `<button type="button" class="doprint">Print this</button></details></div>`;
}

/** What is opened only after the attempt. */
const after = (title, html) => `<details class="after"><summary style="cursor:pointer;`
  + `font-weight:600">${title}</summary>${html}</details>`;

const CHECKS = 'drill/Check.java';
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

const figTwo = figure({
  svg: `<svg viewBox="0 0 720 330" role="img" aria-label="On the left, seven ways an
 entry comes in: put, putIfAbsent, replace, compute, a load that finishes, a commit, a
 recovery from the log. All seven arrows end at one box, write. On the right, the ways
 an entry leaves: evicted, expired, removed, cleared, invalidated, refused by the
 store, dragged out by a dependency. All of them come out of one box, exit. Below the
 two boxes, one box for derived state, joined to each of them by one line.">
 ${ARROW('u15a')}${SVG_G}
 <text x="20" y="22" font-weight="600">ways in</text>
 ${['put', 'putIfAbsent', 'replace', 'compute', 'a load that finishes',
    'COMMIT (applyAll)', 'recovery from the log'].map((w, i) =>
    `<text x="20" y="${48 + i * 24}">${w}</text>`
    + line(170, 44 + i * 24, 236, 116, 'u15a')).join('')}
 ${box(240, 92, 120, 48)}
 <text x="300" y="121" text-anchor="middle" ${MONO}>write(fresh)</text>
 ${box(400, 92, 120, 48)}
 <text x="460" y="121" text-anchor="middle" ${MONO}>exit(node, cause)</text>
 <text x="700" y="22" font-weight="600" text-anchor="end">ways out</text>
 ${['evicted', 'expired, found by a read', 'expired, found by a write',
    'expired, found by the sweep', 'removed', 'cleared', 'invalidated',
    'refused by the store', 'dragged out by a dependency'].map((w, i) =>
    `<text x="700" y="${48 + i * 24}" text-anchor="end">${w}</text>`
    + line(524, 116, 548, 44 + i * 24, 'u15a')).join('')}
 ${line(362, 116, 396, 116, 'u15a')}
 <text x="379" y="106" text-anchor="middle" font-size="11">victims</text>
 ${box(200, 236, 360, 76)}
 <text x="380" y="260" text-anchor="middle" font-weight="600">derived state: one field on Cache</text>
 <text x="380" y="280" text-anchor="middle">one line where an entry enters, one where it leaves,</text>
 <text x="380" y="298" text-anchor="middle">one method that reads it under the lock</text>
 ${line(300, 142, 300, 232, 'u15a', 'stroke-dasharray="4 4"')}
 ${line(460, 142, 460, 232, 'u15a', 'stroke-dasharray="4 4"')}
 </g></svg>`,
  caption: `Every entry comes in through ${k('write()')} and leaves through
${k('exit()')}, whoever called. State kept beside the map is kept true at those two
places and nowhere else.`,
});

const figAsOf = figure({
  svg: `<svg viewBox="0 0 720 170" role="img" aria-label="A time line for one key.
 Tick 0: v1 is written. Tick 10: v2 is written. Tick 20: a third value. A read as of
 tick 9 lands between the first two writes and returns v1, the last write at or
 before it. A read as of a tick before 0 returns nothing.">
 ${ARROW('u15b')}${SVG_G}
 ${line(40, 90, 690, 90, 'u15b')}
 <text x="690" y="112" text-anchor="end">ticks</text>
 ${[[80, '0', 'v1'], [280, '10', 'v2'], [480, '20', 'v2+']].map(([x, tick, v]) =>
    `<circle cx="${x}" cy="90" r="5" fill="currentColor"/>`
    + `<text x="${x}" y="112" text-anchor="middle" ${MONO}>${tick}</text>`
    + `<text x="${x}" y="72" text-anchor="middle" font-weight="600">${v}</text>`).join('')}
 ${line(260, 30, 260, 82, 'u15b', 'stroke-dasharray="4 4"')}
 <text x="252" y="28" text-anchor="end">as of 9: the last write at or before it, v1</text>
 ${line(50, 140, 50, 98, 'u15b', 'stroke-dasharray="4 4"')}
 <text x="60" y="152">as of a tick before the first write: nothing</text>
 <text x="480" y="152" text-anchor="middle">the node's own sorted map: tick to value</text>
 </g></svg>`,
  caption: `The history is a sorted map on the node. A read as of a tick is
${k('floorEntry(tick)')}: the greatest tick that is not after it.`,
});

const figStorage = figure({
  svg: `<svg viewBox="0 0 720 200" role="img" aria-label="Three boxes in a row. The
 caller talks to StoredCache. StoredCache has a whole cache from each key to a handle,
 and a storage from each handle to a value. An arrow from the cache back to the
 storage is labelled: every exit and every replaced value is told once, and that
 event frees the handle.">
 ${ARROW('u15c')}${SVG_G}
 ${box(20, 60, 150, 70)}
 <text x="95" y="90" text-anchor="middle" font-weight="600">StoredCache</text>
 <text x="95" y="110" text-anchor="middle">put, get, remove</text>
 ${box(260, 20, 190, 70)}
 <text x="355" y="48" text-anchor="middle" font-weight="600">Cache&lt;K, Long&gt;</text>
 <text x="355" y="68" text-anchor="middle">key to handle; unchanged</text>
 ${box(260, 120, 190, 60)}
 <text x="355" y="146" text-anchor="middle" font-weight="600">Storage&lt;V&gt;</text>
 <text x="355" y="166" text-anchor="middle">handle to value</text>
 ${line(172, 82, 256, 58, 'u15c')}
 ${line(172, 108, 256, 146, 'u15c')}
 ${line(452, 55, 520, 55)}${line(520, 55, 520, 150)}${line(520, 150, 454, 150, 'u15c')}
 <text x="532" y="88">every exit, every replaced</text>
 <text x="532" y="106">value: told once, after the</text>
 <text x="532" y="124">lock. The event frees.</text>
 </g></svg>`,
  caption: `The cache is not opened. A class beside it has a whole cache of handles,
and the cache's own exit event is what frees a value.`,
});

// ---------------------------------------------------------------- line numbers

const [C12_OLD, C12_NEW] = numbers('c12-count', CACHE,
  ['unindex(node.value, key);', 'index(value, key);']);
const [C12_FROM] = numbers('c12-count', CACHE, ['long earlier = node == null']);
const [C12_TO] = numbers('c12-count', CACHE, ['if (node.expiresAt < earlier)']);
const [C12_EXIT, C12_OUT] = numbers('c12-count', CACHE,
  ['private void exit(', 'unindex(node.value, node.key);']);

const SOURCED = { from: 'sourced', source: 'research/DELTA.md' };
const COST = { from: 'measured', stage: D, run: 'runs/cost.txt' };

module.exports = {
  repMinutes: 85,
  lede: `The cache is finished, and the interviewer asks for one more operation: scan
by prefix, count a value, read a value as of a time. Seven such requests are here. The
first is worked on the page, from the version most people type to the one that holds.
The other six are timed reps, each with a grader that a wrong answer fails.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'landing', kind: 'mechanism', covers: ['K18'],
      short: 'Where a new operation goes',
      question: 'Where does one more operation go, in a cache that already does everything?',
      parts: [
        p(`You hold the final cache: every concern of the earlier units, on one`
          + ` product. Now the room adds a sentence. Each row below is one, as it`
          + ` is said, with what it turns out to add.`),
        table(['what is said', 'what it adds', 'your rep'], [
          [`"Scan keys with a prefix."`, `a sorted set of keys, and ${k('scan')}`,
            `${g(12)} min`],
          [`"Count the keys holding a value."`, `a map from a value to its keys,`
            + ` and ${k('count')}`, `${g(12)} min`],
          [`"Get the value as of a timestamp."`, `a history on the node, and`
            + ` ${k('getAsOf')}`, `${g(15)} min`],
          [`"Return the n-th item received, and the N most recent."`,
            `two walks of the rule's order: ${k('nth')}, ${k('recent')}`,
            `${g(10)} min`],
          [`"The lookup is a query with filters. What is the cache key?"`,
            `one key class; the cache is not opened`, `${g(10)} min`],
          [`"Each key has sub-keys."`, `a key class, and a map from a key to its`
            + ` sub-keys`, `${g(13)} min`],
          [`"Let me choose where values live."`, `an interface and a class beside`
            + ` the cache`, `${g(13)} min`],
        ]),
        say(`The newer question-bank rows ask each of these as a follow-up on a`
          + ` working cache or key-value store: the prefix scan and the sub-keys at`
          + ` Coinbase, the count at Zoho, the timestamp read at Confluent and Uber,`
          + ` the n-th item and the storage choice at Amazon.`, SOURCED),

        { part: 'obvious', title: 'Step 1: the version most people type',
          html:
          p(`Take the first sentence. Keys with a prefix, in order, is a sorted set`
            + ` of keys. The obvious place to keep it up to date is where a key is`
            + ` put and where a key is removed. So: a field, a line in`
            + ` ${k('put')}, a line in ${k('remove')}.`)
          + grown({ card: 'c11-scan', file: CACHE,
            rel: 'drill/wrong/services/Cache.java',
            from: 'public void put(K key, V value, long ttl) {', to: '=    }',
            notes: [{ from: 'sorted.put(String.valueOf(key), key);',
              text: `The new line. It is under the lock, right after the write. It`
                + ` runs whether the write went in or was refused.` }] })
          + flow(`And the other end, in ${k('remove')}, before the entry is erased:`)
          + grown({ card: 'c11-scan', file: CACHE,
            rel: 'drill/wrong/services/Cache.java',
            from: 'public V remove(K key) {', to: '=    }',
            notes: [{ from: 'sorted.remove(String.valueOf(key));',
              text: `The key leaves the sorted set when the caller removes it.` }] })
          + predict({ id: 'u15-p1',
            q: `This compiles, and a put followed by a scan works. An entry can`
              + ` leave this cache without ${k('remove')} being called. Name two`
              + ` such ways, and say what ${k('scan')} returns afterwards.`,
            a: `Evicted to make room; expired; cleared; invalidated; dragged out`
              + ` by a dependency; refused by the store. In every one the key`
              + ` stays in the sorted set, so ${k('scan')} returns a key the cache`
              + ` no longer holds. The same on the way in: ${k('putIfAbsent')},`
              + ` ${k('compute')}, a commit and a load never pass through`
              + ` ${k('put')}.` })
          + p(`The card's checks, run on that version. Each check names, in`
            + ` brackets, the way in or out it is about.`)
          + drun('c11-scan', 'wrong.txt', CHECKS)
          + p(`${N('5 of 14', 'c11-scan', 'wrong.txt')} checks pass. Three`
            + ` of them only put and scan. The other two check that a key is not`
            + ` there, which a write the index never heard of also satisfies. The`
            + ` last line is the recording's own: it says the grader did refuse`
            + ` this version.`) },

        { part: 'two', title: 'Step 2: the two places every entry passes',
          html:
          p(`The cache already solved this problem once, for itself. Unit five`
            + ` made one way out, ${k('exit(node, cause)')}, so that no path can`
            + ` forget the listener or the statistics. Unit four made one way in,`
            + ` ${k('write(fresh)')}. In the final ${k('Cache')} there are`
            + ` ${N('7', null, 'cost.txt')} calls of ${k('write()')} and`
            + ` ${N('10', null, 'cost.txt')} of ${k('exit()')}.`)
          + figTwo
          + predict({ id: 'u15-p2',
            q: `The sorted set gets one line in ${k('write()')}. That method`
              + ` first decides, then mutates. Does the line go in the deciding`
              + ` half or the mutating half, and why does it matter?`,
            a: `The mutating half, beside ${k('map.put')}. A write that is refused`
              + ` returns before that line, so a refused put never reaches the`
              + ` index. In step 1 the line ran after a refused write too: that is`
              + ` the check marked "refused" above.` }) },

        { part: 'landed', title: 'Step 3: the same card, at those two places',
          html:
          p(`One line where an entry enters the map:`)
          + grown({ card: 'c11-scan', file: CACHE,
            from: '} else {', to: 'stats.inserts++;',
            notes: [{ from: 'sorted.put(String.valueOf(key), key);',
              text: `Only a new key reaches this branch. An update keeps its node`
                + ` and its key, so the index has nothing to do for it.` }] })
          + flow(`One line where it leaves, whatever the cause:`)
          + grown({ card: 'c11-scan', file: CACHE,
            from: 'private void exit(Node<K, V> node, RemovalCause cause) {',
            to: '=    }',
            notes: [{ from: 'sorted.remove(String.valueOf(node.key));',
              text: `Beside ${k('map.remove')}. Eviction, expiry, clear, a`
                + ` dependency: all of them are this line now.` }] })
          + flow(`And the method that reads it:`)
          + grown({ card: 'c11-scan', file: CACHE,
            from: 'public List<K> scan(String prefix) {', to: '=    }',
            notes: [
              { from: 'for (Map.Entry<String, K> e', to: 'startsWith(prefix)) break;',
                text: `${k('tailMap')} jumps to the first key at or after the`
                  + ` prefix: ${k('O(log n)')}. The walk stops at the first key`
                  + ` that does not start with it.` },
              { from: 'Node<K, V> node = map.get(e.getValue());',
                to: 'found.add(node.key);',
                text: `An entry past its deadline that nobody has swept is still`
                  + ` in the map and in the index. It is skipped here, not`
                  + ` removed: a scan is a peek. It does not call`
                  + ` ${k('policy.onAccess')}, so it promotes nothing.` },
            ] })
          + predict({ id: 'u15-p3',
            q: `Capacity ${g(3)}. Keys ${k('user:2')}, ${k('user:1')},`
              + ` ${k('order:9')} go in, in that order. Then`
              + ` ${k('scan("user:")')}, then a put of ${k('user:3')}. Which key`
              + ` leaves, and what does the next scan return?`,
            a: `${k('user:2')} leaves. It was the least recently used, and the`
              + ` scan did not count as a use. The next scan returns`
              + ` ${k('user:1')} and ${k('user:3')}. A scan that promoted what it`
              + ` read would have pushed out ${k('order:9')}.` })
          + drun('c11-scan', 'reference.txt', CHECKS)
          + p(`${N('14 of 14', 'c11-scan', 'reference.txt')}. The card cost`
            + ` ${N('25', null, 'cost.txt')} added lines in one file, and`
            + ` rewrote ${N('0', null, 'cost.txt')}.`) },

        { part: 'name', title: 'The name of this shape, and why it is not a listener',
          html:
          p(`A value you could compute from the map, kept beside the map so a`
            + ` read is fast, is ${t('derived state')}. The sorted set is one. It`
            + ` has one duty: after every operation it equals what you would get`
            + ` by computing it again from the map. There are three places to`
            + ` keep that true.`)
          + table(['where', 'what it gets right', 'what it costs'], [
            [`in each public method`, `nothing to learn about the inside`,
              `it misses every way in and out that is not that method: step 1's`
                + ` run`],
            [`in a ${k('RemovalListener')}`, `it hears every exit, and`
              + ` ${k('Cache')} is not opened`,
              `events are delivered after the lock is released, so between the`
                + ` unlock and the delivery a scan returns a key that has left;`
                + ` and there is no event for an entry coming in`],
            [`in ${k('write()')} and ${k('exit()')}`, `true after every`
              + ` operation, under the same lock as the map`,
              `${k('Cache')} is opened, and it is already the largest class`],
          ])
          + p(`The listener is the right place for state that lives outside the`
            + ` cache and can be a moment late. The last card uses it for exactly`
            + ` that. For state a read of the cache must agree with, it is the`
            + ` third row.`)
          + check({
            q: `"Why did you open ${k('Cache')}? You have a removal listener."`
              + ` Answer in two sentences.`,
            a: `"The listener is told after the lock is released, so for a moment`
              + ` the index would name a key the map has dropped. And it only`
              + ` hears exits: I would still need a hook for entries coming in."`
              + ` Then the owned cost: "It is ${k('Cache')} that grows. The lines`
              + ` are additions at two fixed points; nothing existing is`
              + ` rewritten."` })
          + p(`What the run does not show: the check marked "threads" compares`
            + ` the index with the map after four threads have stopped. It forces`
            + ` no interleaving. The claim that the index is right at every`
            + ` moment rests on the lock, which both the hook lines and`
            + ` ${k('scan')} are under.`)
          + vis(say(`"A new read on the cache is derived state. One field, one line`
            + ` in the write path where an entry enters, one line in the one way`
            + ` out, and one method that reads it under the lock. I do not touch`
            + ` put, remove, expiry or eviction, so none of them can miss it."`,
          COST))
          + defend({
            lead: ` Defend each of these aloud, as if asked "why?":`,
            items: [
              `The hook is in ${k('write()')} and ${k('exit()')}, not in`
                + ` ${k('put')} and ${k('remove')}.`,
              `The hook is in the mutating half of ${k('write()')}.`,
              `A scan skips an expired entry and does not remove it.`,
              `A scan is not a use.`,
              `The index is not fed by the removal listener.`,
            ] }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'scan', kind: 'practice', covers: ['K18'],
      short: 'Rep: the prefix scan',
      nofig: 'a rep: the reader produces the code, and the drawing above is its plan',
      question: 'Can you land the prefix scan with the page closed?',
      parts: [
        ladder([
          { name: 'Read', text: ' the first card, worked above.' },
          { name: 'Fill in', text: ' the three hook lines of the second card.' },
          { name: 'Cold', text: ' each card on its clock, graded.' },
        ]),
        p(`The sentence is "scan keys with a prefix". It leaves things open, and`
          + ` the code above decided each of them.`),
        check({
          q: `Write down what "scan keys with a prefix" does not say. Then open.`,
          a: ul([
            `Is the answer ordered? Here: by the key's text.`,
            `Are expired keys hidden? Here: yes, swept or not.`,
            `Does a scan count as a use? Here: no. ${c3('u23', 'api',
              'What a probe costs')} is the same question for one key.`,
            `Prefix only, or "contains"? A sorted map answers a prefix in`
              + ` ${k('O(log n + matches)')}. It does not answer "contains":`
              + ` that is a walk of every key, and you say so.`,
            `How many can match? A limit or a page is one more parameter.`,
          ]) }),
        table(['how', 'cost of a scan', 'cost on every write'], [
          [`filter ${k('keys()')}`, k('O(n)'), `none`],
          [`a sorted map of keys`, k('O(log n + matches)'), k('O(log n)')],
          [`a trie`, k('O(prefix length + matches)'), k('O(key length)')],
        ]),
        rep({ minutes: 12, card: 'c11-scan',
          prompt: `Add the prefix scan to the final cache. Say the cost of a scan`
            + ` and of a write before you type.`,
          print: [
            'On services.Cache: List<K> scan(String prefix).',
            'The live keys whose text (String.valueOf(key)) starts with the prefix,'
              + ' in the order of that text. The empty prefix is every key.',
            'A key that was evicted, expired (swept or not), removed, cleared or'
              + ' refused is not returned. A key written by putIfAbsent, compute or'
              + ' a committed transaction is.',
            'A scan is not a use: it changes no order.',
            'It is used from more than one thread.',
          ] }),
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'count', kind: 'practice', covers: ['K18'],
      short: 'Rep: count a value',
      nofig: 'a rep: the reader produces the code; the shape is the drawing of the first section',
      question: '"How many keys hold this value?" Where do the three lines go?',
      parts: [
        p(`The sentence is "find all keys holding a value", or "COUNT of a`
          + ` value". Without an index it is a walk of every entry.`),
        check({
          q: `Write down what "count the keys holding a value" does not say.`
            + ` Then open.`,
          a: ul([
            `Is an expired key counted? Here: no.`,
            `Is it kept right inside a transaction? Here it is true at COMMIT`
              + ` and unseen before it, with no new code: a commit goes through`
              + ` ${k('write()')} and ${k('exit()')}.`,
            `What makes two values equal? The value type needs ${k('equals')}`
              + ` and ${k('hashCode')}.`,
            `Must it be ${k('O(1)')}? One lookup, after the entries that are due`
              + ` have left.`,
          ]) }),
        p(`This card has one move the first did not. An update changes the`
          + ` value, so the key must leave the old value's set before the new`
          + ` value is stored. Fill in the two lines of ${k('write()')}:`),
        completion({ stage: `${D}/c12-count`, file: CACHE, from: C12_FROM,
          to: C12_TO, blank: [C12_OLD, C12_NEW],
          hint: 'The old value, while the node still has it. Then the new one, for an insert and an update alike.' }),
        flow(`And the one line of the way out:`),
        completion({ stage: `${D}/c12-count`, file: CACHE, from: C12_EXIT,
          to: C12_OUT + 1, blank: [C12_OUT],
          hint: 'The node still holds its value here.' }),
        rep({ minutes: 12, card: 'c12-count',
          prompt: `Add the value index to the final cache, from a fresh copy.`,
          print: [
            'On services.Cache: int count(V value) and Set<K> keysWith(V value).',
            'count is how many live keys hold the value; keysWith is a copy of'
              + ' those keys.',
            'A key whose value was replaced counts under the new value only.',
            'A key that was evicted, expired (swept or not), removed or cleared is'
              + ' not counted. A put that was refused is not counted.',
            'A write in an open transaction is not counted; after COMMIT it is.',
            'It is used from more than one thread.',
          ] }),
        after('The landing, to open after your attempt',
          p(`The way in, and the one way out:`)
          + grown({ card: 'c12-count', file: CACHE,
            from: 'long earlier = node == null', to: 'if (node.expiresAt < earlier)',
            notes: [
              { from: 'unindex(node.value, key);',
                text: `Before ${k('node.value = value')}. One line later the old`
                  + ` value is gone and the key would stay in its set for ever.` },
              { from: 'index(value, key);',
                text: `After the branch, so an insert and an update share it.` },
            ] })
          + flow(`The method that reads it lets the due entries leave first, each`
            + ` through ${k('exit()')}, and then answers with one lookup:`)
          + grown({ card: 'c12-count', file: CACHE,
            from: 'public int count(V value) {', to: '=    }',
            notes: [{ from: 'expireDue(Integer.MAX_VALUE);',
              text: `Each expired entry is paid for once, ${k('O(log n)')}, by`
                + ` whoever asks first. After it the index holds live keys only.`
                + ` This call can queue events, so the method ends with`
                + ` ${k('afterUnlock()')}.` }] })
          + p(`The version that hooks ${k('put')} and ${k('remove')} passes`
            + ` ${N('4 of 15', 'c12-count', 'wrong.txt')} checks. Its first`
            + ` failures:`)
          + drun('c12-count', 'wrong.txt', CHECKS, { from: 7, to: 18 })),
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'asof', kind: 'practice', covers: ['K18'],
      short: 'Rep: the value as of a time',
      question: '"Get the value as of a timestamp." Where does the past live?',
      parts: [
        p(`This is the "time-based key-value store" question, asked on its own`
          + ` and as a follow-up. On this cache it is one field and one line.`),
        figAsOf,
        check({
          q: `Write down what "the value as of a timestamp" does not say. Then`
            + ` open.`,
          a: ul([
            `Exactly that tick, or the latest at or before it? Here: at or`
              + ` before.`,
            `Are old versions ever dropped? Here: with the entry. An entry that`
              + ` is evicted, expires or is removed takes its past with it.`,
            `Whose clock? Here: the cache's, at the write. A caller that sends`
              + ` its own timestamps, out of order, needs them as a parameter.`,
            `When is a transaction's write? Here: at the COMMIT, which is when`
              + ` it became true for anyone else.`,
          ]) }),
        check({
          q: `The first two cards each needed a line in ${k('exit()')}. Does`
            + ` this one? Say where the history lives before you open.`,
          a: `No. The history is a field on the node, so it leaves with the`
            + ` node, by every way out, with no line written. State that belongs`
            + ` to one entry goes on the node. State across entries goes on the`
            + ` cache and needs both hooks.` }),
        rep({ minutes: 15, card: 'c13-asof',
          prompt: `Add the read as of a time to the final cache, from a fresh`
            + ` copy. Say what happens to the past of an evicted key before you`
            + ` type.`,
          print: [
            'On services.Cache: V getAsOf(K key, long tick).',
            'The value of the last write to the key at or before the tick, by the'
              + ' cache\'s clock. Null before the first write.',
            'Every write counts: put, putIfAbsent, replace, compute, a committed'
              + ' transaction (at the tick of the COMMIT).',
            'From the tick an entry stops being live, the answer is null.',
            'An entry that has left (expired, removed, evicted) has no past. A key'
              + ' written again starts a new history.',
          ] }),
        after('The landing, to open after your attempt',
          p(`The field:`)
          + grown({ card: 'c13-asof', file: 'models/Node.java',
            from: 'public long version;', to: 'public final TreeMap<Long, V> history',
            notes: [{ from: 'public final TreeMap<Long, V> history',
              text: `Allocated for every node, used or not. That is memory you`
                + ` own aloud; creating it on the first write is one more line.` }] })
          + flow(`The one line, at the end of ${k('write()')}, where every write`
            + ` of every kind has already been decided and made:`)
          + grown({ card: 'c13-asof', file: CACHE,
            from: 'node.version = ++seq;', to: 'return true;',
            notes: [{ from: 'node.history.put(clock.now(), value);',
              text: `An update keeps its node, so the history grows on it. An`
                + ` insert is a fresh node with an empty one.` }] })
          + flow(`And the read, which is a peek like the scan:`)
          + grown({ card: 'c13-asof', file: CACHE,
            from: 'public V getAsOf(K key, long tick) {', to: '=    }',
            notes: [{ from: 'if (node == null || tick >= node.expiresAt)',
              to: 'floorEntry(tick);',
              text: `Every version in the map was live until the next write,`
                + ` because a write that finds an expired entry starts a new`
                + ` node. So only the last deadline has to be checked.` }] })
          + p(`The weak spot to name first: the capacity counts entries, not`
            + ` versions. A key written a million times holds a million values.`
            + ` The fix is a cap per node, or a weigher that counts them. The`
            + ` textbook answer, a second map filled by ${k('put')}, never`
            + ` forgets at all:`)
          + drun('c13-asof', 'wrong.txt', CHECKS, { from: 19, to: 34 })),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'nth', kind: 'practice', covers: ['K18'],
      short: 'Rep: the n-th item, the N most recent',
      nofig: 'a rep: the order it reads is the list drawn in unit one',
      question: '"Return the n-th item received, and the N most recent." What state does that need?',
      parts: [
        check({
          q: `Write down what "the n-th item received, and the N most recent,`
            + ` each with a size" does not say. Then open.`,
          a: ul([
            `The n-th over what is held now, or over everything ever received?`
              + ` Here: what is held and live. "Ever received" needs a counter`
              + ` as the key.`,
            `"Received" is arrival order, which is the FIFO rule. Under LRU the`
              + ` same method answers "the n-th least recently used".`,
            `"A size": a count of one, or the weigher's weight? Here:`
              + ` ${k('weightOf')}.`,
          ]) }),
        check({
          q: `How much new state does this card need? Say what you would walk.`,
          a: `None. The rule already keeps the order, and ${k('coldFirst()')}`
            + ` already hands it out without showing its lists. The n-th is a`
            + ` walk of that. The most recent need the other end, which no`
            + ` method gives: so the rule interface grows by one default method,`
            + ` ${k('hotFirst()')}, the way it grew by ${k('protects')} and`
            + ` ${k('admit')}.` }),
        rep({ minutes: 10, card: 'c35-nth',
          prompt: `Add the three reads to the final cache, from a fresh copy.`
            + ` Say the cost of each before you type.`,
          print: [
            'On services.Cache: K nth(int n), List<K> recent(int count),'
              + ' int weightOf(K key).',
            'nth(1) is the live key the rule would evict first; nth(n) the n-th'
              + ' after it; null if there are fewer, or n is below 1.',
            'recent(count) is the live keys the rule would evict last, that one'
              + ' first; fewer if fewer are held.',
            'An entry past its deadline is not counted, swept or not.',
            'It works under every rule, and under a rule inside a wrapper.',
            'weightOf is what a live key costs of the capacity; 0 if not held.',
          ] }),
        after('The landing, to open after your attempt',
          p(`The interface grows by a method with a body, so no rule has to`
            + ` change:`)
          + grown({ card: 'c35-nth', file: 'strategies/EvictionPolicy.java',
            from: 'Iterable<Node<K, V>> coldFirst();', to: '=    }',
            notes: [{ from: 'default Iterable<Node<K, V>> hotFirst() {',
              to: 'return all;',
              text: `Correct for every rule, ${k('O(n)')}. LFU and CLOCK keep`
                + ` it. Under CLOCK it also moves the hand, like every walk of`
                + ` ${k('coldFirst()')}: a weakness already owned.` }] })
          + flow(`The two rules that keep one list answer from its hot end.`
            + ` ${k('FifoPolicy')} has the same four lines:`)
          + grown({ card: 'c35-nth', file: 'strategies/LruPolicy.java',
            from: 'public Iterable<Node<K, V>> coldFirst() {', to: '=}' })
          + flow(`And the walk, which skips what is no longer live:`)
          + grown({ card: 'c35-nth', file: CACHE,
            from: 'public K nth(int n) {', to: '=    }',
            notes: [{ from: 'if (node.absent || node.expiresAt <= now) continue;',
              text: `Without this line an entry past its deadline is still`
                + ` counted. That is the wrong version below.` }] })
          + p(`${k('NodeList.hotFirst()')} and ${k('PolicyWrapper')}'s`
            + ` pass-through are in the card's folder. The walk with the liveness`
            + ` line left out:`)
          + drun('c35-nth', 'wrong.txt', CHECKS, { from: 19, to: 24 })),
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'query', kind: 'practice', covers: ['K18'],
      short: 'Rep: the key that is a query',
      nofig: 'a rep: one small class, shown whole behind the fold',
      question: '"The lookup is a query with filters. What is the cache key?"',
      parts: [
        p(`Nothing in the cache changes for this card. The whole answer is one`
          + ` class used as ${k('K')}. ${c3('u04', 'keys',
            'The two traps in a key')} is where the earlier preparation met this.`),
        check({
          q: `Write down what "the key is a query with filters" does not say.`
            + ` Then open.`,
          a: ul([
            `Are two orders of the same filters one key? Here: yes.`,
            `Which fields belong in it? Everything that changes the answer: the`
              + ` resource, the filters, the page. Nothing that does not.`,
            `Can the caller change the key after the put? Here: no.`,
            `Which change to the data makes the cached answer wrong? That is`
              + ` about dropping the entry, not about the key: a deadline, or a`
              + ` tag on the entry.`,
          ]) }),
        rep({ minutes: 10, card: 'c36-querykey',
          prompt: `Write the key class. Open no file of the cache. Say the two`
            + ` methods a map needs from a key before you type.`,
          print: [
            'models.QueryKey(String resource, Map<String, String> filters,'
              + ' int page), used as the K of a Cache<QueryKey, String>.',
            'Two keys built from the same resource, the same filters in any order'
              + ' and the same page are one key: a put under one is found under'
              + ' the other, and the cache holds one entry.',
            'A different page, resource or filter is a different key.',
            'A key does not change when the caller later changes the map it'
              + ' passed in.',
            'toString is the same text for both orders.',
          ] }),
        after('The landing, to open after your attempt',
          whole({ card: 'c36-querykey', file: 'models/QueryKey.java', notes: [
            { lines: '12-15', text: `All final. A key whose hash can change`
              + ` after the put is lost in its own bucket.` },
            { lines: '19-20', text: `A copy, so the caller's map is theirs`
              + ` again. Sorted, so there is one form for every order: the`
              + ` ${t('canonical')} form.` },
            { lines: '22', text: `Computed once. The cache hashes the key on`
              + ` every get.` },
            { lines: '25-30', text: `${k('equals')} and ${k('hashCode')} read`
              + ` the same three fields. The map needs both.` },
          ] })
          + p(`The class with the three fields and no ${k('equals')} compiles`
            + ` and stores. Each new key object is a miss:`)
          + drun('c36-querykey', 'wrong.txt', CHECKS, { from: 1, to: 10 })),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'subkeys', kind: 'practice', covers: ['K18'],
      short: 'Rep: sub-keys',
      nofig: 'a rep: the two shapes are set side by side in the table',
      question: '"Each key has sub-keys." One entry per key, or one per pair?',
      parts: [
        p(`The sentence asks for three things: all values of a key, the value`
          + ` for a pair, and a sub-key deleted. There are two shapes, and the`
          + ` choice is the answer.`),
        table(['', 'one entry per pair', 'one entry per key, holding a map'], [
          [`eviction`, `a sub-key leaves alone; its siblings stay`,
            `the key leaves with all of them`],
          [`a deadline per sub-key`, `free: each is an entry`,
            `a second expiry mechanism inside the value`],
          [`weight`, `per sub-key`, `the map's, recomputed on every change`],
          [`all sub-keys of a key`, `needs an index from a key to its sub-keys`,
            `free: it is the value`],
          [`what changes`, `a key class, and derived state`,
            `nothing in the cache; the value is mutable, which the cache cannot`
              + ` see`],
        ]),
        check({
          q: `Write down what "each key has sub-keys" does not say. Then open.`,
          a: ul([
            `Does deleting the last sub-key delete the key? Here: yes. A key`
              + ` with no sub-keys is not held anywhere.`,
            `One entry or many, for the capacity and for eviction? Here: many.`,
            `Is "all values of a key" ordered? Here: in the order first`
              + ` written.`,
            `With the timestamp card: "the latest for a pair as of a time" is`
              + ` ${k('getAsOf')} on the pair.`,
          ]) }),
        rep({ minutes: 13, card: 'c37-subkeys',
          prompt: `Take the first shape: one entry per pair. Add the key class,`
            + ` and the index from a key to its sub-keys, to a fresh copy.`,
          print: [
            'models.SubKey(String key, String sub), used as the K of the cache.'
              + ' Its text is key/sub.',
            'On services.Cache: List<K> group(Object group) is the live keys of'
              + ' one group, in the order first written. For a SubKey the group is'
              + ' its key.',
            'int removeGroup(Object group) removes every entry of the group and'
              + ' says how many left.',
            'A sub-key that was evicted, expired (swept or not), removed or'
              + ' cleared is not in its group. When the last one leaves, the group'
              + ' is empty.',
            'A write in an open transaction is not in the group; after COMMIT it'
              + ' is. It is used from more than one thread.',
          ] }),
        after('The landing, to open after your attempt',
          p(`The cache must not know ${k('SubKey')}. It knows one small`
            + ` interface, which any key class may implement:`)
          + whole({ card: 'c37-subkeys', file: 'models/Grouped.java' })
          + flow(`The key class is a pair with ${k('equals')} and`
            + ` ${k('hashCode')}, and says its group:`)
          + whole({ card: 'c37-subkeys', file: 'models/SubKey.java' })
          + flow(`Then the same two places as the first card:`)
          + grown({ card: 'c37-subkeys', file: CACHE,
            from: '} else {', to: 'stats.inserts++;',
            notes: [{ from: 'if (key instanceof Grouped g) {', to: '=            }',
              text: `A key that is not grouped costs one type test. That is the`
                + ` neutral default: every earlier cache behaves as before.` }] })
          + flow(`The way out, and the helper it calls, which drops a group`
            + ` when its last member leaves:`)
          + grown({ card: 'c37-subkeys', file: CACHE,
            from: 'private void ungroup(Object group, K key) {', to: '=    }' })
          + p(`${k('removeGroup')} calls the cache's own ${k('erase')} for each`
            + ` member, so each one leaves through ${k('exit()')} and is told.`
            + ` The version that hooks ${k('put')} and ${k('remove')}:`)
          + drun('c37-subkeys', 'wrong.txt', CHECKS, { from: 11, to: 16 })),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'storage', kind: 'practice', covers: ['K18'],
      short: 'Rep: where the values live',
      question: '"Let me choose where values live: heap, disk, remote." Is that inside the cache?',
      parts: [
        p(`The cache keeps a small ${t('handle')} for each key: a number that`
          + ` finds the value. The values are somewhere else, behind an`
          + ` interface. This is a second seam, beside the eviction rule.`),
        figStorage,
        check({
          q: `Write down what "choose where values live" does not say. Then`
            + ` open.`,
          a: ul([
            `Is this a second seam, or a second level? A level is a whole cache`
              + ` with its own capacity. This is one cache whose values are kept`
              + ` elsewhere.`,
            `Who frees a value when its entry is evicted or expires?`,
            `What if a read meets a value that was just freed? Here: a miss.`,
            `What does the capacity count? Here: handles. A budget in the`
              + ` values' bytes needs the weigher to be told each value's size.`,
            `What if the storage fails? Here: the exception reaches the caller,`
              + ` and nothing was put.`,
          ]) }),
        check({
          q: `The first card refused the removal listener. This card uses it.`
            + ` Say why it is right here.`,
          a: `The storage is outside the cache and may be slow: it must not run`
            + ` under the lock. And being a moment late is harmless. A value`
            + ` freed a moment after its entry left was already unreachable.`
            + ` Every exit is told once, so one line frees for every cause.` }),
        rep({ minutes: 13, card: 'c30-storage',
          prompt: `Add the storage seam beside the final cache, from a fresh`
            + ` copy. Open no file of the cache.`,
          print: [
            'repository.Storage<V>: long store(V value); V read(long handle),'
              + ' null if freed; void free(long handle), harmless twice.',
            'repository.HeapStorage<V> implements it in memory, with int size():'
              + ' how many values it holds.',
            'services.StoredCache<K, V>(CacheBuilder<K, Long> builder,'
              + ' Storage<V> storage): put(key, value), put(key, value, ttl),'
              + ' get(key), remove(key), clear(), size().',
            'After any sequence of operations the storage holds exactly as many'
              + ' values as the cache holds entries: evicted, expired, replaced,'
              + ' removed and cleared values are freed.',
            'A put the cache refuses leaves nothing in the storage.',
            'It is used from more than one thread.',
          ] }),
        after('The landing, to open after your attempt',
          whole({ card: 'c30-storage', file: 'repository/Storage.java' })
          + flow(`The class beside the cache. It has a cache; it is not one:`)
          + whole({ card: 'c30-storage', file: 'services/StoredCache.java', notes: [
            { lines: '16-17', text: `The only line that frees. It hears an`
              + ` eviction, an expiry, a removal, a clear, and the old value of`
              + ` a replaced key.` },
            { lines: '25-28', text: `The value is stored before the cache is`
              + ` asked, outside its lock. A refused put tells nobody, so this`
              + ` class looks and frees. This is the cost of ${k('void put')}:`
              + ` the weakness the design already owns, met again.` },
            { lines: '32-35', text: `Two steps, no lock across them. A value`
              + ` freed in between reads as null: a miss.` },
          ] })
          + p(`${k('HeapStorage')} is a concurrent map and a counter, in the`
            + ` card's folder. The version that frees only where it removes:`)
          + drun('c30-storage', 'wrong.txt', CHECKS, { from: 7, to: 22 })),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'together', kind: 'result', covers: ['K18'],
      short: 'All seven, against every exit',
      nofig: 'the section is three recordings of counts; the two places they test are drawn in the first section',
      question: 'Do the seven hold against every way out, and together?',
      parts: [
        p(`Each card's checks, counted by the way in or out they are about.`
          + ` First what the reference answers pass, then what the wrong`
          + ` versions fail. A dot is no check of that kind.`),
        drun(null, 'grid.txt', 'tally.js'),
        p(`Six wrong versions fail where an entry leaves or enters without the`
          + ` caller's ${k('put')} or ${k('remove')}, or is past its deadline. The`
          + ` query key's fails on equality, counted under "other". Then the`
          + ` seven on one tree,`
          + ` ${k('prep/drills/u15/all')}, with the invariant sheet's random`
          + ` operations run over it:`),
        drun(null, 'all.txt', 'run-all.sh'),
        p(`What that last run does not show: the sheet knows nothing of the new`
          + ` operations. It shows the cards broke nothing that was there. What`
          + ` each card adds is checked by its own checks only. Then what each`
          + ` card cost:`),
        drun(null, 'cost.txt', 'make.js'),
        check({
          q: `Two cards have a zero under "files opened". What does that say`
            + ` about where those operations belong?`,
          a: `The query key is a property of the key, and the cache is generic`
            + ` in its key. The storage is outside the cache, fed by an event`
            + ` the cache already sends. Neither is state the cache must agree`
            + ` with under its lock, so neither is inside it. The other five`
            + ` are, and all five are additions: no existing line was`
            + ` rewritten.` }),
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'names', kind: 'result', covers: ['K18'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code shown above',
      question: 'Which patterns and principles did the seven cards use?',
      parts: [
        p(`Each name below has code behind it in a card's folder, and each was`
          + ` built before it is named here.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Open/closed`,
            `the five cards that open ${k('Cache')}`,
            `"Each card is additions at two fixed points. No existing line`
              + ` changes."`,
            `${N('0', null, 'cost.txt')} lines rewritten over seven cards`,
            `claimed for ${k('Cache')} as a file: it is opened, five times. It`
              + ` is closed to rewriting, not to growing`],
          [`Iterator`,
            `${k('coldFirst()')}, and the new ${k('hotFirst()')}`,
            `"The rule hands out its order without showing its lists."`,
            `the n-th item needed no new state`,
            `when the caller needs the n-th in ${k('O(1)')}; then an index kept`
              + ` beside the list is the answer, and a walk is not`],
          [`Interface segregation, by a default method`,
            `${k('hotFirst()')} on ${k('EvictionPolicy')}`,
            `"The interface grew by a method with a body, so the rules that do`
              + ` not care were not touched."`,
            `LFU and CLOCK files unchanged; two rules override it in four lines`
              + ` each`,
            `when the default is wrong for some rule, not just slow; then it`
              + ` must be abstract and every rule must answer`],
          [`Value object`,
            `${k('QueryKey')}, ${k('SubKey')}`,
            `"Equal by what it holds, and fixed once built, so it is safe as a`
              + ` key."`,
            `two orders of one query are one entry; the cache was not opened`,
            `for a thing with an identity that outlives its fields: two users`
              + ` with the same name are not one user`],
          [`Dependency inversion`,
            `${k('Cache')} knows ${k('Grouped')}, not ${k('SubKey')};`
              + ` ${k('StoredCache')} knows ${k('Storage')}, not the heap`,
            `"The cache depends on a one-method interface the key implements."`,
            `any key class can be grouped; a file or a remote store is one`
              + ` class`,
            `when there will only ever be one implementation and no test needs`
              + ` another`],
          [`Composition over inheritance`,
            `${k('StoredCache')} has a ${k('Cache<K, Long>')}`,
            `"It has a cache. It does not extend one, so it shows only the six`
              + ` methods it can keep true."`,
            `no method of ${k('Cache')} can reach a handle around the class`,
            `when the new class really is usable everywhere the old one is;`
              + ` here it is not, its values are another type`],
          [`Observer`,
            `the listener ${k('StoredCache')} sets on ${k('CacheBuilder')}`,
            `"Every exit is told once, after the lock, so one line frees for`
              + ` every cause."`,
            `the storage holds exactly what the cache holds, after four threads`,
            `for state a read must agree with at once: the first card's index,`
              + ` which is why it is not there`],
          [`Strategy`,
            `${k('Storage')} and ${k('HeapStorage')}`,
            `"Where values live is behind an interface the class is handed."`,
            `a second seam with no change to the first`,
            `if the choice never varies: then it is a field, not a seam`],
        ]),
        p(`One name an interviewer may offer that the first five cards do not`
          + ` have: Observer. The index is not a listener of the cache. It is`
          + ` state of the cache, changed in the same hold of the lock as the`
          + ` map.`),
      ],
    },
  ],

  card: {
    one: 'A new read on the finished cache is derived state: one field, one line in'
      + ' write() where an entry enters, one line in exit() where it leaves, one'
      + ' method that reads it under the lock. State of one entry goes on the node'
      + ' and needs no exit line. State outside the cache hangs off the exit event.',
    say: '"I keep it true at the two places every entry passes, the write path and'
      + ' the one way out, so no cause of leaving can miss it. A scan or a count is'
      + ' a peek: it promotes nothing, and it does not return an expired entry."',
    carries: 'The funnel of unit five and decide-then-mutate of unit six: a hook in'
      + ' the mutating half is never reached by a refused write. A default method'
      + ' on the rule, as protects and admit arrived.',
    reverses: 'Until now a concern was added once and the stages grew. Here the'
      + ' product is fixed and you add to it under a clock: the question is not how'
      + ' to build it but where it goes.',
  },
};
