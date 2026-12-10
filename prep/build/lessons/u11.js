'use strict';
// Unit 11: levels of whole caches, in fourteen steps, on the cache of unit ten. Nothing
// is shown finished first: the list of levels, the hand-down, the growth, the move up,
// the outside listener, the move that is not an exit, one key in one level, the deadline
// that travels, the one lock, the graph and the loader above the levels and the times
// each arrive at the step whose run needed them. The stage's files come last.

const {
  c3, c3file, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run,
  stepper, predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');
const src = require('../src');

const S = 'stage-11-levels';
const R = name => 'lab/u11/runs/' + name;
const STEP = (no, file) => `lab/u11/steps/s${no}/${file || 'LeveledCache.java'}`;
const LC = 'services/LeveledCache.java';
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });

// Where a method sits in a file, found by its signature, so no line number is typed.
function span(file, sig, withDoc) {
  const lines = src.readSource(S, file).split('\n');
  const at = lines.findIndex(l => l.includes(sig));
  if (at < 0) throw new Error(`"${sig}" is not in ${file}`);
  const indent = lines[at].match(/^\s*/)[0];
  let end = at;
  while (end < lines.length - 1 && lines[end] !== indent + '}') end++;
  let start = at;
  if (withDoc) {
    while (start > 0 && /^\s*(\/\*\*|\*)/.test(lines[start - 1])) start--;
  }
  return [start + 1, end + 1];
}
const rng = (file, sig) => span(file, sig).join('-');
// One method as it stood at one step beside the same method one step later.
function grew(a, b, sigA, sigB, labelA, labelB) {
  const A = span(STEP(a), sigA, true), B = span(STEP(b), sigB || sigA, true);
  return diffBench({
    broken: { stage: S, file: STEP(a), from: A[0], to: A[1], word: `step ${a}`,
      label: labelA || `step ${a}` },
    fixed: { stage: S, file: STEP(b), from: B[0], to: B[1], word: `step ${b}`,
      label: labelB || `step ${b}` } });
}

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;
const line = (x1, y1, x2, y2, id, extra) => `<line x1="${x1}" y1="${y1}" x2="${x2}"
 y2="${y2}" stroke="currentColor" marker-end="url(#${id})" ${extra || ''}/>`;
const slot = (x, y, name) => box(x, y, 44, 30)
  + `<text x="${x + 22}" y="${y + 20}" text-anchor="middle" ${MONO}>${name}</text>`;

// ---------------------------------------------------------------- the drawings

const figLevels = figure({
  svg: `<svg viewBox="0 0 720 300" role="img" aria-label="Three levels drawn as three
 rows, L1 at the top. Each row is a whole cache with two slots. A put arrives at L1.
 An arrow leads from each level down to the next, labelled: the victim of a full level
 is written into the level below. An arrow leads from L3 up to L1, labelled: a hit lower
 down moves the entry to L1. An arrow leaves L3 to the right, labelled: only here does
 an entry leave, and only this is told to the outside.">
 ${ARROW('lv')}${SVG_G}
 ${box(150, 30, 250, 56)}<text x="162" y="52" font-weight="600">L1</text>
 <text x="162" y="72">a whole cache</text>${slot(280, 43, 'd')}${slot(334, 43, 'e')}
 ${box(150, 120, 250, 56)}<text x="162" y="142" font-weight="600">L2</text>
 <text x="162" y="162">a whole cache</text>${slot(280, 133, 'b')}${slot(334, 133, 'c')}
 ${box(150, 210, 250, 56)}<text x="162" y="232" font-weight="600">L3</text>
 <text x="162" y="252">a whole cache</text>${slot(280, 223, 'a')}
 <text x="20" y="54">put</text>${line(50, 58, 144, 58, 'lv')}
 <text x="20" y="80">get: L1 first</text>
 ${line(300, 86, 300, 116, 'lv')}<text x="312" y="106">its victim</text>
 ${line(300, 176, 300, 206, 'lv')}<text x="312" y="196">its victim</text>
 ${line(420, 238, 420, 62, 'lv', 'stroke-dasharray="5 4"')}
 <text x="434" y="140">a hit lower down</text><text x="434" y="158">moves to L1</text>
 ${line(400, 252, 560, 252, 'lv')}
 <text x="570" y="248">the victim of</text><text x="570" y="266">the last level</text>
 <text x="570" y="284">leaves: told</text>
 </g></svg>`,
  caption: `Three levels after five puts into levels of two. Each row is a cache of unit
ten, built by the same builder, that does not know it is a level. Entries move along the
solid arrows when a level is full and along the dashed one when they are read.`,
});

const figMove = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="A move up in three boxes.
 First box: take. The flag moving is set, the level's remove is called, the level
 reports REMOVED to its listener, and the listener, seeing the flag, keeps the event
 and tells nobody. Second box: the event in hand, holding key, value and deadline.
 Third box: store. The time left is worked out from the deadline and the entry is put
 into L1 with it.">
 ${ARROW('mv')}${SVG_G}
 ${box(20, 30, 250, 170)}
 <text x="36" y="54" font-weight="600">take(key, level)</text>
 <text x="36" y="80" ${MONO}>moving = true</text>
 <text x="36" y="102" ${MONO}>level.remove(key)</text>
 <text x="36" y="124">the level reports REMOVED</text>
 <text x="36" y="146">left() sees moving: keeps it,</text>
 <text x="36" y="166">tells nobody</text>
 <text x="36" y="188" ${MONO}>moving = false</text>
 ${box(310, 70, 130, 90, 'stroke-dasharray="5 4"')}
 <text x="322" y="94" font-weight="600">the event</text>
 <text x="322" y="116" ${MONO}>key, value</text>
 <text x="322" y="138" ${MONO}>expiresAt</text>
 ${box(480, 30, 220, 170)}
 <text x="496" y="54" font-weight="600">store(level, entry)</text>
 <text x="496" y="80">time left = deadline - now</text>
 <text x="496" y="102">none left: an exit, told</text>
 <text x="496" y="124">else put it in the level,</text>
 <text x="496" y="146">with the time left</text>
 ${line(270, 115, 306, 115, 'mv')}${line(440, 115, 476, 115, 'mv')}
 <text x="20" y="228">The entry is in no level between the two boxes. That gap is
 what the lock of step 11 closes.</text>
 </g></svg>`,
  caption: `A move is a take and a store. The level's own report of the take is the
thing carried: it holds the key, the value and, from step 10, the deadline.`,
});

const figLock = figure({
  svg: `<svg viewBox="0 0 720 260" role="img" aria-label="Two drawings side by side.
 Left: one large box, the lock of the leveled cache, with three small boxes inside it,
 the locks of L1, L2 and L3. Every thread enters the large box first and only then any
 small one. Right: a lock per level with no outer lock. Thread UP holds the lock of L2
 and wants the lock of L1. Thread DOWN holds the lock of L1 and wants the lock of L2.
 The two arrows form a ring.">
 ${ARROW('lk')}${SVG_G}
 ${box(20, 30, 310, 190)}
 <text x="36" y="54" font-weight="600">this stage: one lock around the operation</text>
 ${box(50, 76, 250, 34)}<text x="62" y="98">the lock of L1</text>
 ${box(50, 120, 250, 34)}<text x="62" y="142">the lock of L2</text>
 ${box(50, 164, 250, 34)}<text x="62" y="186">the lock of L3</text>
 <text x="20" y="244">outer first, then one level at a time: one order, no ring</text>
 ${box(400, 76, 120, 34)}<text x="412" y="98">lock of L1</text>
 ${box(400, 164, 120, 34)}<text x="412" y="186">lock of L2</text>
 <text x="400" y="54" font-weight="600">a lock per level, no outer lock</text>
 <text x="560" y="88">DOWN holds L1,</text><text x="560" y="106">wants L2</text>
 <text x="560" y="176">UP holds L2,</text><text x="560" y="194">wants L1</text>
 ${line(430, 112, 430, 160, 'lk')}${line(490, 162, 490, 114, 'lk')}
 <text x="400" y="244">two orders: a ring, and the JVM reports it</text>
 </g></svg>`,
  caption: `Lock order across levels. With one lock around each operation, a level's
lock is only ever taken by the thread that already holds the outer one, so no two threads
can hold level locks in opposite orders.`,
});

// Level names, costs and invariant ids are literals, not measurements: set them as code
// wherever they stand in running text.
function literals(html) {
  let depth = 0;
  return html.split(/(<[^>]+>)/).map(tok => {
    if (tok.startsWith('<')) {
      const m = tok.match(/^<(\/?)(code|pre|script|svg|data|button|dfn)\b/);
      if (m) depth += m[1] ? -1 : 1;
      return tok;
    }
    if (depth > 0) return tok;
    return tok.replace(/\bL[1-9]\b|\bO\([A-Z1](?: x [A-Z])?\)|\bI1[89]\b/g,
      s => `<code>${s}</code>`);
  }).join('');
}

const UNCHANGED = [
  'BytesMain.java', 'DepEvictMain.java', 'DependMain.java', 'ExitsMain.java',
  'ExpiryMain.java', 'LoadingMain.java', 'RulesMain.java', 'StoreMain.java',
  'ThreadsMain.java',
  'models/Audit.java', 'models/CacheStats.java', 'models/Clock.java',
  'models/DependencyGraph.java', 'models/ExpiryHeap.java', 'models/Load.java',
  'models/ManualClock.java', 'models/Node.java', 'models/NodeList.java',
  'models/RemovalCause.java', 'models/StoreWrite.java',
  'repository/MapStore.java', 'repository/Store.java',
  'services/Cache.java', 'services/CacheBuilder.java',
  'strategies/ClockPolicy.java', 'strategies/EvictionPolicy.java',
  'strategies/ExpireAfterAccess.java', 'strategies/ExpireAfterWrite.java',
  'strategies/ExpiryPolicy.java', 'strategies/FifoPolicy.java',
  'strategies/LeastImpactPolicy.java', 'strategies/LfuPolicy.java',
  'strategies/Loader.java', 'strategies/LruPolicy.java',
  'strategies/ParentGuardPolicy.java', 'strategies/Policies.java',
  'strategies/PolicyWrapper.java', 'strategies/RemovalListener.java',
  'strategies/Weigher.java', 'strategies/WriteBehind.java',
  'strategies/WritePolicy.java', 'strategies/WriteThrough.java',
  'lab/oracle/Invariants.java',
];

module.exports = {
  repMinutes: 40,
  lede: `You hold the cache of unit ten: one lock, expiry, one way out, a loader, a
store behind, dependencies, and an eviction that knows the graph. A full cache still
throws its victim away. An interviewer now says "make it multi-level, with as many
levels as it takes". Fourteen small steps stack whole caches as levels without changing one line of
the cache itself. Every step is a program that was run, every name arrives at the step
that needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'drop', kind: 'mechanism', covers: ['K11'],
      short: 'A full cache throws its victim away',
      nofig: 'one run of three lines; the levels are drawn in the next section, where'
        + ' they first exist',
      question: 'What happens to the entry that does not fit?',
      parts: [
        { part: 'step1', title: 'Step 1: the cache as it stands',
          html:
          p(`Start from the cache of unit ten and change nothing. Two slots, three`
            + ` puts: ${k('a')}, ${k('b')}, ${k('c')}.`)
          + predict({ id: 'p-s1',
            q: `What does the listener hear, and what does ${k('get a')} return`
              + ` afterwards?`,
            keys: 'evict|null|miss',
            a: `${k('EVICTED a=A')}, and then ${k('null')}. The cache made room the`
              + ` only way it knows: the coldest entry left.` })
          + stepRun(1)
          + predict({ id: 'p-s1b',
            q: `Is that eviction a fault in the cache of unit ten?`,
            keys: 'no|not',
            a: `No. It was told to hold two entries and it holds two. The loss is`
              + ` in what the caller pays next.` })
          + predict({ id: 'p-s1c',
            q: `Name one place a victim could go that is slower than this cache`
              + ` and still faster than its source.`,
            keys: 'cache|second|bigger|disk|level',
            a: `A second, bigger cache. A slower one can afford more slots.` })
          + p(`The cache did its job. But whoever reads ${k('a')} next pays the full`
            + ` price of getting it again, a database call or a computation, although`
            + ` the value existed a moment ago. A cheaper answer exists between "in`
            + ` the fast cache" and "gone": keep it somewhere bigger and slower.`)
          + check({
            q: `Unit five gave the cache a listener that is told of every exit. Could`
              + ` the caller build the second, slower cache out of that, by hand?`,
            a: `Yes: a listener that writes each evicted entry into a second cache.`
              + ` That is the idea of this whole unit. What the caller cannot do by`
              + ` hand is everything that follows from it: read both in order, keep a`
              + ` key in one of them only, carry a deadline across, and make the pair`
              + ` safe for threads. So it becomes a class.` })
          + say(`A single cache drops what does not fit: here ${n('1', S, R('s1.txt'))}`
            + ` entry was evicted and the next read of it was a miss. Levels give the`
            + ` victim a second, slower place to live.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'list', kind: 'mechanism', covers: ['V10.01', 'K11'],
      short: 'A list of whole caches; a victim moves down; a level when it is needed',
      question: 'What is a level, and how does an entry get to the second one?',
      parts: [
        p(`A ${t('cache level', 'level')} is a whole cache. Not a map with a number on it: a cache`
          + ` with its own capacity, its own eviction rule, its own lock, built by`
          + ` the same ${k('CacheBuilder')} as every cache so far. ${k('L1')} is the`
          + ` first one asked. The class that holds them is the`
          + ` ${t('leveled cache')}. The earlier preparation built two fixed tiers,`
          + ` memory and disk: ${c3('u35', 'tiers', 'the two-tier cache')}. Here the`
          + ` number of levels is not fixed and every level is the same kind of`
          + ` thing.`),
        { part: 'step2', title: 'Step 2: the list, a write to the first, a read down',
          html:
          p(`The smallest thing that can be called levels: a list of caches, a`
            + ` ${k('put')} that writes to the first, a ${k('get')} that asks each in`
            + ` turn. What a level IS has to be said per level, so it is data: a`
            + ` ${k('LevelSpec')} with a capacity and the name of a rule, handed in`
            + ` as a function from the level's number to its spec. Here is the whole`
            + ` class.`)
          + fileBench({ stage: S, file: STEP(2), notes: [
            { lines: rng(STEP(2), 'public final class LeveledCache').split('-')[0]
              + '-' + (span(STEP(2), 'public LeveledCache(')[0] - 2),
              text: `A list of caches, and how to make the next one. Nothing else is`
                + ` state.` },
            { lines: rng(STEP(2), 'private void addLevel()'),
              text: `${k('CacheBuilder')} from unit three, used as any caller would`
                + ` use it. The level does not know it is a level.` },
            { lines: rng(STEP(2), 'public V get(K key)'),
              text: `Top level first. Each level's own ${k('get')} is O(1), so this`
                + ` is O(L) for L levels.` },
            { lines: rng(STEP(2), 'public void put(K key, V value)'),
              text: `A write goes to L1 and nowhere else.` },
          ] })
          + predict({ id: 'p-s2',
            q: `Three levels of two entries each, and three puts. Which levels hold`
              + ` an entry afterwards?`,
            keys: 'L1|first|one|only',
            a: `Only the first. Nothing in this class ever writes to another.` })
          + flow(`Three levels of two entries each, and three puts.`)
          + stepRun(2)
          + p(`The levels exist and are asked, in order. But L1 still drops its`
            + ` victim, exactly as in step 1, and the two levels under it were never`
            + ` given anything: the read asked ${n('3', S, R('s2.txt'))} levels to`
            + ` find nothing.`) },
        { part: 'step3', title: 'Step 3: what a full level pushes out goes to the next',
          html:
          p(`The piece that connects two levels already exists, and it is unit`
            + ` five's: a level tells its listener about every exit, after its own`
            + ` lock is released. So each level is built with a listener, and the`
            + ` listener is this class. It needs to know WHICH level is speaking, so`
            + ` the level's number is captured when the level is built. Handing a`
            + ` victim to the level below is called ${t('demotion')}.`)
          + predict({ id: 'p-s3',
            q: `A level must tell this class about its victim. Which part of the`
              + ` cache, built in an earlier unit, already tells someone?`,
            keys: 'listener|removal|observer',
            a: `The removal listener of unit five. It is told of every exit, with`
              + ` the key, the value and the cause.` })
          + grew(2, 3, 'private void addLevel()')
          + flow(`and the method the listener calls, new in this step.`)
          + fileBench({ stage: S, file: STEP(3), notes: [
            { lines: rng(STEP(3), 'private void left(int index'),
              text: `Only an eviction is handed down. The put into the next level`
                + ` can evict there, which calls this method again for that level:`
                + ` the cascade is the levels' own listeners, not a loop here.` },
          ] })
          + flow(`The same three levels, five puts.`)
          + stepRun(3)
          + figLevels
          + check({
            q: `The fifth put pushed ${k('c')} into L2, which was full, and L2`
              + ` pushed ${k('a')} into L3. Which line of ${k('left')} ran the second`
              + ` hand-down?`,
            a: `The same one. L2's ${k('put')} evicted ${k('a')} and, after L2's`
              + ` lock was released, told L2's listener, which is ${k('left')} with`
              + ` the index of L2. One put can travel down every level; the cost is`
              + ` one write per level it reaches, O(L) at worst.` })
          + p(`Five entries are held and the oldest is still answered. The second`
            + ` half of the run shows the waste: a cache holding`
            + ` ${n('1', S, R('s3.txt'))} entry built ${n('3', S, R('s3.txt'))} levels`
            + ` for it.`) },
        { part: 'step4', title: 'Step 4: a level is built when the one above it overflows',
          html:
          p(`The briefs that ask for this say it in one line: a maximum number of`
            + ` levels, start with one, grow. The constructor makes one level. The`
            + ` moment the LAST level evicts and one more is allowed, the next is`
            + ` made, and the victim goes into it. The limit has to be remembered,`
            + ` so ${k('maxLevels')} becomes a field here.`)
          + predict({ id: 'p-s4',
            q: `Up to three levels of two, starting with one. After how many puts`
              + ` does the second level exist?`,
            keys: '3|three|third',
            a: `Three. The third put is the first that finds the one level full.` })
          + grew(3, 4, 'private void left(int index')
          + flow(`and the constructor stops building all of them.`)
          + grew(3, 4, 'public LeveledCache(')
          + flow(`Up to three levels of two entries, five puts, and the number of`
            + ` levels after each one.`)
          + stepRun(4)
          + p(`The count of levels went ${n('1, 1, 2, 2, 3', S, R('s4.txt'))} over`
            + ` five puts. The second half of the run is the next need: ${k('a')} was`
            + ` read ${n('3', S, R('s4.txt'))} times and is still in the last level.`
            + ` Every read of the entry most in use asks two levels in vain first.`)
          + say(`Each level is a whole cache built by the same builder, and it does`
            + ` not know it is a level. A full level does not drop its victim: its`
            + ` removal listener writes the victim into the level below, and the`
            + ` last level makes a new one while the limit allows. Five puts into`
            + ` levels of two grew the levels ${n('1, 1, 2, 2, 3', S, R('s4.txt'))}.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'promote', kind: 'mechanism', covers: ['V10.01', 'K11'],
      short: 'A hit lower down moves the entry up',
      nofig: 'four lines in one method, shown as a diff; the arrow they add is the'
        + ' dashed one in the drawing of the section above',
      question: 'Where should an entry be after it was found in the last level?',
      parts: [
        { part: 'step5', title: 'Step 5: remove it there, write it at the top',
          html:
          p(`An entry that is read is in use, and L1 is where entries in use`
            + ` belong. So a hit at a lower level takes the entry out of that level`
            + ` and writes it to L1. Moving an entry up is called`
            + ` ${t('promotion')}. The write to L1 may push L1's own victim down,`
            + ` through the listener of step 3: nothing new is needed for that.`)
          + predict({ id: 'p-s5a',
            q: `A hit in the last level. Which two calls on the levels move the`
              + ` entry to the top?`,
            keys: 'remove|put',
            a: `A ${k('remove')} on the level that holds it, then a ${k('put')} on`
              + ` the first level.` })
          + grew(4, 5, 'public V get(K key)')
          + predict({ id: 'p-s5',
            q: `L1 holds ${k('d, e')}, L2 ${k('b, c')}, L3 ${k('a')}. After`
              + ` ${k('get a')}, which key is in L3?`,
            keys: 'b',
            a: `${k('b')}. ${k('a')} goes to L1, which pushes ${k('d')} to L2, which`
              + ` pushes ${k('b')} to L3: the slot ${k('a')} left.` })
          + stepRun(5)
          + predict({ id: 'p-s5c',
            q: `Six slots are full and a seventh key is written. No level may be`
              + ` added. Who can be told that an entry left?`,
            keys: 'nobody|no one|none|nothing',
            a: `Nobody. This class has no listener of its own yet.` })
          + p(`The second half of the run fills all six slots and writes a seventh`
            + ` key. The last level is full and may not grow, so its victim leaves`
            + ` the levels altogether: ${n('1', S, R('s5.txt'))} entry left and`
            + ` ${n('0', S, R('s5.txt'))} listeners heard it, because this class has`
            + ` no listener of its own to tell. The cache of unit five promised that`
            + ` every exit is told once. That promise is now broken one layer up.`)
          + check({
            q: `Some briefs say "a read writes the value into ALL higher levels"`
              + ` instead. What does that version give up?`,
            a: `One key in one level. A copy in every level above means a write or a`
              + ` delete has to find and fix every copy, and the levels together`
              + ` hold fewer different keys. This design moves the entry; if the`
              + ` interviewer asks for copies, the change is in the two lines of the`
              + ` hit, and the delete already asks every level.` })
          + say(`A read goes down the levels until it finds the key, and a hit lower`
            + ` down moves the entry to L1, so what is in use is found first. In the`
            + ` run ${n('1', S, R('s5.txt'))} entry left the levels and nobody was`
            + ` told, which is the next thing to fix.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'move', kind: 'mechanism', covers: ['V10.01', 'F18', 'K11'],
      short: 'The outside listener, and a move that is not an exit',
      question: 'Who is told when an entry changes level, and who when it leaves?',
      parts: [
        { part: 'step6', title: 'Step 6: one listener, above the levels',
          html:
          p(`The caller's listener cannot be given to a level: a level would tell`
            + ` it about every victim, and a victim that moves down has not left.`
            + ` It is kept here, once, and ${k('left')} decides: an eviction that`
            + ` can be handed down is handed down; everything else a level reports`
            + ` is passed on.`)
          + predict({ id: 'p-s6a',
            q: `Could the caller's listener simply be given to the last level?`,
            keys: 'no|not|remove|delete',
            a: `No. A delete of a key in the first level is an exit too, and the`
              + ` last level never sees it. And the last level changes as levels`
              + ` are added.` })
          + grew(5, 6, 'private void left(int index')
          + flow(`with the method that passes it on.`)
          + fileBench({ stage: S, file: STEP(6), notes: [
            { lines: rng(STEP(6), 'private void exited('),
              text: `Named for what it means: the entry is in no level any more.` },
          ] })
          + predict({ id: 'p-s6',
            q: `Five puts, then ${k('get a')}, which moves ${k('a')} from L3 to L1`
              + ` with the two lines of step 5. What does the outside listener hear`
              + ` during that get?`,
            keys: 'removed|REMOVED',
            a: `${k('REMOVED a=A')}. The move up calls L3's ${k('remove')}; L3`
              + ` reports a removal, as it must; it is not an eviction, so`
              + ` ${k('left')} passes it on.` })
          + stepRun(6)
          + p(`${n('1', S, R('s6.txt'))} real exit was told, and that is right. But`
            + ` ${n('1', S, R('s6.txt'))} move was told as an exit: the outside`
            + ` heard that ${k('a')} was removed while ${k('a')} sits in L1. A`
            + ` caller that closes a connection in its listener has just closed one`
            + ` that is still in the cache.`) },
        { part: 'step7', title: 'Step 7: mark the move',
          html:
          p(`The level cannot be asked to stay quiet: it is a whole cache and does`
            + ` not know it is being used as a level. What this class can do is`
            + ` know that IT started the removal. A flag, ${k('moving')}, is set`
            + ` around the level's ${k('remove')}. While it is set, ${k('left')}`
            + ` keeps the level's report in ${k('carried')} instead of acting on`
            + ` it. The two halves of a move get names: ${k('take')} brings an entry`
            + ` out of a level without it counting as an exit and returns the`
            + ` level's report of it; ${k('store')} puts a carried entry into a`
            + ` level.`)
          + predict({ id: 'p-s7',
            q: `The level's report of a move arrives in ${k('left')}. What must`
              + ` ${k('left')} know to stay quiet about it?`,
            keys: 'flag|moving|started|who',
            a: `That this class started the removal itself. A flag set around the`
              + ` call says so.` })
          + check({
            q: `Why not compare causes instead: treat every ${k('REMOVED')} as a`
              + ` move?`,
            a: `Because a caller's delete is also reported as ${k('REMOVED')}, and`
              + ` that one is a real exit. The cause says what the level did. It`
              + ` cannot say who asked.` })
          + fileBench({ stage: S, file: STEP(7), notes: [
            { lines: rng(STEP(7), 'private RemovalEvent<K, V> take('),
              text: `The flag is cleared in ${k('finally')}: a level that threw`
                + ` would otherwise leave every later exit swallowed.` },
            { lines: rng(STEP(7), 'private void store('),
              text: `One line for now. Step 10 is the reason it takes the whole`
                + ` event and not a key and a value.` },
            { lines: rng(STEP(7), 'private void left(int index'),
              text: `The first test. A report that arrives while a move is in`
                + ` progress is the move; it is kept and nobody is told.` },
          ] })
          + flow(`The read becomes one line, ${k('store(0, take(key, i))')}, and the`
            + ` hand-down in ${k('left')} uses the same ${k('store')}.`)
          + grew(6, 7, 'public V get(K key)')
          + figMove
          + flow(`The run of step 6 again, on this version, and then one more write.`)
          + stepRun(7)
          + p(`The move told the outside ${n('0', S, R('s7.txt'))} events. The`
            + ` second half writes ${k('b')} again while ${k('b')} sits in L3: the`
            + ` new value went to L1 and the old one stayed where it was, so`
            + ` ${k('b')} was in ${n('2', S, R('s7.txt'))} levels. Later the old`
            + ` copy was evicted and the outside was told ${k('EVICTED b=B')} while`
            + ` ${k('b')} is still held.`)
          + say(`The caller's listener is kept once, above the levels, and hears`
            + ` only real exits. A move between levels is marked while it happens:`
            + ` the level's report of it is kept as the thing being carried, and the`
            + ` outside is told nothing. In the run a move told`
            + ` ${n('0', S, R('s7.txt'))} events.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'one', kind: 'mechanism', covers: ['F18', 'K11'],
      short: 'One key, one level',
      nofig: 'two short methods shown whole beside their notes; the state they'
        + ' protect is stepped in the section with the stepper',
      question: 'What must a write and a delete do about a key that sits lower down?',
      parts: [
        { part: 'step8', title: 'Step 8: a write takes the lower copy out first; a delete asks every level',
          html:
          p(`The rule the last run broke, stated once: a key is live in at most one`
            + ` level. A read keeps it, because a move is a take and then a store.`
            + ` A write has to be taught it: before writing to L1, take the key out`
            + ` of any lower level that holds it. And the cache has had no delete at`
            + ` all so far; the key may be anywhere, so a delete asks every level.`)
          + predict({ id: 'p-s8a',
            q: `A key sits in the third level and is written again. In which order`
              + ` must the two things happen: write to the top, take the old copy`
              + ` out?`,
            keys: 'take|first|out|remove',
            a: `Take the old copy out first. Then at no moment are there two.` })
          + predict({ id: 'p-s8b',
            q: `A delete of a key. How many levels must be asked?`,
            keys: 'all|every|each',
            a: `Every one. The key is in at most one, and nothing says which.` })
          + check({
            q: `${k('put')} asks each lower level ${k('containsKey')} before it`
              + ` takes. Why not call ${k('take')} on every level without asking?`,
            a: `It would work: a level that does not hold the key reports nothing.`
              + ` Asking first keeps a write of a new key from paying a removal on`
              + ` every level, and it tells ${k('put')} whether a lower copy`
              + ` existed, which the step of the graph needs.` })
          + fileBench({ stage: S, file: STEP(8), notes: [
            { lines: rng(STEP(8), 'public void put(K key, V value)'),
              text: `${k('containsKey')} does not count as a use, so asking a level`
                + ` does not disturb its order. O(L) lookups, then the write.` },
            { lines: rng(STEP(8), 'public V remove(K key)'),
              text: `Not a move: ${k('moving')} is not set, so the level's`
                + ` ${k('REMOVED')} goes out through ${k('left')} to the outside.`
                + ` O(L).` },
          ] })
          + predict({ id: 'p-s8',
            q: `${k('b')} is in L3 with the value ${k('B')}. After ${k('put b=B2')},`
              + ` is the outside told ${k('REPLACED b=B')}?`,
            keys: 'no|nothing|not',
            a: `No. The old copy was taken out as a move, which tells nobody, and`
              + ` L1 saw a key it did not hold, so to L1 it was an insert. A put of`
              + ` a key that is IN L1 is told as ${k('REPLACED')}, by L1 itself.`
              + ` That is a difference between the two cases a caller can see.` })
          + stepRun(8)
          + p(`After the write ${k('b')} is in ${n('1', S, R('s8.txt'))} level, and`
            + ` the delete found ${k('c')} in L3 and told it once. This class has`
            + ` no put with a time to live, which is the next step.`)
          + say(`A key is live in at most one level. A read moves it, a write takes`
            + ` any lower copy out before writing to L1, and a delete asks every`
            + ` level. The oracle checks it after every operation as invariant I18.`,
          { from: 'kit practice' }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'deadline', kind: 'mechanism', covers: ['V10.01', 'K11'],
      short: 'A deadline travels with the entry',
      nofig: 'one method shown as a diff, and two runs of two lines each on a clock'
        + ' moved by hand',
      question: 'What happens to a time to live when the entry changes level?',
      parts: [
        { part: 'step9', title: 'Step 9: a put with a time to live',
          html:
          p(`Unit three gave an entry a deadline, read from an injected clock.`
            + ` Levels must read the SAME clock, or a test cannot move time for all`
            + ` of them at once; so the clock becomes a constructor argument and is`
            + ` handed to each level's builder. ${k('put(key, value, ttl)')} passes`
            + ` the time to live to L1.`)
          + predict({ id: 'p-s9a',
            q: `Each level could be built with the system clock. What breaks?`,
            keys: 'test|move|hand|time',
            a: `A test could no longer move time by hand, and two levels could`
              + ` disagree about whether an entry is dead.` })
          + grew(8, 9, 'private void addLevel()')
          + predict({ id: 'p-s9b',
            q: `An entry with ten ticks to live is handed down by ${k('store')},`
              + ` which calls a plain ${k('put')}. When does it expire below?`,
            keys: 'never|not|no',
            a: `Never. A plain ${k('put')} makes an entry with no deadline.` })
          + flow(`Two levels of one entry each, and an entry with ten ticks to live.`)
          + stepRun(9)
          + p(`In L1 the entry expired on time. Handed down, it was still answered`
            + ` ${n('1010', S, R('s9.txt'))} ticks on. ${k('store')} wrote it into`
            + ` L2 with a plain ${k('put')}: a new entry, with no deadline. Demotion`
            + ` turned a ten-tick entry into one that never expires.`) },
        { part: 'step10', title: 'Step 10: the deadline rides in the event',
          html:
          p(`${k('store')} is handed the level's report of the entry. If that`
            + ` report carried the deadline, ${k('store')} could work out the time`
            + ` left. So the event grows one field, ${k('expiresAt')}, copied from`
            + ` the node when the event is made. This is the one change this stage`
            + ` makes to a file of an earlier stage, and it adds; it rewrites`
            + ` nothing.`)
          + grew(9, 10, 'private void store(')
          + predict({ id: 'p-s10',
            q: `${k('t')} has ten ticks. It is handed down at once and read nine`
              + ` ticks later, which moves it up. How long does it live in L1 after`
              + ` that?`,
            keys: '1|one',
            a: `One tick. It came up with what it had left. A fresh ten would let a`
              + ` busy entry live for ever by bouncing between levels.` })
          + stepRun(10)
          + check({
            q: `In ${k('store')}, an entry with no time left is passed to`
              + ` ${k('exited')} and not stored. When can an entry reach`
              + ` ${k('store')} already dead?`,
            a: `When a level evicts an entry whose deadline has passed but which`
              + ` nobody read, so the level never noticed. In the run of meetings`
              + ` further down, the level noticed first and reported`
              + ` ${k('EXPIRED')} itself; ${k('store')}'s test is the guard for the`
              + ` case where it does not. Either way a dead entry is not handed`
              + ` down.` })
          + say(`The removal event carries the entry's deadline, so an entry that`
            + ` changes level is stored with the time it has left, not a fresh`
            + ` one. Handed down and moved up at tick nine of ten, it expired`
            + ` ${n('1', S, R('s10.txt'))} tick later.`,
          { from: 'measured', stage: S, run: R('s10.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'lock', kind: 'mechanism', covers: ['F18', 'F19', 'K11'],
      short: 'One lock around a move',
      question: 'What can a second thread see while an entry is between two levels?',
      parts: [
        { part: 'step11', title: 'Step 11: the gap, forced, and the lock that closes it',
          html:
          p(`Every level is thread-safe on its own, from unit four. The leveled`
            + ` cache of step 10 is not: a move is a take from one level and a`
            + ` store into another, and between the two the entry is in neither.`
            + ` To see it, thread A is stopped exactly there. The lab's clock holds`
            + ` any thread at the moment ${k('store')} reads the time; nothing is`
            + ` timed and nothing sleeps. Then B, a second thread, reads the same`
            + ` key.`)
          + predict({ id: 'p-s11',
            q: `${k('t')} is in L2. A has taken it out and is held before storing`
              + ` it in L1. What does B's ${k('get t')} return on the version with`
              + ` no lock?`,
            keys: 'null|miss|nothing',
            a: `${k('null')}: a miss on a key the cache holds. With a loader behind`
              + ` it, B would now load ${k('t')} and write it to L1, and when A`
              + ` goes on there are two writes of the same key racing.` })
          + stepRun(11)
          + predict({ id: 'p-s11b',
            q: `With one lock around each operation, what does B do while A is`
              + ` held inside its move?`,
            keys: 'wait|block|park',
            a: `It waits for the lock. When A has finished, B finds the key in the`
              + ` first level.` })
          + predict({ id: 'p-s11c',
            q: `The caller's listener is called from ${k('exited')}. With the lock`
              + ` in, what is wrong with that?`,
            keys: 'lock|under|held|caller',
            a: `The caller's code would run with the lock held. A slow listener`
              + ` would stop every thread, and one that calls back in could hang.` })
          + p(`Without the lock B saw ${k('t')} in ${n('0', S, R('s11.txt'))}`
            + ` levels. The fix is one lock in this class, taken by every public`
            + ` method for the whole operation. A level's own lock is then only`
            + ` ever taken by the thread that holds this one.`)
          + grew(10, 11, 'public V get(K key)')
          + flow(`A lock brings a duty with it, the one unit five met: the caller's`
            + ` listener must not run under it. So ${k('exited')} stops calling the`
            + ` listener and queues the event; ${k('deliver')} hands the queue over`
            + ` after the lock is released, which is why it sits in every`
            + ` ${k('finally')} after the ${k('unlock')}.`)
          + fileBench({ stage: S, file: STEP(11), notes: [
            { lines: rng(STEP(11), 'private void exited('),
              text: `Under the lock: only remember it.` },
            { lines: rng(STEP(11), 'private void deliver()'),
              text: `Takes the queue under the lock, calls the listener with the`
                + ` lock released. The first test also returns if this thread`
                + ` still holds the lock; no run in this stage reaches that half`
                + ` of the test.` },
          ] })
          + figLock
          + check({
            q: `${k('left')} is called by a level, after the level released its own`
              + ` lock. Which lock does the thread hold when ${k('left')} runs?`,
            a: `This class's lock, always: a level is only ever called from inside`
              + ` one of this class's locked methods. So ${k('moving')},`
              + ` ${k('carried')} and the queue of events need no lock of their`
              + ` own.` })
          + say(`One lock around each operation of the leveled cache keeps a move`
            + ` from being seen half done, and fixes the lock order: this lock,`
            + ` then one level's. Forced without it, a second thread saw the key in`
            + ` ${n('0', S, R('s11.txt'))} levels; with it the thread waited and`
            + ` read the value. The cost is that two reads of different levels no`
            + ` longer run at the same time.`,
          { from: 'measured', stage: S, run: R('s11.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'above', kind: 'mechanism', covers: ['V10.01', 'K11'],
      short: 'The dependencies and the loader, once, above the levels',
      nofig: 'two runs, each with its need first, and the added methods shown whole'
        + ' beside their notes',
      question: 'Which parts of a cache cannot live inside a level?',
      parts: [
        p(`A level is a whole cache, so it HAS a dependency graph and it CAN be`
          + ` given a loader. Both are wrong inside a level, for the same reason`
          + ` the listener was: each is about the key's life in the whole cache,`
          + ` and a level sees only its own part of it.`),
        { part: 'step12', title: 'Step 12: one graph over all the levels',
          html:
          p(`Unit nine's rule: an edge joins two live entries, or it is refused.`
            + ` With ${k('base')} in L2 and ${k('derived')} in L1, no single level`
            + ` holds both, so no level's graph can take the edge. The first two`
            + ` lines of the run below show that on two caches of unit ten. The`
            + ` graph has to sit where both entries are visible: here. It is the`
            + ` ${k('DependencyGraph')} of unit nine, unchanged, used a second`
            + ` time.`)
          + predict({ id: 'p-s12a',
            q: `${k('base')} is in the second level and ${k('derived')} in the`
              + ` first. Each level has its own graph. Which of them can hold the`
              + ` edge?`,
            keys: 'neither|none|no',
            a: `Neither. Each refuses an edge to a key it does not hold.` })
          + fileBench({ stage: S, file: STEP(12), notes: [
            { lines: rng(STEP(12), 'public void addDependency('),
              text: `"Live" now means: in some level. ${k('levelOf')} asks each.` },
            { lines: rng(STEP(12), 'private void exited('),
              text: `A real exit takes what was computed from it along, and the`
                + ` graph forgets the key. A replaced value keeps its own edges.` },
            { lines: rng(STEP(12), 'private void dropDependents('),
              text: `The dependents in the graph's order. Each is taken out of`
                + ` whichever level holds it, as a move, and the outside is told`
                + ` ${k('DEPENDENCY')} by an event made here: no level saw that`
                + ` removal as an exit, so the event needs a constructor that does`
                + ` not start from a node. O(D x L) for D dependents.` },
          ] })
          + flow(`One more line is needed in ${k('put')}. A key replaced IN L1 is`
            + ` reported by L1 as ${k('REPLACED')} and reaches ${k('exited')}. A key`
            + ` that was taken from a lower level is not reported at all, so`
            + ` ${k('put')} remembers that it happened and drops the dependents`
            + ` itself.`)
          + grew(11, 12, 'public void put(K key, V value, long ttl)')
          + flow(`The need first, on two plain caches, and then the leveled cache of`
            + ` this step.`)
          + stepRun(12) },
        { part: 'step13', title: 'Step 13: one loader behind all the levels',
          html:
          p(`Give the loader to L1 and L1 loads on its own miss, although the key`
            + ` sits one level down: the first two lines of the next run do exactly`
            + ` that on two caches of unit ten, and end with the key in both. A`
            + ` miss has to mean a miss at EVERY level. So the loader is kept here,`
            + ` and the read reaches it only after the loop over the levels. The`
            + ` single flight is unit seven's, with the same ${k('Load')} class:`
            + ` one thread loads, with the lock released; the rest wait for it; a`
            + ` write or a delete that overtakes the load keeps its result from`
            + ` being stored.`)
          + predict({ id: 'p-s13a',
            q: `The first level is given a loader. A key sits in the second level`
              + ` and is read through the first. What does the first level do?`,
            keys: 'load',
            a: `It loads. To the first level alone, that read is a miss.` })
          + predict({ id: 'p-s13b',
            q: `Three reads: one of a key in the second level, then two of a key`
              + ` in no level. How many times should the loader run?`,
            keys: '1|one|once',
            a: `Once. The first read is a hit. The second loads and stores. The`
              + ` third is a hit on what was stored.` })
          + fileBench({ stage: S, file: STEP(13), notes: [
            { lines: rng(STEP(13), 'public V get(K key)'),
              text: `Under the lock: only decide who loads. The loader is the`
                + ` caller's code and never runs here.` },
            { lines: rng(STEP(13), 'private V finishLoad('),
              text: `The leader loads with no lock held, then locks to store into`
                + ` L1. A failed load is forgotten, so the next read tries again.` },
            { lines: rng(STEP(13), 'private void overtake('),
              text: `Called first thing by ${k('put')} and ${k('remove')}.` },
          ] })
          + flow(`The need first, on two plain caches, and then three reads on this`
            + ` step's cache.`)
          + stepRun(13)
          + check({
            q: `${k('finishLoad')} stores the loaded value with a plain`
              + ` ${k('levels.get(0).put')}, not through this class's ${k('put')}.`
              + ` Why is the loop over the lower levels not needed there?`,
            a: `The load only started because every level missed, and any write of`
              + ` the key since then marked the load as overtaken, in which case`
              + ` nothing is stored. So no lower level can hold the key at that`
              + ` point.` })
          + say(`The loader, the dependency graph and the caller's listener are`
            + ` kept once, above the levels, because each is about the key's life`
            + ` in the whole cache. Only a miss at every level loads: in the run,`
            + ` three reads made ${n('1', S, R('s13.txt'))} load.`,
          { from: 'measured', stage: S, run: R('s13.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'stats', kind: 'mechanism', covers: ['V10.02', 'K11'],
      short: 'What a read cost, and the average of the last N',
      nofig: 'the ring of the last N times is a five-slot array; its file is shown'
        + ' whole in the result section with a note on the one line that wraps',
      question: 'How does each level report its last N reads and writes?',
      parts: [
        { part: 'step14', title: 'Step 14: a time per level, and a ring of the last N',
          html:
          p(`The question gives each level a read time and a write time, and asks`
            + ` two things: what did this operation cost, and what is each level's`
            + ` average over its last N reads and writes. So what a level IS grows`
            + ` by two facts, and ${k('LevelSpec')} moves into ${k('models/')} with`
            + ` four fields. What a level was ASKED TO DO is a second small class,`
            + ` ${k('LevelStats')}: two arrays of N slots, written round and round,`
            + ` so the oldest time is overwritten by the newest. That is a`
            + ` ${t('ring buffer')}, and N is how many it remembers.`)
          + p(`In the leveled cache, every read of a level calls`
            + ` ${k('stats.get(i).read()')} and every write`
            + ` ${k('stats.get(i).write()')}; each returns the time it took, and`
            + ` ${k('elapsed')} adds them up for the operation in progress.`)
          + predict({ id: 'p-s14b',
            q: `A put into a full first level, with room below. Which levels are`
              + ` written?`,
            keys: 'two|2|both|first|second',
            a: `Two. The first, for the new entry, and the second, for the victim.` })
          + predict({ id: 'p-s14a',
            q: `The last five times are kept in an array of five. Where does the`
              + ` sixth go?`,
            keys: 'first|0|zero|oldest|over',
            a: `Into the first slot, over the oldest. The count modulo five is the`
              + ` slot.` })
          + grew(13, 14, 'private void store(')
          + predict({ id: 'p-s14',
            q: `Reads cost ${g(1)}, ${g(4)}, ${g(16)} and writes ${g(2)}, ${g(8)},`
              + ` ${g(32)}. ${k('a')} is in L3 and all three levels are in use.`
              + ` What does ${k('get a')} cost?`,
            keys: '63',
            a: `${n('63', S, R('s14.txt'))}: three reads on the way down, ${g(1)} +`
              + ` ${g(4)} + ${g(16)}, then the write of ${k('a')} into L1, the`
              + ` write of L1's victim into L2 and the write of L2's victim into`
              + ` L3: ${g(2)} + ${g(8)} + ${g(32)}.` })
          + stepRun(14)
          + check({
            q: `A read that misses a level still records that level's read time.`
              + ` Is that right?`,
            a: `Yes for this design: the level was asked, and asking is what`
              + ` costs. It means a level's average read time is its fixed read`
              + ` time, so the average says nothing new until read times vary. A`
              + ` real clock around each call would make it informative; say so if`
              + ` asked.` })
          + p(`This step's ${k('LeveledCache')} is the stage's file.`)
          + run({ stage: S, file: R('s14-is-the-stage.txt'),
            by: 'lab/u11/run-all.sh' })
          + say(`Each level keeps the times of its last N reads and writes in a`
            + ` ring, so an average is over a window and costs O(N) to read and`
            + ` O(1) to record. A read that found its key in the third level cost`
            + ` ${n('63', S, R('s14.txt'))}: three reads down and three writes for`
            + ` the move.`,
          { from: 'measured', stage: S, run: R('s14.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'walk', kind: 'mechanism', covers: ['V10.01', 'V10.02', 'F18', 'K11'],
      short: 'Eleven operations, stepped',
      nofig: 'the stepper draws every entry with the level that holds it, frame by'
        + ' frame, from a recording of the finished cache',
      question: 'Given the levels, where is each key after each operation?',
      parts: [
        p(`The finished cache: up to three levels of two entries, least recently`
          + ` used in each. Under each box is the level that holds the entry.`
          + ` Answer before each step that asks.`),
        stepper({
          id: 'st-levels',
          caption: 'Three levels of two; eleven operations on the finished cache.',
          tracks: [{ label: 'three levels of two', stage: S,
            rec: R('trace-levels.json'), by: 'lab/u11/drivers/Trace.java' }],
          predicts: {
            2: { about: 'put c=1', keys: 'a|L2|down',
              q: 'L1 holds a and b and is full. Where does a go, and is the outside'
                + ' told?',
              a: 'To L2, which is built at this moment. Nobody is told: a has not'
                + ' left.' },
            4: { about: 'put e=1', keys: 'a|L3|42',
              q: 'L1 and L2 are both full. Which key ends in L3, and how many'
                + ' writes does this one put make?',
              a: 'a. Three writes: e into L1, c into L2, a into L3. The cost is'
                + ' 2 + 8 + 32.' },
            5: { about: 'get a', keys: 'b|63',
              q: 'a is in L3. Which key is in L3 after the read, and what did the'
                + ' read cost?',
              a: 'b. The read cost 63: three reads down, then three writes as a'
                + ' moves up and d and b each move down one level.' },
            7: { about: 'put g=1', keys: 'b|evict',
              q: 'All six slots are full and no level may be added. Who leaves, and'
                + ' what is the outside told?',
              a: 'b, the coldest entry of the last level, with the cause EVICTED.'
                + ' It is the first event the outside hears in eight operations.' },
            8: { about: 'put c=2', keys: 'one|1|L1',
              q: 'c sits in L3 with the value 1. After this write, in how many'
                + ' levels is c, and is the outside told anything?',
              a: 'One: L1, with the value 2. The lower copy was taken out as a'
                + ' move, so nothing is told.' },
            9: { about: 'get zz', keys: '21|nothing|none',
              q: 'zz is in no level and there is no loader. What does the read'
                + ' cost, and what moves?',
              a: '21: one read of each level, 1 + 4 + 16. Nothing moves. A miss is'
                + ' the most expensive read there is.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u11/drivers/Trace.java' }),
        flow(`The same rules as one table: what each operation does to the levels,`
          + ` and what the outside hears.`),
        table(['the operation', 'what moves', 'what the outside is told',
          'the frame above'], [
          [`a put into a full L1`, `L1's victim down one level, and so on while`
            + ` levels are full; a new last level if one is allowed`, `nothing`,
          `${k('put c=1')}, ${k('put e=1')}`],
          [`a put when every level is full and no level may be added`,
            `the same chain, and the last level's victim leaves`,
            `${k('EVICTED')}, once`, `${k('put g=1')}`],
          [`a read that hits below L1`, `the entry up to L1; victims down`,
            `nothing`, `${k('get a')}`],
          [`a write of a key held below L1`, `the lower copy is taken out; the new`
            + ` value goes to L1`, `nothing`, `${k('put c=2')}`],
          [`a read that misses everywhere`, `nothing`, `nothing`, `${k('get zz')}`],
          [`a delete`, `nothing; the key leaves whichever level held it`,
            `${k('REMOVED')}, once`, `${k('remove e')}`],
        ]),
        check({
          q: `In the frame for ${k('get zz')} the read cost more than the hit on`
            + ` ${k('e')} in L1 would have. What would make a miss cheap?`,
          a: `Knowing without asking that the key is nowhere: a small set of "keys`
            + ` that may be present" in front of the levels. This stage does not`
            + ` have one; unit seven's remembered misses are the same idea for the`
            + ` loader.` }),
        say(`In eleven operations on three levels of two, entries changed level`
          + ` ${n('14', S, R('trace.txt'))} times and the outside was told`
          + ` ${n('2', S, R('trace.txt'))} exits: one eviction from the last level`
          + ` and one delete.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'result', kind: 'result', covers: ['K11', 'V10.01', 'V10.02'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with its'
        + ' notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 14 is the product. In the folders a reviewer expects it is two new`
          + ` classes in ${k('models/')}, one in ${k('services/')}, one new entry`
          + ` file, and added lines in ${k('RemovalEvent')} and ${k('Main')}. Typed`
          + ` in this order: the spec, the stats, the event, the leveled cache, the`
          + ` entry files. ${k('Cache')} and ${k('CacheBuilder')} are not touched:`
          + ` the diff records no line of either.`),
        defend({
          lead: ` Eight things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why a level is a whole cache and not a map inside one bigger cache.`,
            `Why demotion is done by the level's own removal listener.`,
            `Why the levels start at one and grow.`,
            `Why a hit moves the entry instead of copying it upward.`,
            `Why the caller's listener, the loader and the graph are above the`
              + ` levels and not in L1.`,
            `Why a move is marked with a flag instead of asking the level to be`
              + ` quiet.`,
            `Why the deadline rides in the removal event.`,
            `Why one lock around the operation, and what it costs.`,
          ],
        }),
        flow(`Say the cost before each method. L is the number of levels, D the`
          + ` number of dependents of a key, N the window.`),
        table(['method', 'the cost, said first', 'why'], [
          [k('get'), `O(L) on a hit or a miss; plus up to L writes on a hit below`
            + ` L1`, `one O(1) lookup per level; a move up can push one victim down`
            + ` each level`],
          [k('put'), `O(L)`, `one ${k('containsKey')} per lower level, one write, and`
            + ` at worst one hand-down per level`],
          [k('remove'), `O(L)`, `every level is asked`],
          [k('addDependency'), `O(L) plus the graph's walk up from the parent`,
            `two ${k('levelOf')} calls; the cycle test is unit nine's`],
          [`an exit with dependents`, `O(D x L)`, `each dependent is looked for in`
            + ` every level`],
          [k('report'), `O(L x N)`, `two averages of N slots per level`],
          [`${k('LevelStats.read')}, ${k('write')}`, `O(1)`, `one slot of the ring`],
        ]),
        flow(`What one level is.`),
        fileBench({ stage: S, file: 'models/LevelSpec.java', notes: [
          { lines: '7-11', text: `Data only, all final. The rule is a NAME, so the`
            + ` factory of unit two (${k('Policies.byName')}) makes it, and a level`
            + ` can use any rule the cache has.` },
        ] }),
        flow(`What one level was asked to do.`),
        fileBench({ stage: S, file: 'models/LevelStats.java', notes: [
          { lines: '17-20', text: `The ring: the count, modulo the window, is the`
            + ` slot. The time recorded is the level's fixed read time, on a hit`
            + ` and on a miss alike.` },
          { lines: rng('models/LevelStats.java', 'private static double average('),
            text: `Before the ring is full only the slots written so far count.` },
        ] }),
        flow(`The event gains the deadline, and a way to be made without a node.`),
        fileBench({ stage: S, file: 'models/RemovalEvent.java', notes: [
          { lines: '8-9', text: `From the step of the deadline. Every cache from stage five on now puts`
            + ` the deadline in its events; earlier entry files print the same,`
            + ` because ${k('toString')} did not change.` },
          { lines: '18-27', text: `From the step of the one graph. The leveled cache reports a dependent`
            + ` leaving, which no level saw as an exit.` },
        ] }),
        flow(`The leveled cache, whole. Every method came out of a step above.`),
        fileBench({ stage: S, file: LC, run: 'lab/entries/compile.txt', notes: [
          { lines: '37-54', text: `The levels and their stats side by side, index`
            + ` for index. Below them what spans the levels: the listener and its`
            + ` queue, the loader and its loads in flight, the graph. Then the two`
            + ` fields of a move, and the time of the operation in progress.` },
          { lines: rng(LC, 'private void addLevel()'),
            text: `From steps two, three, nine and fourteen. The level's listener`
              + ` captures its own index.` },
          { lines: rng(LC, 'public V get(K key)'),
            text: `Grown in six steps, from two to fourteen. O(L). The`
              + ` ${k('finally')} runs on every return: unlock, then tell the`
              + ` outside.` },
          { lines: rng(LC, 'private V finishLoad('),
            text: `From the loader's step. The loader runs with no lock held.` },
          { lines: rng(LC, 'public void put(K key, V value, long ttl)'),
            text: `Grown in five steps, from eight to thirteen. O(L).` },
          { lines: rng(LC, 'public V remove(K key)'),
            text: `From step eight. O(L). It does not reset ${k('elapsed')}: a`
              + ` delete has no time in this design.` },
          { lines: rng(LC, 'public void addDependency('),
            text: `From the step of the one graph.` },
          { lines: rng(LC, 'private RemovalEvent<K, V> take('),
            text: `From step seven: the move that is not an exit.` },
          { lines: rng(LC, 'private void store('),
            text: `From step seven, then the deadline, then the time.` },
          { lines: rng(LC, 'private void left(int index'),
            text: `Grown in steps three, four, six and seven. The whole policy of`
              + ` the levels is these twelve lines: a move is kept, an eviction goes down if it can,`
              + ` anything else is an exit.` },
          { lines: rng(LC, 'private void exited('),
            text: `From the outside listener, the lock and the graph.` },
          { lines: rng(LC, 'private void dropDependents('),
            text: `From the step of the one graph. O(D x L).` },
          { lines: rng(LC, 'private void deliver()'),
            text: `From the step of the lock.` },
          { lines: rng(LC, 'public List<String> report()'),
            text: `From the last step. O(L x N).` },
        ] }),
        flow(`The entry file for this concern: each thing the levels do, once.`),
        fileBench({ stage: S, file: 'LevelsMain.java', notes: [
          { lines: '15-21', text: `Three specs in an array; the function handed to`
            + ` the cache is ${k('i -> specs[i]')}. The third level uses another`
            + ` rule than the first two, by name.` },
        ] }),
        flow(`Run on this stage, the entry file prints each of those once.`),
        run({ stage: S, file: R('levels.txt'), by: 'LevelsMain.java' }),
        flow(`And ${k('Main')}: one requirement and two ledger lines.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '31', text: `Requirement fifteen.` },
          { lines: '49', text: `The two models, one ledger line.` },
          { lines: '53', text: `The service.` },
        ] }),
        flow(`${k('Main')} still prints what it printed in stage one.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        pointedAt(S, UNCHANGED.map(f => ({ file: f,
          why: f === 'services/Cache.java'
            ? 'not touched: a level is this class, used as it is'
            : f === 'lab/oracle/Invariants.java'
              ? 'the sheet of one cache, unchanged; the two new invariants are'
                + ' checked across levels, in the oracle'
              : 'carried from the stage before, unchanged' }))),
        check({
          q: `The diff of this stage against the one before records no change to`
            + ` ${k('services/Cache.java')}. What does that prove about unit five's`
            + ` listener?`,
          a: `That it was a real seam. A whole new behaviour, where a victim goes,`
            + ` was added from outside the class, through an interface it already`
            + ` had. The strongest proof a seam works is the file that did not`
            + ` change.` }),
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'against', kind: 'result', covers: ['K11', 'F18', 'V10.01'],
      short: 'Against exits, expiry, threads, dependencies, the loader',
      nofig: 'one run, each block of which is one earlier concern meeting the levels;'
        + ' the lock it leans on is drawn in the section that introduced it',
      question: 'What happens where the levels meet what the cache already had?',
      parts: [
        p(`A concern that is stacked has to hold against everything under it.`
          + ` Five meetings, one program, on the finished stage.`),
        run({ stage: S, file: R('interactions.txt'),
          by: 'lab/u11/drivers/Interactions.java' }),
        table(['the meeting', 'what was forced', 'what the run shows'], [
          ['levels and exits',
            `six puts fill three levels of two; every key is read once, which`
            + ` moves each of them; then a write of a held key and a seventh key`,
            `every move told nothing; the ${n('1', S, R('interactions.txt'))}`
            + ` entry that left the levels was told once. A demotion is not a`
            + ` removal to the outside listener`],
          ['levels and expiry',
            `an entry with five ticks to live sits in L1 unread for five ticks;`
            + ` then a put needs its slot`,
            `it is told ${k('EXPIRED')} and no second level is built for it: an`
            + ` entry past its deadline is not handed down`],
          ['levels and threads',
            `four threads, ${n('2000', S, R('interactions.txt'))} operations each`
            + ` on twenty keys; and a listener that, while being told, waits for`
            + ` another thread to get into the cache`,
            `no key in two levels afterwards; the other thread got in, so the`
            + ` listener was told with the lock released`],
          ['levels and dependencies',
            `a child in L1 computed from a parent in L2, two levels of one; a put`
            + ` pushes the child down, which pushes the parent out`,
            `${k('EVICTED parent')}, then ${k('DEPENDENCY child')}: one graph over`
            + ` all levels, and the child was found in the level it had just`
            + ` arrived in`],
          ['levels and the loader',
            `a key in the last of three levels is read; then a key in none, twice;`
            + ` then a key the loader has no value for`,
            `the hit at L3 called no loader; the loader ran for ${k('z')} once and`
            + ` for ${k('none')} once`],
        ]),
        check({
          q: `In the threads meeting, the run reports whether a key was in two`
            + ` levels AFTER the threads finished. Why is that weaker than the`
            + ` forced run of step 11?`,
          a: `It looks at the end state only, and a window that opened and closed`
            + ` during the run leaves no trace there. The forced run stops a thread`
            + ` inside the window and looks. The random run is breadth; the forced`
            + ` run is the proof.` }),
        say(`The levels were run against exits, expiry, threads, dependencies and`
          + ` the loader on the finished stage. Under four threads no key ended in`
          + ` two levels, and the outside listener was told with the lock released.`
          + ` What that run does not prove is the absence of a window: the forced`
          + ` interleaving does.`,
        { from: 'measured', stage: S, run: R('interactions.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 13
    {
      id: 'sheet', kind: 'result', covers: ['F19', 'F18', 'K11'],
      short: 'A lock per level: the wrong version, and the sheet',
      nofig: 'the two lock orders are drawn in the section on the lock; here the'
        + ' wrong version is shown whole and run',
      question: 'What does the finer lock most people reach for do?',
      parts: [
        { part: 'wrong', title: 'The version that looks faster',
          html:
          p(`One lock around everything means two threads reading different levels`
            + ` wait for each other. The version most people reach for instead is a`
            + ` lock per level: a move holds the lock of the level it takes from`
            + ` and then takes the lock of the level it gives to. It reads well and`
            + ` it closes the window of step 11. Here it is, whole, with the`
            + ` levels still caches of this stage.`)
          + fileBench({ stage: S, file: 'lab/u11/wrong/PairLockLevels.java', notes: [
            { lines: rng('lab/u11/wrong/PairLockLevels.java', 'public V get(K key)'),
              text: `A move UP: holds the lower level's lock, and ${k('carry')}`
                + ` asks for L1's.` },
            { lines: rng('lab/u11/wrong/PairLockLevels.java',
              'public void put(K key, V value, long ttl)'),
              text: `A write holds L1's lock; if L1 evicts, ${k('left')} runs on`
                + ` this thread and ${k('carry')} asks for the lock below: a move`
                + ` DOWN.` },
            { lines: rng('lab/u11/wrong/PairLockLevels.java', 'private void carry('),
              text: `The second lock, taken while the first is held. Up and down`
                + ` take the same two locks in opposite orders.` },
          ] })
          + predict({ id: 'p-wrong',
            q: `One thread, UP, reads ${k('t')}, which is in L2. Another, DOWN,`
              + ` writes ${k('x')} into a full L1. Each has taken its entry out and is`
              + ` about to store it. What happens when both go on?`,
            keys: 'deadlock|dead|wait|forever|never',
            a: `A deadlock. UP holds L2's lock and wants L1's; DOWN holds L1's and`
              + ` wants L2's. Neither can go on, and neither will ever return.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u11/drivers/WrongRun.java' })
          + p(`The ${n('2', S, R('wrong.txt'))} threads are named by the JVM's own`
            + ` deadlock detector, not by the program. On this stage's cache the`
            + ` same two operations, held at the same place, end with`
            + ` ${n('0', S, R('wrong.txt'))} threads deadlocked: DOWN waited for`
            + ` the one lock until UP had finished. A lock per level can be made`
            + ` right, by always taking the locks top level first, including for a`
            + ` move up. That is a rule every future method has to keep; one lock`
            + ` is a rule that cannot be broken by forgetting.`)
          + check({
            q: `Could the wrong version be saved by taking the two locks in a fixed`
              + ` order, lower index first, for both directions?`,
            a: `Yes for the deadlock. A move up would then have to lock L1 BEFORE`
              + ` it knows the key is in L2, or release L2 and take both again and`
              + ` re-check that the key is still there. That is correct and it is`
              + ` twice the code; say it as the next step if the interviewer asks`
              + ` for more concurrency, with a measurement first.` }) },
        { part: 'sheet', title: 'The sheet and the oracle, grown',
          html:
          p(`Two invariants join the sheet. ${k('I18')}: a key is live in at most`
            + ` one level. ${k('I19')}: an entry that leaves the levels is told.`
            + ` Neither can be checked inside one cache, so ${k('Invariants')}, the`
            + ` sheet of a single cache, is unchanged, and both are checked in the`
            + ` oracle, across the levels, after every operation of a new run.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: rng('lab/oracle/RandomOps.java', 'private static void levels('),
              text: `Three levels with three different rules. A model map holds`
                + ` the last value written. A read that returns nothing for a key`
                + ` the model holds is allowed only if the listener was told that`
                + ` key left: that is I19. After every operation, every level's`
                + ` keys are collected into one set, and a key seen twice is I18`
                + ` broken.` },
          ] })
          + flow(`Six seeds made ${n('287044', S, R('oracle.txt'))} operations and`
            + ` ${n('90030', S, R('oracle.txt'))} checks.`)
          + run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' })
          + check({
            q: `The oracle's levels run is on one thread. Which of this unit's two`
              + ` failures can it not find?`,
            a: `Both thread failures: the window where a key is in no level, and`
              + ` the lock order. It finds a key in two levels and an exit nobody`
              + ` was told of, whatever sequence of operations causes them. The`
              + ` forced runs cover the other two.` })
          + say(`Two invariants were added for the levels: a key is live in at most`
            + ` one level, and an entry that leaves the levels is told. The oracle`
            + ` checked them over ${n('287044', S, R('oracle.txt'))} random`
            + ` operations with no failure.`,
          { from: 'measured', stage: S, run: R('oracle.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 14
    {
      id: 'names', kind: 'result', covers: ['K11'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Composition over inheritance`,
            `${k('LeveledCache')} holds a ${k('List<Cache<K, V>>')}; it does not`
            + ` extend ${k('Cache')}`,
            `"A leveled cache has caches. It is not one: it has no single capacity`
            + ` and no single eviction order."`,
            `the recorded diff has no line of ${k('Cache')} or`
            + ` ${k('CacheBuilder')}: ${n('3', S, 'DIFF.md')} new product classes`
            + ` and one changed`,
            `if callers needed to pass a leveled cache where a ${k('Cache')} is`
            + ` expected. Then both should sit behind one small interface, which`
            + ` this stage does not have`],
          [`Observer`,
            `each level's ${k('RemovalListener')} is ${k('left')}; the caller's`
            + ` listener hears ${k('deliver')}`,
            `"Demotion is a listener. A level announces its victim, and the`
            + ` leveled cache subscribes and writes it one level down."`,
            `the hand-down is the three lines of step 3, and a put that travels`
            + ` every level needed no loop`,
            `if a level had to WAIT for the level below before it could go on.`
            + ` A listener is told after the fact; it cannot refuse the eviction`],
          [`Open/closed`,
            `${k('Cache')} against this whole stage`,
            `"The cache was closed for change and open at its listener, its`
            + ` builder and its clock. Levels came in through those three."`,
            `where a victim goes changed with no edit to the class that evicts`,
            `nowhere here; it would be a wrong CLAIM if the event had not needed`
            + ` its new field, and it did: the model changed, the service did not`],
          [`Builder`,
            `${k('addLevel')} calls ${k('CacheBuilder')}`,
            `"Every level is built the way a caller builds a cache: capacity, rule,`
            + ` clock, listener. A level gets no special constructor."`,
            `a level with another rule is one string in its ${k('LevelSpec')}; the`
            + ` entry file's third level is ${k('LFU')}`,
            `for the leveled cache itself, today: its constructor has six`
            + ` arguments and two may be null. One more and it should get a`
            + ` builder too`],
          [`Factory, by name`,
            `${k('LevelSpec.policy')} is a name, resolved by unit two's`
            + ` ${k('Policies.byName')}`,
            `"A level's rule is data, so a list of levels can be read from`
            + ` configuration."`,
            `three levels with three rules in the oracle's run, no new code`,
            `if a level needed a rule object with state of its own that the`
            + ` caller prepared; then the spec should hold a supplier`],
          [`Single responsibility`,
            `${k('LevelSpec')}, ${k('LevelStats')}, ${k('LeveledCache')}`,
            `"What a level is, what it was asked to do, and how levels work`
            + ` together are three classes. The ring of times knows nothing of`
            + ` caches."`,
            `the window average is ${n('44', S, 'DIFF.md')} lines that can be read`
            + ` alone`,
            `if the stats had to be exact under their own lock; today they are`
            + ` only touched under the leveled cache's lock`],
          [`Tell, don't ask`,
            `${k('left')}: the level tells what left; nobody polls a level for`
            + ` what it dropped`,
            `"The level reports each exit with everything needed to act on it:`
            + ` key, value, cause, deadline."`,
            `the deadline travels because the event carries it; no second lookup`
            + ` into the level`,
            `${k('levelOf')} is the opposite, and honestly so: it asks each level.`
            + ` A map from key to level would remove the asking, at the price of a`
            + ` second structure to keep true`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` Chain of responsibility: the read does walk the levels in order, but`
          + ` a level does not decide whether to pass the request on; the loop in`
          + ` ${k('get')} does. Decorator: the leveled cache does not wrap ONE`
          + ` cache and add behaviour to the same interface; it coordinates many.`
          + ` Composite: the levels are a flat list, not a tree, and a leveled`
          + ` cache cannot itself be used as a level.`),
        p(`For where the bytes of a level could live instead of the heap, the`
          + ` earlier preparation has two side units: a disk tier with its codec,`
          + ` in ${c3file('stage-30-tiers/services/TieredCache.java',
            'the two-tier cache class')} and its page, and`
          + ` ${c3('u40', 'memory', 'memory the collector frees, and a budget per size')}.`
          + ` Levels here are caches; what each one stores its entries in is a`
          + ` separate question.`),
        say(`Levels are asked about in the newer question-bank rows at PhonePe,`
          + ` Flipkart, Cleartrip and Amazon: N levels, a read that goes down and`
          + ` promotes, a full level that demotes, a new level when the last is`
          + ` full, delete everywhere, and per-level statistics over a window.`,
        { from: 'sourced', source: 'research/DELTA.md' }),
      ],
    },

    // ------------------------------------------------------------------ 15
    {
      id: 'rebuild', kind: 'practice', covers: ['K11', 'V10.01', 'V10.02'],
      short: 'Rebuild it, then add and remove a level at run time',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you stack your own cache as levels, and change the levels while it runs?',
      parts: [
        ladder([
          { name: 'Read', text: ' the fourteen steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines that decide what a level\'s report'
            + ' means, and the two halves of a move.' },
          { name: 'Cold', text: ' the levels from unit ten\'s stage; then a level'
            + ' added and removed at run time in fifteen minutes.' },
        ]),
        p(`First the lines that carry the unit. Nine are blank: the flag around`
          + ` the take, the time left in ${k('store')}, and the tests of`
          + ` ${k('left')}.`),
        completion({ stage: S, file: LC, from: span(LC, 'private RemovalEvent<K, V> take(')[0],
          to: span(LC, 'private void left(int index')[1],
          blank: [
            span(LC, 'private RemovalEvent<K, V> take(')[0] + 1,
            span(LC, 'private RemovalEvent<K, V> take(')[0] + 6,
            span(LC, 'private void store(')[0] + 3,
            span(LC, 'private void store(')[0] + 4,
            span(LC, 'private void left(int index')[0] + 1,
            span(LC, 'private void left(int index')[0] + 2,
            span(LC, 'private void left(int index')[0] + 5,
            span(LC, 'private void left(int index')[0] + 6,
            span(LC, 'private void left(int index')[0] + 7,
          ],
          hint: 'A move is marked before the level is asked and unmarked whatever'
            + ' happens. The time left is the deadline minus now. A report during'
            + ' a move is kept; an eviction may first need a new level, then goes'
            + ' down if there is one.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit ten's stage, not from an empty folder:`
          + ` copy ${k('prep/code/stages/stage-10-depevict')} (its ${k('models/')},`
          + ` ${k('services/')}, ${k('strategies/')}, ${k('repository/')} and`
          + ` ${k('Main.java')}) into ${k('prep/drills/u11')} and grow it. The path`
          + ` is the one you read.`),
        steps([
          `${k('models/LevelSpec')}, then ${k('services/LeveledCache')}: the list,`
            + ` ${k('addLevel')} with ${k('CacheBuilder')}, ${k('put')} to L1, ${k('get')}`
            + ` top-down. Say what a level is in one sentence.`,
          `The level's listener and ${k('left')}: an eviction goes down. Then the`
            + ` growth: one level at the start, the next when the last overflows.`,
          `The move up in ${k('get')}. The outside listener and ${k('exited')}.`
            + ` Say aloud what the outside hears during a move, before you fix it.`,
          `${k('moving')}, ${k('carried')}, ${k('take')}, ${k('store')}.`,
          `The loop in ${k('put')}; ${k('remove')} over every level.`,
          `The clock; ${k('put')} with a time to live; ${k('expiresAt')} in`
            + ` ${k('RemovalEvent')}; the time left in ${k('store')}.`,
          `The lock in every public method; the queue of events; ${k('deliver')}`
            + ` after the unlock. Say why the listener cannot be called in`
            + ` ${k('exited')}.`,
          `The graph: ${k('addDependency')}, ${k('levelOf')},`
            + ` ${k('dropDependents')}, the event's second constructor, the two`
            + ` lines in ${k('exited')}, ${k('heldBelow')} in ${k('put')}.`,
          `The loader: the end of ${k('get')}, ${k('finishLoad')},`
            + ` ${k('overtake')}.`,
          `${k('models/LevelStats')}; the two times in ${k('LevelSpec')};`
            + ` ${k('elapsed')}, ${k('lastTime')}, ${k('report')}.`,
          `Run ${k('Main')}: it must print what it printed.`,
        ]),
        cold({
          minutes: 25, stage: S, grader: 'lab/u11/drill/grade.sh',
          prompt: `Starting from a copy of unit ten's stage in`
            + ` ${k('prep/drills/u11')}: stack whole caches as levels. A victim`
            + ` moves down, a hit moves up, the last level grows, a move is not an`
            + ` exit. No notes, no page.`,
          print: [
            'You have the cache of unit ten. Do not change services/Cache.java.',
            'new LeveledCache<>(maxLevels, i -> spec, clock, listener, loader,'
              + ' window); listener and loader may be null. A LevelSpec is a'
              + ' capacity, a rule by name, a read time and a write time.',
            'It starts with one level. A full level hands its victim to the next;'
              + ' the last level makes a new one while fewer than maxLevels exist.',
            'get asks L1 first. A hit lower down moves the entry to L1. Only a miss'
              + ' at every level calls the loader, once per key however many'
              + ' threads ask.',
            'put writes to L1; put(key, value, ttl) with a time to live. A key is'
              + ' never in two levels. remove deletes it wherever it is.',
            'A deadline travels with the entry when it changes level.',
            'The listener hears an entry that leaves the levels, once, and never a'
              + ' move between levels. It is never called with a lock held.',
            'addDependency(child, parent): both in some level, or'
              + ' IllegalStateException. A change or an exit of the parent removes'
              + ' the child from whichever level holds it, told as DEPENDENCY.',
            'lastTime() is the time of the last get or put: every read and write'
              + ' it made, added up. report() is one line per level: "L1  2/2  avg'
              + ' read 1.00  avg write 2.00", the averages over the last `window`'
              + ' reads and writes.',
            'levels() and keys(level) let a test see where a key is.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-11-levels')}. It reads your folder through`
          + ` the constructor, ${k('put')}, ${k('get')}, ${k('remove')},`
          + ` ${k('addDependency')}, ${k('levels')}, ${k('keys')}, ${k('lastTime')},`
          + ` ${k('report')} and what the listener and the loader see. This is what`
          + ` it prints for the finished files of this stage.`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u11/drill/grade.sh' }),
        p(`It runs on one thread, so it cannot see whether you have the lock, or`
          + ` where your listener is called. The forced run of step 11 is the test`
          + ` for the first; run it against your class if you want the proof.`),
        { part: 'absorb', title: 'Fifteen minutes: a level added, a level removed, while it runs',
          html:
          p(`The round's version of this unit is one sentence, late, with the`
            + ` clock running: "levels can be added or removed at run time". Do it`
            + ` on your rebuilt stage, or on a copy of this stage's files. Two`
            + ` methods on ${k('LeveledCache')}: ${k('grow()')} and`
            + ` ${k('shrink()')}. Before you type, say aloud what happens to the`
            + ` entries of a level that is removed, and who is told.`)
          + say(`Adding and removing levels at run time is asked in the Flipkart`
            + ` row of the newer question bank, and the earlier preparation had`
            + ` nothing for it.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 15, stage: S, grader: 'lab/u11/drill/absorb.sh',
            prompt: `Add ${k('grow()')} and ${k('shrink()')} to`
              + ` ${k('services/LeveledCache')} in ${k('prep/drills/u11')}.`,
            print: [
              'int grow(): one more level at the bottom, now, even past the limit'
                + ' the cache was built with. Returns the number of levels.',
              'int shrink(): the bottom level goes. Each entry in it leaves the'
                + ' cache and the listener hears it once, with the cause EVICTED;'
                + ' what was computed from it leaves too, as DEPENDENCY. Returns'
                + ' the number of levels.',
              'After shrink the cache does not grow back by itself: the limit is'
                + ' the number of levels left.',
              'shrink on a cache with one level throws IllegalStateException and'
                + ' changes nothing.',
              'Both hold the lock for the whole operation, and the listener is'
                + ' told after it is released.',
            ],
          })
          + p(`On this stage as it stands, with neither method, the grader says.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u11/drill/absorb.sh' })
          + p(`And on the reference answer, which is this stage's file plus two`
            + ` methods and one ${k('final')} removed (it is made by`
            + ` ${k('lab/u11/drill/make-reference.js')}, which lists the edits).`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u11/drill/absorb.sh' })
          + check({
            q: `Which existing methods did you reuse for ${k('shrink')}, and which`
              + ` field stopped being ${k('final')}?`,
            a: `${k('take')} to bring each entry out without the level's report`
              + ` going anywhere, and ${k('exited')} to tell the outside and drop`
              + ` the dependents: the same two a move and an exit already use.`
              + ` ${k('maxLevels')} stopped being final. Nothing else changed,`
              + ` which is the count to say: two methods added, one word removed.` }) },
      ],
    },
  ],

  card: {
    one: 'A level is a whole cache built by the same builder. A full level hands its'
      + ' victim to the next through its removal listener; a hit lower down moves'
      + ' the entry to L1; the last level grows while it may. A key is in one level.'
      + ' The listener, the loader and the dependency graph sit once, above the'
      + ' levels, and one lock goes around each operation.',
    say: '"Each level is an unmodified cache. Demotion is its removal listener'
      + ' writing the victim one level down, with the deadline carried in the'
      + ' event. A read goes top-down and promotes. A move is a take and a store'
      + ' under one lock, marked so the outside hears only real exits. Each level'
      + ' keeps its last N read and write times in a ring."',
    carries: 'The one way out of unit five is what made demotion possible without'
      + ' touching the cache. Caller\'s code never under the lock: the outside'
      + ' listener and the loader both run with the lock released. Decide, then'
      + ' mutate: a load decides who leads under the lock and loads outside it.',
    reverses: 'Until now an eviction meant the entry was gone. Now an eviction from'
      + ' a level is usually a move, and only the last level\'s is an exit. And'
      + ' until now finer locking was the next step; here the finer lock is the'
      + ' wrong version.',
  },
};

for (const s of module.exports.sections) {
  s.parts = s.parts.map(x => typeof x === 'string' ? literals(x)
    : { ...x, html: literals(x.html) });
}
