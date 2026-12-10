'use strict';
// Unit 13: the assembly, in six steps, on the cache of unit twelve. Nothing is shown
// finished first: validate, the manager, its supplier, names, close, the handler table
// and serve each arrive at the step whose run needed them. The stage's files come
// last, as the result. Then every concern on in one run, the sequences drawn once,
// what each stage cost, and more than one machine, spoken.

const {
  c3, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-13-assembly';
const R = name => 'lab/u13/runs/' + name;
const N = (value, file) => n(value, S, R(file));
const STEP = (no, file) => `lab/u13/steps/s${no}/${file}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });
const DIFF = require('../../code/stages/' + S + '/DIFF.json');
const UNTOUCHED = Object.keys(DIFF.files)
  .filter(f => !['new', 'changed'].includes(DIFF.files[f].status)).sort();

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

const figNeeds = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Four builder options on the
 left, and on the right the thing each one needs before it can mean anything. Write
 behind needs a store. Recompute dependents needs a loader. Remember an absence needs
 a loader. Pinning needs a capacity. In each pair the thing on the right is missing.">
 ${ARROW('nd')}${SVG_G}
 <text x="30" y="24" font-weight="600">the option asked for</text>
 <text x="420" y="24" font-weight="600">what it acts on</text>
 ${box(30, 38, 280, 34)}<text x="44" y="60" ${MONO}>writeBehind(3)</text>
 ${box(420, 38, 270, 34, 'stroke-dasharray="5 4"')}<text x="434" y="60">a store to write to: none</text>
 ${line(310, 55, 414, 55, 'nd')}
 ${box(30, 84, 280, 34)}<text x="44" y="106" ${MONO}>recomputeDependents()</text>
 ${box(420, 84, 270, 34, 'stroke-dasharray="5 4"')}<text x="434" y="106">a loader to compute with: none</text>
 ${line(310, 101, 414, 101, 'nd')}
 ${box(30, 130, 280, 34)}<text x="44" y="152" ${MONO}>rememberAbsent(5)</text>
 ${box(420, 130, 270, 34, 'stroke-dasharray="5 4"')}<text x="434" y="152">a loader that can find nothing: none</text>
 ${line(310, 147, 414, 147, 'nd')}
 ${box(30, 176, 280, 34)}<text x="44" y="198" ${MONO}>pinning()</text>
 ${box(420, 176, 270, 34, 'stroke-dasharray="5 4"')}<text x="434" y="198">an eviction to be spared: no capacity</text>
 ${line(310, 193, 414, 193, 'nd')}
 </g></svg>`,
  caption: `Each option is fine. Each is asked for without the thing it acts on. The
dashed boxes are what the caller forgot.`,
});

const figStack = figure({
  svg: `<svg viewBox="0 0 720 330" role="img" aria-label="Six nested layers, outermost
 first. The command loop and the manager, which maps a name to a cache. Levels, a list
 of whole caches. Loading and the store, outside the lock. The core with its one lock:
 expiry, the budget, dependencies, the one way out, statistics. The rule wrappers,
 pinning around admission. Innermost, the rule, least recently used by default.">
 ${SVG_G}
 ${box(20, 14, 680, 300)}
 <text x="34" y="36" font-weight="600">CommandLoop, CacheManager</text>
 <text x="300" y="36">a line to a call; a name to a cache</text>
 ${box(40, 48, 640, 256)}
 <text x="54" y="70" font-weight="600">LeveledCache</text>
 <text x="300" y="70">a list of whole caches; a level does not know it is one</text>
 ${box(60, 82, 600, 212)}
 <text x="74" y="104" font-weight="600">loading, the store</text>
 <text x="300" y="104">the caller's code, never under the lock</text>
 ${box(80, 116, 560, 168)}
 <text x="94" y="138" font-weight="600">Cache, one lock</text>
 <text x="300" y="138">expiry, the budget, dependencies, the one way out</text>
 ${box(100, 150, 520, 124)}
 <text x="114" y="172" font-weight="600">wrappers on the rule</text>
 <text x="300" y="172">parent guard, least impact, admission, pinning</text>
 ${box(120, 184, 480, 80)}
 <text x="134" y="206" font-weight="600">the rule</text>
 <text x="300" y="206">LRU unless a name says otherwise</text>
 <text x="134" y="232">told of every node; asked who is cold</text>
 <text x="134" y="252">it never sees a key, a clock or a store</text>
 </g></svg>`,
  caption: `The whole stack, outermost first. Each layer was a unit. A layer talks to
the one inside it and knows nothing of the one outside.`,
});

const figPut = figure({
  svg: `<svg viewBox="0 0 720 400" role="img" aria-label="The put sequence in three
 bands. Before the lock: refuse a null, then build the node, which calls the weigher
 and the cost function. Under the lock: purge up to sixteen expired entries, find the
 held node, decide by choosing victims and asking admission, and only then mutate:
 victims leave through the one way out, the value is stored, the deadline, the store
 queue and the dependents are noted. After the lock: tell the listener, flush the
 store queue, recompute what is stale.">${ARROW('pt')}${SVG_G}
 ${box(20, 14, 680, 70, 'stroke-dasharray="5 4"')}
 <text x="34" y="36" font-weight="600">before the lock: the caller's code</text>
 <text x="34" y="58">1 refuse a null</text>
 <text x="200" y="58">2 newNode: the weigher and the cost function run here</text>
 ${box(20, 96, 680, 216)}
 <text x="34" y="118" font-weight="600">3 lock</text>
 <text x="34" y="142">4 purge up to sixteen entries whose deadline has passed</text>
 <text x="34" y="164">5 find the key's node; an expired one leaves and counts as absent</text>
 ${box(34, 176, 652, 52)}
 <text x="46" y="196" font-weight="600">DECIDE, reading only</text>
 <text x="220" y="196">6 too heavy? room needed? selectVictims: who would leave</text>
 <text x="220" y="216">7 a new key asks admit(key, victims)</text>
 <text x="560" y="216">no: refused</text>
 ${box(34, 240, 652, 62)}
 <text x="46" y="260" font-weight="600">MUTATE, cannot fail</text>
 <text x="220" y="260">8 each victim leaves through exit(victim, EVICTED)</text>
 <text x="220" y="278">9 update the held node or insert the fresh one</text>
 <text x="220" y="296">10 heap pair, store queue, version   11 dependents noted</text>
 ${box(20, 324, 680, 62, 'stroke-dasharray="5 4"')}
 <text x="34" y="346" font-weight="600">12 unlock, then afterUnlock(): the caller's code again</text>
 <text x="34" y="368">the listener hears the queued events; the store queue is flushed if due;</text>
 <text x="34" y="384">stale dependents are recomputed, parents before children</text>
 </g></svg>`,
  caption: `One put, twelve steps, three bands. The dashed bands run the caller's code.
The solid band holds the lock, and inside it nothing changes until everything that
could refuse has been asked.`,
});

const figRace = figure({
  svg: `<svg viewBox="0 0 720 300" role="img" aria-label="Two timelines for two callers
 asking for the cache named users. Above, look then put: the first caller looks and
 finds nothing, the second caller looks, finds nothing, builds a cache, puts it and
 writes a key into it, then the first caller builds another cache and puts it over
 the first. Two caches, and the second caller's write is in the one nobody can reach.
 Below, get or create in one step: the first caller starts, the second caller is
 blocked until the first has finished, then gets the same cache.">${ARROW('rc')}${SVG_G}
 <text x="20" y="22" font-weight="600">look, then put: two steps</text>
 <text x="20" y="50">first</text><text x="20" y="92">second</text>
 ${box(80, 34, 110, 26)}<text x="88" y="52">look: absent</text>
 ${box(210, 76, 110, 26)}<text x="218" y="94">look: absent</text>
 ${box(330, 76, 130, 26)}<text x="338" y="94">build X, put X</text>
 ${box(470, 76, 90, 26)}<text x="478" y="94">X.put(u1)</text>
 ${box(570, 34, 130, 26)}<text x="578" y="52">build Y, put Y</text>
 <text x="80" y="128">the map now names Y. X holds u1 and nothing names X.</text>
 ${line(20, 146, 700, 146, '', 'stroke-dasharray="3 5"')}
 <text x="20" y="172" font-weight="600">get-or-create: one step</text>
 <text x="20" y="200">first</text><text x="20" y="242">second</text>
 ${box(80, 184, 300, 26)}<text x="88" y="202">computeIfAbsent: look, build X, put X</text>
 ${box(210, 226, 170, 26, 'stroke-dasharray="5 4"')}<text x="218" y="244">blocked on the same name</text>
 ${box(390, 226, 110, 26)}<text x="398" y="244">finds X</text>
 ${box(510, 226, 90, 26)}<text x="518" y="244">X.put(u1)</text>
 <text x="80" y="280">one cache was built; the second caller's configuration never ran.</text>
 </g></svg>`,
  caption: `The same two callers, the same moment. Above, the look and the put are two
steps and the second caller fits between them. Below, they are one step.`,
});

const figTable = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="One line comes in. It is
 split on spaces. The first word, in upper case, is looked up in a table of six
 handlers: SET, GET, DEL, KEYS, STATS, CLEAR. A word that is not in the table gets an
 error line. The handler found is called inside a try, so a missing argument or a
 refusal by the cache also becomes an error line. One line goes out.">${ARROW('tb')}
 ${SVG_G}
 ${box(20, 30, 120, 34)}<text x="32" y="52" ${MONO}>SET a 1 50</text>
 ${line(140, 47, 174, 47, 'tb')}
 ${box(180, 30, 130, 34)}<text x="192" y="52">split on spaces</text>
 ${line(310, 47, 344, 47, 'tb')}
 ${box(350, 14, 170, 150)}
 <text x="362" y="34" font-weight="600">handlers</text>
 <text x="362" y="56" ${MONO}>SET   -&gt; set</text>
 <text x="362" y="74" ${MONO}>GET   -&gt; get</text>
 <text x="362" y="92" ${MONO}>DEL   -&gt; remove</text>
 <text x="362" y="110" ${MONO}>KEYS  -&gt; keys</text>
 <text x="362" y="128" ${MONO}>STATS -&gt; stats</text>
 <text x="362" y="146" ${MONO}>CLEAR -&gt; clear</text>
 ${line(520, 47, 554, 47, 'tb')}
 ${box(560, 30, 140, 34)}<text x="572" y="52">try: handler(args)</text>
 ${line(630, 64, 630, 98, 'tb')}
 ${box(560, 104, 140, 34)}<text x="572" y="126" ${MONO}>OK</text>
 <text x="20" y="196">not in the table: ERR unknown command</text>
 <text x="20" y="216">an argument missing: ERR ... needs more arguments</text>
 <text x="20" y="236">anything the handler threw: ERR and its message. The loop reads the next line.</text>
 </g></svg>`,
  caption: `A line in, a line out. The table is the only place that knows which words
exist. The try is the only place that knows a line can be wrong.`,
});

const figRing = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="On the left, one process: a
 client calls the cache directly. On the right, three processes on a ring. A client
 hashes the key to a point on the ring and walks to the next node, which owns the
 key. Each node is the whole cache of this prep. What is new is outside the class
 design: which node, what if it is down, and how a change reaches the copies.">
 ${ARROW('rg')}${SVG_G}
 <text x="20" y="24" font-weight="600">one process: this prep</text>
 ${box(20, 40, 110, 34)}<text x="32" y="62">the caller</text>
 ${line(130, 57, 164, 57, 'rg')}
 ${box(170, 40, 110, 34)}<text x="182" y="62">Cache</text>
 <text x="20" y="100">a method call; one lock</text>
 <text x="360" y="24" font-weight="600">more than one machine: spoken</text>
 <circle cx="520" cy="140" r="80" fill="none" stroke="currentColor"/>
 ${box(480, 44, 80, 30)}<text x="494" y="64">node A</text>
 ${box(580, 170, 80, 30)}<text x="594" y="190">node B</text>
 ${box(380, 170, 80, 30)}<text x="394" y="190">node C</text>
 <text x="360" y="234">hash(key) lands on the ring; the next node clockwise owns it</text>
 <text x="20" y="150">new questions, none of them</text>
 <text x="20" y="170">about a class:</text>
 <text x="20" y="194">which node owns the key?</text>
 <text x="20" y="214">what if that node is down?</text>
 <text x="20" y="234">how does a copy hear of a change?</text>
 </g></svg>`,
  caption: `Each node on the ring is the cache you have built, unchanged. The cluster is
a layer outside it, and it is said, not typed.`,
});

module.exports = {
  repMinutes: 35,
  lede: `You hold the cache of unit twelve: twelve concerns on one product, each added by
one stage. Nothing checks that the options you ask for make sense together, a program
that wants two caches has to carry them around by hand, and there is no way to drive
the cache from a line of text. This unit adds the front: CacheBuilder refuses a
configuration that cannot mean anything, a manager hands out caches by name, and a
command loop turns a line into a call. Then it steps back and looks at the whole
thing once: the order of the stack, what one put does from the first line to the
last, every concern on in one run, and what each stage cost. Six steps, each a
program that was run. The stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'nothing', kind: 'mechanism', covers: ['V11.01'],
      short: 'A configuration that means nothing',
      question: 'What does unit twelve\'s builder do with options that cannot work together?',
      parts: [
        p(`${k('CacheBuilder')} has grown one option at a time since unit three. Each`
          + ` option came with a default that changes nothing, so each can be left`
          + ` out. Nobody has yet asked the other question: what if an option is`
          + ` asked for and the thing it acts on is not there?`),
        figNeeds,
        { part: 'step1', title: 'Step 1: four builders that should not build',
          html:
          p(`Take CacheBuilder exactly as unit twelve left it and ask for the four`
            + ` pairs in the drawing. Then use each cache the way its option`
            + ` promises.`)
          + predict({ id: 'p-s1',
            q: `${k('new CacheBuilder().capacity(2).writeBehind(3).build()')}: no`
              + ` store was given. What happens at ${k('build()')}, and what happens`
              + ` to the two puts after it?`,
            keys: 'nothing|built|silent|no error|lost',
            a: `It builds. The puts are stored in the cache. Nothing is queued for a`
              + ` store, because there is no store, and nothing says so. The caller`
              + ` believes the data is being written behind.` })
          + predict({ id: 'p-s1b',
            q: `${k('pinning()')} on a cache with no capacity. ${k('pin("a")')} is`
              + ` called, then a thousand more puts. What does ${k('pin')} return,`
              + ` and how many entries are evicted?`,
            keys: 'true|none|zero|0',
            a: `It returns ${k('true')}: the entry is there and is now marked. And`
              + ` nothing is evicted, pinned or not, because a cache with no capacity`
              + ` never evicts. The option was accepted and can never act.` })
          + stepRun(1)
          + p(`${N('4', 's1.txt')} of the four were built and none said a word. Read`
            + ` the four second lines. Nothing was queued for the store. ${k('total')}`
            + ` was dropped where the caller asked for it to be computed again. Two`
            + ` gets of a missing key were two misses, with nothing remembered. And`
            + ` ${k('pin')} answered ${k('true')} on a cache that never evicts, so`
            + ` the pin protected the entry from nothing.`)
          + check({
            q: `Which of the four is the most dangerous in a real program, and why`
              + ` is "it did not throw" the problem?`,
            a: `Write-behind with no store. The program runs, every test that reads`
              + ` the cache passes, and the data is in memory only. It is found on`
              + ` the first restart. A wrong configuration that fails loudly costs a`
              + ` minute. One that works quietly costs the data.` })
          + say(`As unit twelve left it, CacheBuilder accepts an option whose`
            + ` subject is missing. All ${N('4', 's1.txt')} of the configurations I`
            + ` tried were built, and none of them told the caller.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
        { part: 'step2', title: 'Step 2: CacheBuilder checks itself before it builds',
          html:
          p(`The piece that is missing is a check, and the question is where it`
            + ` goes. Not in each option's method: ${k('writeBehind(3)')} may be`
            + ` called before ${k('store(...)')}, and that is a legal order. Not in`
            + ` the cache: by then a cache exists, and it may already have started a`
            + ` thread. The one moment when every option has been said and nothing`
            + ` has been made is the first line of ${k('build()')}.`)
          + p(`So ${k('build()')} gains one line, a call to a private method. It is`
            + ` named for what it does: ${k('validate()')}. Refusing a bad input at`
            + ` the door, before anything is changed, is called`
            + ` ${t('fail fast')}.`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'CacheBuilder.java'), from: 195,
              label: 'unit twelve', word: 'before' },
            fixed: { stage: S, file: STEP(2, 'CacheBuilder.java'), from: 195,
              label: 'with validate()', word: 'now' } })
          + p(`Four rules, each one sentence. A write policy needs a store. Computing`
            + ` dependents again needs something to compute with. Remembering an`
            + ` absence needs something that can report one. And an option about`
            + ` eviction needs a capacity, because a cache with no capacity never`
            + ` evicts. The cost, said before running it: a fixed number of field`
            + ` reads, so ${k('O(1)')}, once per cache.`)
          + predict({ id: 'p-s2',
            q: `Each of the four builders now also asks for a background sweeper`
              + ` with ${k('sweepEvery(1000)')}. After the four calls to`
              + ` ${k('build()')}, how many sweeper threads are running?`,
            keys: '0|zero|none|no',
            a: `None. ${k('validate()')} throws before ${k('new Cache<>(this)')}`
              + ` runs, so no cache exists and no thread was started. That is what`
              + ` "before a cache exists" buys.` })
          + stepRun(2)
          + p(`${N('4', 's2.txt')} of four refused, each with a sentence that names`
            + ` what is missing, and ${N('0', 's2.txt')} sweeper threads left`
            + ` behind. The lower half matters as much: the neighbour of each bad`
            + ` configuration still builds, and so does a builder with no option at`
            + ` all. A check that also refused good configurations would be worse`
            + ` than none.`)
          + table(['asked for', 'needs', 'what validate() reads', 'why this is "nothing" and not "unusual"'], [
            [k('writeBehind(n)'), 'a store', k('writePolicy != null && store == null'),
              'there is nowhere for a write to go'],
            [k('recomputeDependents()'), 'a loader or a store',
              k('recompute && loader == null && store == null'),
              'the cache cannot make a value; only the caller\'s code can'],
            [k('rememberAbsent(ttl)'), 'a loader or a store',
              k('negativeTtl > 0 && loader == null && store == null'),
              'without one, a miss is never looked up, so no absence is ever found'],
            [`${k('skipParents()')}, ${k('leastImpact()')}, ${k('pinning()')},`
              + ` ${k('admission()')}, ${k('wrap(...)')}`, 'a capacity',
              k('!bounded && (...)'),
              'all five only speak when a victim is chosen; with no capacity none ever is'],
          ])
          + check({
            q: `${k('store(s)')} sets a default write policy when none was chosen.`
              + ` Why is that not also done the other way round: ${k('writeBehind')}`
              + ` with no store quietly creating one?`,
            a: `A missing policy has a neutral default: write through. A missing`
              + ` store has none. CacheBuilder cannot invent where your data lives.`
              + ` A default is right when there is a value that changes nothing. When`
              + ` there is not, the honest answer is a refusal.` })
          + check({
            q: `What does ${k('validate()')} NOT catch?`,
            a: `Anything that is merely odd. A capacity of one with pinning builds.`
              + ` A time to live with a clock that is never advanced builds. It`
              + ` refuses only what cannot mean anything, and it knows nothing about`
              + ` values: a capacity of minus one is not checked here. That is a`
              + ` weak spot to own if asked.` })
          + say(`CacheBuilder has every option in hand at ${k('build()')} and nothing`
            + ` made yet, so that is where it checks them against each other. In my`
            + ` run ${N('4', 's2.txt')} meaningless configurations were refused with`
            + ` no thread started, and the five beside them built.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'order', kind: 'mechanism', covers: ['V11.01', 'K13'],
      short: 'The stack, in a stated order',
      question: 'In what order is the whole cache assembled, and does the order of the wrappers matter?',
      parts: [
        p(`CacheBuilder now refuses nonsense. Before the next piece, look at what it`
          + ` builds when the configuration is sound. Twelve units each added a`
          + ` layer or a concern. Said outermost first, with the reason for each`
          + ` position:`),
        figStack,
        table(['layer', 'why it sits there'], [
          ['the command loop and the manager',
            'they are how a program reaches a cache; they hold no entries'],
          ['levels', 'a level is a complete cache and must not know it is one, so the'
            + ' levels are outside the cache, not inside it'],
          ['loading and the store', 'a miss is the cache\'s business, but the loader and'
            + ' the store are the caller\'s code; they are called with the lock released'],
          ['the core and its one lock', 'expiry, the budget, dependencies, the one way'
            + ' out and the statistics all read and write the same map, so they share'
            + ' one lock'],
          ['the wrappers on the rule', 'each adds one opinion about victims and passes'
            + ' the rest on'],
          ['the rule', 'it knows an order of nodes and nothing else'],
        ]),
        predict({ id: 'p-stack',
          q: `The loader is the caller's code. In which layer of the drawing is it`
            + ` called: inside the core's lock, or outside it?`,
          keys: 'outside|released|not under|after',
          a: `Outside. The core registers the load under its lock, releases the`
            + ` lock, and only then calls the loader. That is why loading is drawn`
            + ` as a layer around the core and not as a part of it.` }),
        predict({ id: 'p-stack2',
          q: `Levels are drawn outside the cache. What would go wrong if a cache`
            + ` held a reference to "the level below me"?`,
          keys: 'know|coupled|lock|two locks|every',
          a: `Every cache would have to know it might be a level, and a put could`
            + ` hold one cache's lock while calling into another's. Built from`
            + ` outside, a level is a plain cache and the list of levels does the`
            + ` moving, one lock at a time.` }),
        check({
          q: `Say the six layers aloud, outermost first, with one reason each,`
            + ` without looking at the drawing. Which reason did you hesitate on?`,
          a: `The loop and the manager reach a cache and hold no entries. Levels`
            + ` are whole caches. Loading and the store are the caller's code,`
            + ` outside the lock. The core has one lock because its concerns share`
            + ` one map. Wrappers add one opinion each. The rule knows an order.` }),
        p(`There is no option that builds a cache without the lock. Safety under threads is`
          + ` not a layer you add; it has been inside the core since unit four.`),
        { part: 'wrappers', title: 'Two wrappers, two orders, one run',
          html:
          p(`${k('wrap')} on CacheBuilder says the last wrapper added is the`
            + ` outermost. So ${k('.admission().pinning()')} builds pinning around`
            + ` admission, and ${k('.pinning().admission()')} builds admission around`
            + ` pinning. A common worry: in the second order, admission is asked first`
            + ` and may let a newcomer contest a pinned entry.`)
          + predict({ id: 'p-order',
            q: `Capacity ${g(3)}, keys ${k('a')}, ${k('b')}, ${k('c')}, and ${k('a')}`
              + ` is pinned. ${k('d')} is put twice. Do the two orders print`
              + ` different keys?`,
            keys: 'same|no|identical|equal',
            a: `No. Both refuse the first put of ${k('d')} and both evict ${k('b')}`
              + ` on the second. The victims are chosen by the cache's walk, which`
              + ` asks ${k('protects')} of the whole stack, and a pinning wrapper`
              + ` answers yes wherever it sits. Admission is then handed the victims`
              + ` already chosen. Neither wrapper chooses a victim itself.` })
          + run({ stage: S, file: R('order.txt'), by: 'lab/u13/drivers/Order.java' })
          + p(`Over ${N('20000', 'order.txt')} seeded operations the two orders`
            + ` differed after ${N('0', 'order.txt')} of them. That is a property of`
            + ` this design and not of wrappers in general: here a wrapper answers`
            + ` one of two separate questions, "may this node leave?" and "may this`
            + ` key come in?", and the cache asks them in a fixed order of its own.`
            + ` A design where the admission wrapper picked its own victim would`
            + ` make the order matter.`)
          + say(`The order of the two wrappers does not change the result here: the`
            + ` cache chooses the victims by asking every layer, then asks admission`
            + ` about those victims. On ${N('20000', 'order.txt')} operations the two`
            + ` orders never differed.`,
          { from: 'measured', stage: S, run: R('order.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'sequence', kind: 'mechanism', covers: ['K13'],
      short: 'One put, one get, one remove',
      question: 'What does one put do, from its first line to its last, and why in that order?',
      parts: [
        p(`Every unit added lines to ${k('put')}. Here they are once, in the order`
          + ` they run, with the reason each line is where it is. This is the walk an`
          + ` interviewer asks for when they say "take me through a put".`),
        figPut,
        predict({ id: 'p-seq1',
          q: `Before you read the table: a put can be refused for three different`
            + ` reasons. Name them, and say whether any entry has left the cache`
            + ` when each refusal happens.`,
          keys: 'heavy|victim|admission|admit|none|nothing',
          a: `The value is heavier than the whole budget. No victim may leave,`
            + ` because every candidate is protected. Admission says the newcomer`
            + ` has not earned its place. In all three, no entry has left: the`
            + ` victims were chosen and not yet touched. One exception to "nothing`
            + ` changed": the purge of the expired has already run, and it stays.` }),
        predict({ id: 'p-seq2',
          q: `Which of the twelve steps run code the caller wrote?`,
          keys: 'two|twelve|2|12|weigher|listener',
          a: `Step two (the weigher and the cost function) and step twelve (the`
            + ` listener, the store, the loader for a recompute). Both are outside`
            + ` the lock. Every step between them is the cache's own code.` }),
        table(['step', 'what', 'why here', 'added by'], [
          ['one', 'refuse a null key or value', 'the cheapest check; nothing touched', 'unit one'],
          ['two', `build a node that is not in the cache yet: call the weigher and the`
            + ` cost function, set the time to live`,
            'these are the caller\'s code, so they run before the lock', 'units six and ten'],
          ['three', 'lock', '', 'unit four'],
          ['four', 'clear up to sixteen entries whose deadline has passed',
            'the expired are free room: never evict a live entry while a dead one holds space',
            'unit three'],
          ['five', 'find the key\'s node; an expired one leaves and counts as absent',
            'an update of a dead entry is an insert', 'unit three'],
          ['six', `decide: too heavy for the whole budget? how much room? then`
            + ` ${k('selectVictims')}`,
            'everything that can refuse is asked before anything changes', 'unit six'],
          ['seven', `a new key asks ${k('admit(key, victims)')}`,
            'the contest is against the entries that would really leave', 'unit twelve'],
          ['eight', `mutate: each victim leaves through ${k('exit(victim, EVICTED)')}`,
            'from here nothing can fail', 'unit five'],
          ['nine', 'update the held node, or insert the fresh one',
            'one node per key for its whole life, so the rule\'s position carries over',
            'unit one'],
          ['ten', 'push a heap pair if the deadline moved earlier; queue the store write',
            'one line per concern, each added by its stage', 'units three and eight'],
          ['eleven', 'on an update, what was computed from this key is dropped or queued',
            'the value changed, so they are wrong now', 'unit nine'],
          ['twelve', `unlock; then tell the listener, flush the store queue if due,`
            + ` recompute what is stale`,
            'listener, store and loader are the caller\'s code', 'units five, eight, nine'],
        ]),
        check({
          q: `Steps four and six both make room. Why is the purge of the expired`
            + ` BEFORE the choice of victims, and why is it bounded?`,
          a: `Before, because an expired entry is room that costs nothing: evicting`
            + ` a live entry while a dead one still holds space throws away a good`
            + ` value. Bounded, at sixteen, so that one put never pays for a thousand`
            + ` expired entries; the rest wait for the next write or the sweep.` }),
        check({
          q: `Where is the line between "decide" and "mutate", and what is true on`
            + ` each side of it?`,
          a: `After step seven. Above it the code only reads: a refusal there`
            + ` leaves the cache exactly as it was. Below it nothing can refuse.`
            + ` That one line is why "a refused put changes nothing" holds for every`
            + ` reason a put can be refused.` }),
        { part: 'get', title: 'A get',
          html:
          predict({ id: 'p-seq3',
            q: `A get finds the key's node, and its deadline has passed. Is that a`
              + ` hit or a miss, and is the rule told the entry was used?`,
            keys: 'miss|not told|no',
            a: `A miss, and the rule is not told. The entry leaves through the one`
              + ` way out with cause ${k('EXPIRED')} before the rule hears of the`
              + ` read. Otherwise a dead entry would be promoted and counted.` })
          + table(['step', 'what', 'why here'], [
            ['one', 'lock; find the node; an expired one leaves and counts as absent',
              'before the rule hears of it: an expired entry must not be promoted or counted as a hit'],
            ['two', `live: tell the rule ${k('onAccess')}; restart a time to live that`
              + ` counts from the last use; count a hit`,
              'a remembered absence is a hit that returns null: the loader is not asked again'],
            ['three', 'absent: count a miss; with no loader, return null', ''],
            ['four', 'with a loader: join the load in flight, or register a new one, in'
              + ' the same hold of the lock that saw the miss',
              'registered after unlocking, a put could land in between and the load would store an older value over it'],
            ['five', 'unlock; deliver events', ''],
            ['six', 'the thread that registered flushes the store queue, then calls the'
              + ' loader; the others wait for its answer',
              'the flush first, so a read-through cannot miss a write that is still queued'],
            ['seven', 'lock; forget the load; store what it found through the same'
              + ` write as a put, unless it was overtaken`,
              'overtaken means the key was written or removed while the loader ran'],
          ]) },
        { part: 'remove', title: 'A remove, and every other way out',
          html:
          table(['step', 'what', 'why here'], [
            ['one', 'lock; mark any load of this key overtaken; queue a delete for the store',
              'a load that started before the remove must not bring the value back'],
            ['two', 'find the node; absent: return null', ''],
            ['three', `${k('exit(node, REMOVED)')}: out of the map, ${k('onRemove')} on`
              + ` the rule, weight given back, the event counted and queued, and every`
              + ` entry computed from it out through the same method`,
              'one method, so "every exit is told once" is true by construction'],
            ['four', 'unlock; deliver events', ''],
          ])
          + p(`Evicted, expired, removed, cleared, invalidated, refused by the store,`
            + ` taken out by a dependency: every way out is step three of this`
            + ` table.`) },
        { part: 'cost', title: 'What each costs, said before it is typed',
          html:
          table(['operation', 'cost', 'what to say with it'], [
            [k('get'), k('O(1)'), 'every rule; under expire-after-access a read writes one field and no heap'],
            [k('put'), `${k('O(1)')}; ${k('O(log n)')} when it pushes a heap pair`,
              'plus at most sixteen heap pops of purge'],
            [`${k('put')} under least impact`, k('O(n log n)'),
              'it sorts every candidate; said aloud as the known cost'],
            [`${k('remove')}, ${k('pin')}, ${k('peek')}`, k('O(1)'),
              'a remove with d dependents is O(d)'],
            [k('sweep(k)'), k('O(k log n)'), ''],
            [`${k('keys')}, ${k('clear')}, ${k('setPolicy')}`, k('O(n)'), ''],
            [k('CacheBuilder.build'), k('O(1)'), 'validate reads a fixed number of fields'],
            [k('CacheManager.cache'), `${k('O(1)')} expected`,
              'one hash lookup; the first request also pays for one build'],
            [k('CommandLoop.run'), `${k('O(1)')} to find the handler`,
              'then whatever the cache call costs; KEYS sorts, so O(n log n)'],
          ]) },
        say(`A put refuses a null, weighs the value outside the lock, then under the`
          + ` lock clears what has expired, decides who would leave and whether the`
          + ` newcomer is admitted, and only then changes anything. After the lock it`
          + ` tells the listener and the store. Decide, then mutate; the caller's`
          + ` code never under the lock.`,
        { from: 'kit practice' }),
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'walk', kind: 'mechanism', covers: ['K13', 'V11.01'],
      short: 'Eleven operations, every concern on',
      nofig: 'the stepper draws the entries, their weights and which are protected, frame'
        + ' by frame, from a recording of the finished cache',
      question: 'One cache with every option on: what does each operation do to it?',
      parts: [
        p(`Now the sequence on a real cache. A budget of ${g(12)} bytes, least`
          + ` frequently used, a time to live of ${g(100)} ticks, a store written`
          + ` behind in batches of two, absences remembered, parents skipped,`
          + ` admission, pinning. The store starts with one row, ${k('cfg')}. Eleven`
          + ` operations; answer before each step that asks.`),
        stepper({
          id: 'st-assembly',
          caption: 'A budget of twelve bytes; eleven operations on the finished cache.',
          tracks: [
            { label: 'every concern on', stage: S, rec: R('trace.json'),
              by: 'lab/u13/drivers/Trace.java' },
          ],
          predicts: {
            1: { about: 'put b (4 bytes)', keys: 'both|two|a and b|written',
              q: 'After put a, one write was queued and the store had not seen it.'
                + ' The batch size is two. After put b, what does the store hold?',
              a: 'Both. The queue reached two, so the write policy asked for a flush,'
                + ' and it ran after the lock was released.' },
            4: { about: 'get none again', keys: 'no|not|two|hit|same',
              q: 'The first get of none read the store and found no row. Does this'
                + ' second get read the store again?',
              a: 'No. The absence was stored as an entry of weight one, so this is'
                + ' a hit that returns null. The store has still been read twice.' },
            7: { about: 'put c (4 bytes)', keys: 'refused|rejected|no|nothing',
              q: 'The cache is full at twelve of twelve. a is pinned and is b\'s'
                + ' parent. c needs four bytes and has never been asked for. What'
                + ' happens?',
              a: 'Refused, nothing changed. The walk passes a over (pinned, and a'
                + ' parent) and offers b. Admission compares c, asked for once, with'
                + ' b, asked for once: not more often, so c loses.' },
            8: { about: 'put c again', keys: 'b|evicted',
              q: 'The same put a second time. What is different now, and who'
                + ' leaves?',
              a: 'c has now been asked for twice, more often than b. It is admitted'
                + ' and b is evicted. a stays: it was never offered.' },
            10: { about: 'flush', keys: 'yes|still|all|four|keeps',
              q: 'Every entry has expired and the cache is empty. Does the store'
                + ' still hold a, b and c?',
              a: 'Yes. Expiry and eviction are the cache forgetting; they are not'
                + ' deletes. Only a remove queues a delete for the store.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u13/drivers/Trace.java' }),
        table(['operation', 'the concerns that acted', 'the step of the sequence'], [
          ['put b', 'the budget, write-behind', 'ten, then twelve: queued under the lock, written after it'],
          ['get cfg', 'loading, the store', 'get, steps four to seven'],
          ['get none, twice', 'remembered absence, the budget (it weighs one)', 'get, step two the second time'],
          ['put c', 'pinning, the parent guard, admission, the refusal', 'six and seven: decided, never mutated'],
          ['put c again', 'admission, eviction, the listener', 'seven, eight, twelve'],
          ['the sweep', 'expiry, the heap, the one way out', 'every exit is step three of remove'],
        ]),
        check({
          q: `At the first ${k('put c')}, ${k('a')} was protected twice over: pinned,`
            + ` and a parent under skip. Which of the two did the work?`,
          a: `Either would have. The walk asks ${k('protects(node)')} of the`
            + ` outermost wrapper, and each layer answers "mine, or whatever the`
            + ` layer inside says". The first yes wins and the walk moves on. You`
            + ` cannot tell from outside which layer said it, and you do not need`
            + ` to.` }),
        say(`With every option on, one refused put touched four concerns and changed`
          + ` nothing: the recording shows ${N('1', 'trace.txt')} put refused,`
          + ` ${N('5', 'trace.txt')} exits heard, and the cache empty at the end`
          + ` with the store still holding its rows.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'manager', kind: 'mechanism', covers: ['V11.02'],
      short: 'Caches by name',
      question: 'How do two parts of one program get the same cache?',
      parts: [
        p(`One builder builds one cache. A real program has several: users,`
          + ` sessions, prices. And the same cache is wanted in more than one place:`
          + ` the login code writes a user, the profile code reads it.`),
        figRace,
        { part: 'step3', title: 'Step 3: two places, one name, and a map',
          html:
          p(`First with nothing: each place builds its own. Then with the obvious`
            + ` fix, a map from a name to a cache: look the name up, and if it is not`
            + ` there, build and put. Call a map like that a ${t('registry')}.`)
          + fileBench({ stage: S, file: 'lab/u13/wrong/CheckThenPutManager.java',
            notes: [
              { lines: '19-25', text: `Look. If absent, build and put. Two steps, and`
                + ` nothing holds the map between them. The configuration is handed`
                + ` in as a ${k('Supplier')}: something that makes a builder when`
                + ` asked, so it runs only when a cache is really built.` },
            ] })
          + p(`With one caller at a time it is correct. The run then sends two`
            + ` callers at the same new name. Nothing is left to chance: the first`
            + ` caller's configuration starts the second caller and waits until that`
            + ` thread has finished or cannot move. No sleep, no timing.`)
          + predict({ id: 'p-s3',
            q: `The first caller has looked and found nothing. Before it puts, the`
              + ` second caller runs to its end: looks, builds, puts, and writes`
              + ` ${k('u1')} into its cache. Then the first caller puts. Where is`
              + ` ${k('u1')} now?`,
            keys: 'lost|gone|unreachable|first|other|null|nowhere',
            a: `In a cache that no name leads to. The first caller's put replaced`
              + ` the map's entry. The second caller still holds its own cache and`
              + ` keeps writing to it; everyone who asks the registry from now on`
              + ` gets the other one.` })
          + stepRun(3)
          + p(`${N('2', 's3.txt')} caches were built for one name, and a later`
            + ` request reads ${k('u1')} as ${k('null')}. No exception, no warning.`
            + ` This is the same fault as unit four's lost update, one level up: a`
            + ` check and an act with a gap between them.`)
          + say(`A registry that looks and then puts is two steps. I forced a second`
            + ` caller between them and got ${N('2', 's3.txt')} caches for one name,`
            + ` with a write lost to the one nobody can reach.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
        { part: 'step4', title: 'Step 4: the look and the put, as one step',
          html:
          p(`The look and the put have to be one step. A lock around the method`
            + ` would do it, and would make every request for every name wait on one`
            + ` lock. ${t('ConcurrentHashMap')} is the library's map that is safe to use from`
            + ` many threads, and its ${k('computeIfAbsent')} does it per name:`
            + ` for one key, the function runs at most once, and a second caller for`
            + ` the same key waits for it. Doing the look and the create together is`
            + ` ${t('get-or-create')}. The class is ${k('CacheManager')}.`)
          + diffBench({
            broken: { stage: S, file: 'lab/u13/wrong/CheckThenPutManager.java',
              from: 16, to: 25, label: 'look, then put', word: 'two steps' },
            fixed: { stage: S, file: 'services/CacheManager.java', from: 16, to: 23,
              label: 'one step', word: 'one step' } })
          + p(`Said before the run: one hash lookup, so ${k('O(1)')} expected; the`
            + ` first request for a name also pays for one build.`)
          + predict({ id: 'p-s4',
            q: `The same forced schedule. While the first caller is inside its`
              + ` configuration, what state is the second caller's thread in, and how`
              + ` many configurations run in all?`,
            keys: 'blocked|waiting|one|1',
            a: `Blocked, on the map's own lock for that name. One configuration`
              + ` runs. When the first caller finishes, the second finds the cache`
              + ` there and its own configuration is never called.` })
          + predict({ id: 'p-s4b',
            q: `A later request asks for ${k('users')} again, with a configuration`
              + ` that says capacity ninety-nine. The cache was built with capacity`
              + ` two. Which capacity does the caller get?`,
            keys: 'two|2|first|same',
            a: `Two. The name exists, so the configuration is never run. The first`
              + ` configuration for a name wins, silently.` })
          + stepRun(4)
          + p(`${N('1', 's4.txt')} cache, and the later request reads ${k('u1')}.`
            + ` Three more things in that run, each the need for a line of the`
            + ` class:`)
          + table(['what the run shows', 'the piece it needed'], [
            [`a later request asked for capacity ninety-nine and got the cache of`
              + ` capacity two`,
              `the configuration is a ${k('Supplier')}: the second one is never run,`
              + ` so it costs nothing and starts no thread. The first configuration`
              + ` wins; that is a decision, and it is the one to say aloud`],
            [`a configuration that ${k('validate()')} refuses leaves no name behind`,
              `nothing extra: ${k('computeIfAbsent')} stores nothing when its`
              + ` function throws. Step 2 and step 4 meet here`],
            [`three caches each run a sweeper thread, and the program needs to list`
              + ` and stop them`,
              `${k('names()')}, sorted so a listing is stable; and ${k('close()')},`
              + ` which closes every cache. ${N('3', 's4.txt')} sweepers before,`
              + ` ${N('0', 's4.txt')} after`],
          ])
          + check({
            q: `${k('CacheManager')} is an object you create with ${k('new')}. Why`
              + ` not one static instance that the whole program shares?`,
            a: `A static instance is a hidden global. Two tests would share one`
              + ` cache named "users" and pass or fail by the order they run in.`
              + ` Passing the manager to the code that needs it costs one parameter`
              + ` and keeps each test, and each part of a program, apart. If the`
              + ` program wants exactly one, it creates exactly one.` })
          + check({
            q: `The method returns ${k('Cache<K, V>')} from a map of`
              + ` ${k('Cache<?, ?>')}. What can go wrong, and who is trusted?`,
            a: `The cast is unchecked. If one place asks for "users" as a cache of`
              + ` strings and another as a cache of numbers, both get the same`
              + ` object and the second fails later with a class cast, far from the`
              + ` cause. The caller is trusted to use one type per name. A stricter`
              + ` design would key the map by name and types; this one says the`
              + ` weakness aloud.` })
          + check({
            q: `The configuration runs inside ${k('computeIfAbsent')}. What must`
              + ` it never do?`,
            a: `Ask the same manager for another cache. The function runs while the`
              + ` map holds its lock for that name, and a nested call can deadlock`
              + ` or throw. It is the caller's code under a lock, the thing every`
              + ` other unit avoided. Here it is accepted, because building a cache`
              + ` is short and touches nothing shared, and it is said aloud.` })
          + say(`The manager is a map from a name to a cache with get-or-create in`
            + ` one atomic step. Under the same forced schedule it built`
            + ` ${N('1', 's4.txt')} cache, the second caller blocked until it`
            + ` existed, and the second configuration never ran.`,
          { from: 'measured', stage: S, run: R('s4.txt') })
          + say(`A cache manager, named caches made from configuration behind one`
            + ` front, is asked for in three of the newer question-bank prompts,`
            + ` from Amazon, PhonePe and Ixigo.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + p(`The earlier prep built a cache from a name with a builder and`
            + ` stopped there: ${c3('u07', 'wiring', 'building a cache from a name')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'loop', kind: 'mechanism', covers: ['V11.03'],
      short: 'A line in, a line out',
      question: 'How does a line of text become a call on the cache?',
      parts: [
        p(`Some rounds hand you the commands, not the methods: ${k('SET a 1')}, ${k('GET a')},`
          + ` one per line, and the program prints one line back for each. The`
          + ` cache does not change. What is new is a small front that reads a line`
          + ` and calls a method.`),
        { part: 'step5', title: 'Step 5: an if for each word',
          html:
          p(`The first version most people write: split the line, and an`
            + ` ${k('if')} for each command word.`)
          + fileBench({ stage: S, file: 'lab/u13/steps/s5/IfChainLoop.java', notes: [
            { lines: '22-24', text: `${k('args[1]')} and ${k('args[2]')} are read with`
              + ` no check that they are there.` },
            { lines: '25-31', text: `Three commands, three branches. A fourth command`
              + ` is a fourth branch in this method.` },
            { lines: '34-38', text: `Whatever ${k('run')} throws leaves this loop.` },
          ] })
          + predict({ id: 'p-s5',
            q: `A client sends six lines. The third is ${k('GET')} with no key. How`
              + ` many of the six get an answer?`,
            keys: '2|two',
            a: `Two. ${k('args[1]')} does not exist, the read throws, and the`
              + ` exception leaves ${k('serve')}. The client's next line,`
              + ` ${k('SET b 2')}, is never run. One typing mistake ended the`
              + ` session.` })
          + stepRun(5)
          + p(`${N('2', 's5.txt')} of six lines answered. Two faults in one small`
            + ` class. A bad line is treated as a bug in the server when it is input`
            + ` from outside. And the list of commands is spread through a method,`
            + ` so adding one means editing code that already works.`) },
        { part: 'step6', title: 'Step 6: a table of handlers',
          html:
          p(`Both faults have one fix each. The commands become data: a map from a`
            + ` word to a function that takes the split line and returns the answer.`
            + ` Looking a word up in a map of functions is a ${t('dispatch table')}.`
            + ` And the one place that calls a handler wraps the call, so anything a`
            + ` line does wrong comes back as a line.`)
          + figTable
          + diffBench({
            broken: { stage: S, file: 'lab/u13/steps/s5/IfChainLoop.java', from: 19,
              to: 38, label: 'an if for each word', word: 'before' },
            fixed: { stage: S, file: 'services/CommandLoop.java', from: 34, to: 53,
              label: 'a table of handlers', word: 'now' } })
          + p(`${k('run')} no longer names a single command. Said before the run:`
            + ` finding the handler is a lookup in a sorted map of six, so`
            + ` ${k('O(1)')} for a fixed table; the rest is the cache call.`)
          + predict({ id: 'p-s6',
            q: `The same six lines. What does the client get back for ${k('GET')}`
              + ` with no key and for ${k('FLY away')}, and does ${k('SET b 2')}`
              + ` run?`,
            keys: 'ERR|error|yes|runs',
            a: `An error line each: one says the command needs more arguments, the`
              + ` other that the command is unknown. And ${k('SET b 2')} runs,`
              + ` because the loop read on.` })
          + predict({ id: 'p-s6b',
            q: `${k('set t 1 50')} then, fifty ticks later, ${k('get t')}. What`
              + ` comes back, and which part of the cache made it so?`,
            keys: 'nil|expired|gone',
            a: `${k('(nil)')}. The fourth word is a time to live, handed to`
              + ` ${k('put(key, value, ttl)')}. Expiry is unit three's; the loop only`
              + ` passed a number through.` })
          + stepRun(6)
          + p(`${N('6', 's6.txt')} of six answered, ${N('2', 's6.txt')} of them with`
            + ` an error line, and ${k('SET b 2')} ran. The lower half is the rest`
            + ` of what a line can be:`)
          + table(['the line', 'what handled it'], [
            [`${k('set t 1 50')}, lower case, with a fourth word`,
              `${k('toUpperCase()')} on the command word; ${k('set')} reads an`
              + ` optional time to live, and without one passes ${k('Cache.NO_TTL')}`],
            [k('SET u 1 soon'), `${k('Long.parseLong')} throws; the second`
              + ` ${k('catch')} turns any refusal into ${k('ERR')} and its message`],
            ['a blank line', `${k('serve')} skips it: no answer, no error`],
            [k('QUIT'), `${k('serve')} returns. It is handled there and not in the`
              + ` table, because it ends the loop and is not a call on the cache`],
          ])
          + check({
            q: `${k('GET')} with no key is caught as`
              + ` ${k('ArrayIndexOutOfBoundsException')}. Is catching that a good`
              + ` way to count arguments?`,
            a: `It is short, and it is a weak spot. It catches the same exception`
              + ` from anywhere inside the handler, so a real bug with an index`
              + ` would be reported to the client as "needs more arguments". The`
              + ` stronger version stores each command's argument count beside its`
              + ` handler and checks before calling. Say that if asked; under a`
              + ` clock, the short one is defensible.` })
          + check({
            q: `What would a ${k('MGET')} command cost in each version?`,
            a: `In the if-chain: a new branch inside ${k('run')}. In the table: one`
              + ` ${k('handlers.put')} line in the constructor, and ${k('run')} and`
              + ` ${k('serve')} are not opened. Unit twenty-one adds`
              + ` ${k('BEGIN')}, ${k('COMMIT')} and ${k('ROLLBACK')} that way.` })
          + say(`The front is a table from a command word to a handler, and one try`
            + ` around the call. A bad line gets an error line and the loop reads`
            + ` the next one: ${N('6', 's6.txt')} of six lines answered where the`
            + ` if-chain answered ${N('2', 's5.txt')}.`,
          { from: 'measured', stage: S, run: R('s6.txt') })
          + say(`One of the newer question-bank prompts lists its commands by name,`
            + ` among them a statistics command and a clear command.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + p(`One loop serves one client and holds no lock of its own: the cache it`
            + ` calls is already safe. A server that runs every command on a single`
            + ` thread instead of locking is a different design, measured in the`
            + ` earlier prep: ${c3('u41', 'loop', 'a command loop on one thread')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'result', kind: 'result', covers: ['K13', 'V11.01', 'V11.02', 'V11.03'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with its'
        + ' notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 2, step 4 and step 6 are the product. In the folders a reviewer expects it is`
          + ` two new files in ${k('services/')}, one new entry file, and added lines`
          + ` in ${k('CacheBuilder')} and ${k('Main')}. Typed in this order:`
          + ` ${k('CacheBuilder')}, the manager, the loop, the entry files. No line of an earlier`
          + ` stage was changed or removed, and ${k('Cache')} was not opened.`),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the check is in ${k('build()')} and not in each option or in the`
              + ` cache.`,
            `Why a missing store is refused and a missing write policy gets a`
              + ` default.`,
            `Why the manager is handed a ${k('Supplier')} and not a built cache.`,
            `Why the first configuration for a name wins.`,
            `Why the manager is an object and not a static instance.`,
            `Why the commands are a table and where ${k('QUIT')} is handled.`,
            `Why a bad line is an answer and not an exception.`,
          ],
        }),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '204-205', text: `Step 2. ${k('bounded')}: a capacity was set.`
            + ` The default, ${k('Integer.MAX_VALUE')}, means no capacity.` },
          { lines: '206-216', text: `Three options and the thing each acts on. A`
            + ` store counts as a loader: a miss can read through it.` },
          { lines: '217-221', text: `Every option that only speaks when a victim is`
            + ` chosen. ${k('wrappers')} covers ${k('admission()')} and any`
            + ` ${k('wrap(...)')}.` },
          { lines: '225', text: `The one line added to ${k('build()')}. It throws`
            + ` before the cache's constructor runs.` },
        ] }),
        flow(`The manager is a map and three short methods.`),
        fileBench({ stage: S, file: 'services/CacheManager.java', notes: [
          { lines: '16', text: `Step 4. One map for caches of every type, so the`
            + ` values are ${k('Cache<?, ?>')}.` },
          { lines: '18-23', text: `Get-or-create. The supplier runs inside`
            + ` ${k('computeIfAbsent')}, at most once for a name. The cast is`
            + ` unchecked, and marked so.` },
          { lines: '25-27', text: `A sorted copy: a listing does not change order`
            + ` between two calls.` },
          { lines: '29-31', text: `Each cache's ${k('close()')} stops its sweeper and`
            + ` flushes its store queue.` },
        ] }),
        flow(`The loop holds one cache and the table.`),
        fileBench({ stage: S, file: 'services/CommandLoop.java', notes: [
          { lines: '18-19', text: `Step 6. The table. A ${t('TreeMap')} is the library's map that`
            + ` keeps its keys sorted: the words in order, for a help listing later.` },
          { lines: '23-28', text: `Six entries. A new command is a seventh line`
            + ` here.` },
          { lines: '35-37', text: `Split, look up, refuse an unknown word.` },
          { lines: '38-44', text: `The one call site, and the two ways a line can be`
            + ` wrong.` },
          { lines: '47-53', text: `Read until the input ends or says ${k('QUIT')}.` },
          { lines: '55-59', text: `The one handler long enough to be a method.` },
        ] }),
        flow(`The entry file of this concern: one cache with every option on, the`
          + ` three refusals, the manager, and twelve lines through the loop.`),
        fileBench({ stage: S, file: 'AssemblyMain.java', notes: [
          { lines: '21-34', text: `Twelve options on one builder. This is the cache`
            + ` the stepper above recorded.` },
          { lines: '48-55', text: `The refused put and the admitted one.` },
          { lines: '65-70', text: `Step 2: three configurations that mean nothing.` },
          { lines: '73-82', text: `Step 4: the second request asks for a capacity of`
            + ` ninety-nine and gets the first cache.` },
          { lines: '85-91', text: `Step 6: twelve lines, two of them wrong.` },
        ] }),
        flow(`Run, it prints this. The first part is long, so it is shown in two`
          + ` pieces: up to the pin, and from the second put of ${k('c')} on. The`
          + ` one line left out between them is the refused put the stepper asked`
          + ` you about; it is wider than this column.`),
        run({ stage: S, file: R('assembly.txt'), by: 'AssemblyMain.java', to: 5 }),
        flow(`Then the admitted put, the sweep, the three refusals, the manager and`
          + ` the loop.`),
        run({ stage: S, file: R('assembly.txt'), by: 'AssemblyMain.java', from: 7 }),
        flow(`${k('Main')} gains a requirement and two lines of ledger. Its demo is`
          + ` untouched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '33', text: `The requirement, numbered after the earlier ones.` },
          { lines: '57-58', text: `The ledger: two classes, and the stage that added`
            + ` them.` },
        ] }),
        p(`${k('Main')} still builds its cache with ${k('new Cache<>(2)')}, which`
          + ` never goes through CacheBuilder. It prints what stage one printed:`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the files this stage did not touch: the cache itself, every rule,`
          + ` every wrapper, every model, the store, and all eleven earlier entry`
          + ` files.`),
        pointedAt(S, UNTOUCHED.map(file => ({ file, why: 'as unit twelve left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'allon', kind: 'result', covers: ['K13', 'V11.01'],
      short: 'Every concern on, in one run',
      nofig: 'the section is three runs of counts; the states they count are the ones'
        + ' the stepper above draws',
      question: 'Does the whole stack hold when everything is switched on at once?',
      parts: [
        p(`Each unit forced its own concern against the ones under it. This is the`
          + ` first place where all of them can be on in one cache. One builder with`
          + ` every option; seeded random operations; and after each one the whole`
          + ` invariant sheet is read, not the lines one unit added.`),
        predict({ id: 'p-allon',
          q: `Budget forty bytes, thirty keys, admission on. Of the puts in a long`
            + ` random run, would you expect more to be refused or more to evict?`,
          keys: 'refused|rejected|more refused',
          a: `More are refused. With admission on, a new key must have been asked`
            + ` for more often than everything it would push out, and in a random`
            + ` workload most newcomers have not been. Each refusal is a put that`
            + ` changed nothing.` }),
        run({ stage: S, file: R('allon.txt'), by: 'lab/u13/drivers/AllOn.java' }),
        table(['the meeting', 'what the run shows'], [
          ['every concern fired in one cache',
            `${N('4653', 'allon.txt')} puts refused, ${N('2598', 'allon.txt')}`
            + ` evicted, ${N('975', 'allon.txt')} expired, ${N('123', 'allon.txt')}`
            + ` taken out by a dependency, ${N('341', 'allon.txt')} pins, and the`
            + ` store read and written`],
          ['the one way out against all of them',
            `${N('7554', 'allon.txt')} exits counted and ${N('7554', 'allon.txt')}`
            + ` events heard: every exit told once, whatever caused it`],
          ['the whole sheet, after every operation',
            `read ${N('20000', 'allon.txt')} times, broken ${N('0', 'allon.txt')}`],
          ['the one lock against all of them',
            `four threads on the same cache: nothing thrown, the sheet whole`
            + ` afterwards, and the exits counted equal the events heard. The`
            + ` count itself differs from run to run, so the program prints`
            + ` only whether the two agree`],
        ]),
        p(`The oracle carried from unit one runs the same idea with a model beside`
          + ` it: every answer of the cache is compared with a map that is too`
          + ` simple to be wrong. This stage did not change it, and it did not need`
          + ` to: the front adds no state to the cache.`),
        run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' }),
        p(`And the tower's own test. Each of the eleven earlier concerns has an`
          + ` entry file. Run on this stage, all ${N('11', 'tower.txt')} print, byte`
          + ` for byte, what they printed before:`),
        run({ stage: S, file: R('tower.txt'), by: 'lab/u13/run-all.sh' }),
        check({
          q: `What do these three runs NOT prove?`,
          a: `That the cache is correct under every schedule of threads. The`
            + ` threaded part reads the sheet after the threads stop, not between`
            + ` their steps, and it ran one schedule. They also say nothing about`
            + ` speed. What they do show: twenty thousand single-thread operations`
            + ` with every option on never left the cache in a state the sheet`
            + ` forbids, and no exit went untold.` }),
        say(`With every option on in one cache, the invariant sheet held at`
          + ` ${N('20000', 'allon.txt')} readings and every exit was told exactly`
          + ` once: ${N('7554', 'allon.txt')} counted, ${N('7554', 'allon.txt')}`
          + ` heard.`,
        { from: 'measured', stage: S, run: R('allon.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'cost', kind: 'result', covers: ['S9', 'K13'],
      short: 'What each change cost',
      nofig: 'the section is one table of counts from the files and a second that reads'
        + ' it against the plan',
      question: 'Is it extensible? What did each new requirement actually cost?',
      parts: [
        p(`"Is this design extensible?" is answered with counts, not adjectives.`
          + ` Sixteen stages make fifteen changes. For each, a program counted the`
          + ` classes added, the classes changed, the classes left alone, the lines`
          + ` added to classes that already existed, and the lines of an earlier`
          + ` stage that were taken out or rewritten.`),
        predict({ id: 'p-cost',
          q: `Which one class would you expect to have changed in almost every`
            + ` stage, and is that a strength or a weakness?`,
          keys: 'Cache|core|service',
          a: `${k('Cache')}. It is the weakness to name before you are asked. Every`
            + ` concern that shares the lock and the map adds lines to that one`
            + ` class. What kept it workable: the lines were added, almost never`
            + ` rewritten.` }),
        run({ stage: S, file: R('cost.txt'), by: 'lab/u13/drivers/cost.js' }),
        table(['what the plan estimated', 'what was counted', 'how it reads'], [
          ['one more front: one new file',
            `this stage: ${N('2', 'cost.txt')} classes added, one changed,`
            + ` ${N('39', 'cost.txt')} untouched, ${N('25', 'cost.txt')} lines added,`
            + ` none rewritten`,
            'held. The loop and the manager touched nothing; the lines are validate'],
          ['one more wrapper on the rule: one new file',
            `unit twelve's stage: three classes added, but six changed and`
            + ` ${N('79', 'cost.txt')} lines added`,
            'understated. Pinning needed a flag on the node; admission needed a new'
            + ' question on the rule\'s interface and a line in the walk. A wrapper'
            + ' that answers an EXISTING question is one file; one that needs a new'
            + ' question is not'],
          ['levels: a list of whole caches; one more level is no new file',
            `unit eleven's stage, which brought levels in: three classes added, one`
            + ` class changed by ${N('14', 'cost.txt')} lines, and the cache not`
            + ` opened`,
            'held where it matters. Levels are built from whole caches, outside the'
            + ' core. The count is of bringing levels in, not of one more level;'
            + ' that is a number in a list'],
          ['thread safety: a lock inside the cache',
            `unit four's stage: no class added, ${N('196', 'cost.txt')} lines added`
            + ` and ${N('28', 'cost.txt')} rewritten, the most of any stage`,
            'the one concern that is not a seam. It goes through every method, and'
            + ' it was paid once, early'],
          ['the core class',
            `${k('Cache')} changed in ${N('13', 'cost.txt')} of fifteen stages`,
            'the weak spot. Single responsibility is bent: one class owns the map,'
            + ' the lock and every concern that needs both'],
          ['everything shipped earlier',
            `${N('94', 'cost.txt')} earlier lines rewritten across all fifteen`
            + ` changes, against ${N('50', 'cost.txt')} classes added`,
            'the stages grew by adding. A rewritten line here includes a line that'
            + ' was only re-wrapped'],
        ]),
        check({
          q: `An interviewer says: "Thirteen of fifteen changes opened your main`
            + ` class. That is not open/closed." What do you answer?`,
          a: `That it is true, and where the line is. The seams are closed: a new`
            + ` rule, a new expiry policy, a new write policy, a new wrapper for an`
            + ` existing question, a new command, a new named cache are each one`
            + ` file with the core untouched. A new CONCERN, something that must`
            + ` hold under the same lock as the map, adds lines to the core. I chose`
            + ` one lock and one class over a set of collaborating classes that`
            + ` would need the lock passed between them. The price is a long class;`
            + ` what it buys is that decide-then-mutate is visible in one method.` }),
        say(`Across fifteen changes the design added ${N('50', 'cost.txt')} classes`
          + ` and rewrote ${N('94', 'cost.txt')} earlier lines. The core class changed`
          + ` in ${N('13', 'cost.txt')} of them, by addition; that is the weak spot,`
          + ` and it is the price of one lock.`,
        { from: 'measured', stage: S, run: R('cost.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'machines', kind: 'result', covers: ['V11.04', 'S3'],
      short: 'More than one machine, spoken',
      question: 'What breaks first at scale, and what do you say when asked to distribute it?',
      parts: [
        p(`${k('Main')} has said it since unit one: more than one machine is out of`
          + ` scope. It is still asked, usually as the last five minutes. Nothing is`
          + ` typed for it. A second process is not a class design, and no check in`
          + ` an interview room can run one. What is wanted is a clear spoken`
          + ` answer in the right order.`),
        figRing,
        steps([
          `<b>What breaks first, on one machine.</b> The one lock. Every operation`
            + ` on every key waits for it. Unit four measured that and ran the`
            + ` striped version in its lab. Say: "first I would stripe the lock by`
            + ` key; that is a change inside one class."`,
          `<b>Then memory.</b> One process holds only so much. Now it has to be`
            + ` more than one process, and each one is this cache, unchanged.`,
          `<b>Which node owns a key.</b> Hash the key onto a ring and walk to the`
            + ` next node. A plain "hash modulo the node count" moves almost every`
            + ` key when a node is added; a ring moves only the keys of one arc.`,
          `<b>What if the node is down.</b> Keep a copy on the next node of the`
            + ` ring. Then say what a read may see: the copy can be behind.`,
          `<b>How a change reaches the copies.</b> Either each write is sent to the`
            + ` copies, or each node is told to drop the key. Say which, and that a`
            + ` time to live bounds how long a stale copy can live.`,
          `<b>What you would not promise.</b> That every node agrees at every`
            + ` moment. A cache is allowed to be a little behind; say so, and say`
            + ` what bounds it.`,
        ]),
        table(['the question', 'one process: built here', 'more than one: said'], [
          ['where is the key?', 'one map', 'the ring decides the node; then that node\'s map'],
          ['two writers at once', 'one lock, measured in unit four', 'two nodes can both accept a write; one must win by a rule'],
          ['a changed value', 'the dependents are dropped or recomputed, under the lock',
            'every node holding a copy has to hear of it'],
          ['a key everyone asks for', 'the lock is short', 'one node takes all its traffic; spread it by copies'],
        ]),
        p(`Each of these is built and run in the earlier prep, on its own classes:`
          + ` ${c3('u36', 'cluster', 'routing, the ring, and a node joining')};`
          + ` ${c3('u37', 'replica', 'a copy on two nodes, and telling every node')}.`
          + ` And for the format where there is no code at all, only the talk:`
          + ` ${c3('u42', 'talk', 'a round with no code')}.`),
        check({
          q: `Asked "make it distributed", what is the first sentence?`,
          a: `A sentence about one machine. "On one machine the lock is the first`
            + ` thing to go, and striping fixes that inside the class. Past one`
            + ` machine's memory it becomes several of these caches and a layer that`
            + ` routes a key to one." Then the ring. Starting at the ring skips the`
            + ` cheaper fix.` }),
        say(`More than one machine is a layer outside this class: a ring decides`
          + ` which node owns a key, a copy on the next node covers a failure, and a`
          + ` write tells the copies. Each node is this cache as built. The first`
          + ` thing to break on one machine is the single lock.`,
        { from: 'kit practice' }),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'names', kind: 'result', covers: ['S9', 'K13'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind it`
          + ` in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Builder`,
            `${k('CacheBuilder')}, with ${k('validate()')} at ${k('build()')}`,
            `"Every option has a default that changes nothing, and a configuration`
            + ` that means nothing is refused before a cache exists."`,
            `${N('4', 's2.txt')} bad configurations refused with no thread started;`
            + ` ${k('Main')}, which uses no option, prints what it printed in stage`
            + ` one`,
            `for an object with two or three fields that are always given; then a`
            + ` constructor says more with less`],
          [`Fail fast`,
            `${k('validate()')}; the unknown word refused in ${k('run')}`,
            `"A bad input is refused where it enters, with nothing changed."`,
            `write-behind with no store is an exception at start-up and not lost`
            + ` data found at a restart`,
            `when a partial result is worth more than none: a batch import that`
            + ` should skip one bad row and carry on`],
          [`Registry`,
            k('CacheManager'),
            `"A map from a name to a cache, with get-or-create as one atomic`
            + ` step."`,
            `${N('1', 's4.txt')} cache for one name where look-then-put built`
            + ` ${N('2', 's3.txt')}`,
            `when the things registered need different lifetimes or owners; then a`
            + ` shared map hides who is responsible for closing what`],
          [`Factory, handed in`,
            `the ${k('Supplier<CacheBuilder<K, V>>')} parameter of ${k('cache')}`,
            `"The manager is given how to make the cache, not the cache, so a`
            + ` request for a name that exists builds nothing."`,
            `the second configuration was never run; a refused one registered no`
            + ` name`,
            `when the caller already holds the object; wrapping it in a supplier`
            + ` only hides that`],
          [`Command, as a dispatch table`,
            `${k('handlers')} in ${k('CommandLoop')}`,
            `"Each command word maps to a function. The loop looks the word up and`
            + ` calls it; it does not know the commands."`,
            `${N('6', 's6.txt')} of six lines answered; a new command is one line`
            + ` in the constructor`,
            `it is the light form: a handler here cannot be undone or queued. When`
            + ` a command must take itself back it becomes an object with two`
            + ` methods, and that is unit twenty-two`],
          [`Facade`,
            `${k('CommandLoop')} over ${k('Cache')}`,
            `"One small front, lines in and lines out, over a class with over twenty`
            + ` public methods."`,
            `a client needs six words and no Java`,
            `when the front starts to hold rules of its own; then it is a second`
            + ` service, and should be named and tested as one`],
          [`Single responsibility`,
            `${k('CommandLoop')} parses, ${k('Cache')} caches, ${k('CacheManager')}`
            + ` names`,
            `"Parsing a line, holding entries and naming caches change for`
            + ` different reasons, so they are three classes."`,
            `this stage added ${N('2', 'cost.txt')} classes and did not open`
            + ` ${k('Cache')}`,
            `claimed for ${k('Cache')} itself: it changed in`
            + ` ${N('13', 'cost.txt')} of fifteen stages. The principle is kept at`
            + ` the edges and bent at the core`],
          [`Open/closed`,
            `the handler table; the supplier`,
            `"A new command or a new named cache is added without editing the`
            + ` loop's run method or the manager."`,
            `${N('39', 'cost.txt')} classes untouched by this stage`,
            `a new option on CacheBuilder is NOT closed: it is a field, a method and`
            + ` often a line in ${k('validate()')}`],
          [`Dependency inversion`,
            `${k('CommandLoop')} is handed its cache; ${k('CacheManager')} is handed`
            + ` its configurations`,
            `"Neither builds what it uses. The caller decides, so a test can hand in`
            + ` a cache with a manual clock."`,
            `step 6 expired an entry through the loop with no real time passing`,
            `when there is only ever one implementation and no test needs another;`
            + ` then the indirection is cost with no return`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` Singleton: ${k('CacheManager')} is created with ${k('new')}, on`
          + ` purpose; a static instance would make two tests share one cache.`
          + ` Abstract factory: there is one builder and one product, not a family`
          + ` of related products. And the full Command pattern, as said in the`
          + ` table: nothing here can be undone.`),
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'rebuild', kind: 'practice', covers: ['K13', 'V11.01', 'V11.02', 'V11.03', 'S9'],
      short: 'Rebuild it, then a capacity per tenant',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put the front on your own cache, and give each tenant its own capacity?',
      parts: [
        ladder([
          { name: 'Read', text: ' the six steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of CacheBuilder, the manager and the'
            + ' loop that carry the unit.' },
          { name: 'Cold', text: ' the stage from unit twelve\'s; then one more requirement'
            + ' in fifteen minutes.' },
        ]),
        p(`First the lines that carry the unit. In ${k('validate()')}, two are`
          + ` blank: what "bounded" means, and the first rule.`),
        completion({ stage: S, file: 'services/CacheBuilder.java', from: 204, to: 222,
          blank: [205, 206],
          hint: 'No capacity is the largest int. A write policy with nowhere to write.' }),
        flow(`In the manager, the two lines that make get-or-create one step.`),
        completion({ stage: S, file: 'services/CacheManager.java', from: 18, to: 23,
          blank: [21, 22],
          hint: 'The map does the look and the put together; the supplier runs inside it.' }),
        flow(`And in the loop, three: the lookup, the unknown word, the call.`),
        completion({ stage: S, file: 'services/CommandLoop.java', from: 34, to: 45,
          blank: [36, 37, 39],
          hint: 'Upper-case the word before the lookup. An unknown word is an answer.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit twelve's stage, not from an empty folder:`
          + ` copy ${k('prep/code/stages/stage-12-wrappers')} (its ${k('models/')},`
          + ` ${k('services/')}, ${k('strategies/')}, ${k('repository/')} and`
          + ` ${k('Main.java')}) into ${k('prep/drills/u13')} and grow it. The path`
          + ` is the one you read:`),
        steps([
          `${k('validate()')} on ${k('CacheBuilder')}, four rules, called first in`
            + ` ${k('build()')}. Say why there and not in the cache.`,
          `${k('CacheManager')}: the map, then ${k('cache(name, configuration)')}`
            + ` with ${k('computeIfAbsent')}. Say what a second caller does`
            + ` meanwhile.`,
          `${k('names()')} and ${k('close()')}. Say what ${k('close()')} stops.`,
          `${k('CommandLoop')}: the table and the six entries first, then`
            + ` ${k('run')} with its two catches. Say its cost before typing it.`,
          `${k('serve')}: a blank line, ${k('QUIT')}, and nothing else.`,
          `One requirement and two ledger lines in ${k('Main')}. Run it: it must`
            + ` print what it printed.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u13/drill/grade.sh',
          prompt: `Starting from a copy of unit twelve's stage in`
            + ` ${k('prep/drills/u13')}: make CacheBuilder refuse a configuration`
            + ` that cannot mean anything, add a manager of named caches, and add a`
            + ` command loop. No notes, no page.`,
          print: [
            'You have the cache of unit twelve and its builder.',
            'build() throws IllegalStateException, before any cache exists, for: a'
              + ' write policy with no store; recomputeDependents() or'
              + ' rememberAbsent(ttl) with neither a loader nor a store; and'
              + ' skipParents(), leastImpact(), pinning(), admission() or wrap(...)'
              + ' with no capacity.',
            'A builder with no option at all still builds.',
            'services.CacheManager: cache(name, supplierOfABuilder) returns the'
              + ' cache of that name, building it on the first request only. Two'
              + ' callers arriving together for a new name get one cache.',
            'names() returns the names in order. close() closes every cache.',
            'services.CommandLoop(cache of String to String): run(line) returns one'
              + ' line. SET k v [ttl] -> OK. GET k -> the value or (nil). DEL k -> 1'
              + ' or 0. KEYS -> the keys in order, as [a, b]. STATS. CLEAR -> OK.',
            'A command word in any case. An unknown word -> "ERR unknown command'
              + ' " and the word. A missing argument -> "ERR " the word in upper'
              + ' case " needs more arguments". Anything else that goes wrong -> a'
              + ' line starting ERR. The loop never stops on a bad line.',
            'serve(BufferedReader, PrintStream): one answer per line; a blank line'
              + ' is skipped; QUIT ends it.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-13-assembly')}. It reads your folder`
          + ` through ${k('CacheBuilder')}, ${k('CacheManager')} and`
          + ` ${k('CommandLoop')} only. This is what it prints for the finished`
          + ` files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u13/drill/grade.sh' }),
        p(`And for unit twelve's stage, where you start. The last line is the lab's`
          + ` own: it records that the grader did refuse.`),
        run({ stage: S, file: R('grade-before.txt'), by: 'lab/u13/drill/grade.sh' }),
        p(`Check fifteen is step 3's forced schedule: a look-then-put manager fails`
          + ` it, and so the grader can tell one step from two. What it cannot see:`
          + ` whether your commands are a table or an if-chain with a try around it.`
          + ` Both pass all ${N('15', 'grade-reference.txt')} checks. The next`
          + ` fifteen minutes are easier with the manager done properly.`),
        { part: 'absorb', title: 'Fifteen minutes: a capacity per customer',
          html:
          p(`The round's version of this unit is one sentence, late, with the clock`
            + ` running: "each customer gets their own limit, and one customer's`
            + ` traffic must not evict another's". A customer here is a`
            + ` ${t('tenant')}. Do it on your rebuilt stage, or on a copy of this`
            + ` stage's files.`)
          + say(`A limit per user or per tenant appears in one of the newer`
            + ` question-bank prompts, from Cleartrip, where each user has a first`
            + ` level of five entries.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 15, stage: S, grader: 'lab/u13/drill/absorb.sh',
            prompt: `Add ${k('services/TenantCaches')} to the stage in`
              + ` ${k('prep/drills/u13')}. Say aloud, before you type, which`
              + ` existing class does the get-or-create for you, and which existing`
              + ` classes you will not open.`,
            print: [
              'new TenantCaches(CacheManager manager, int defaultCapacity)',
              'capacity(String tenant, int capacity) sets that tenant\'s capacity.'
                + ' Below one: IllegalArgumentException, nothing changed.',
              'of(String tenant) returns the tenant\'s Cache<String, String>,'
                + ' built on the first request with the tenant\'s capacity, or the'
                + ' default if none was set. The same tenant always gets the same'
                + ' cache, registered in the manager under the tenant\'s name.',
              'One tenant filling its cache evicts nothing of another tenant\'s.',
              'capacity(...) for a tenant whose cache already exists:'
                + ' IllegalStateException; the cache keeps the capacity it has.',
              'It is used from more than one thread.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it stands,`
            + ` with no such class in it:`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u13/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab and`
            + ` not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u13/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: did you open ${k('CacheManager')} or`
              + ` ${k('Cache')}? Where do the capacities live? And what is the`
              + ` weak spot?`,
            a: `You should have opened neither. One new class: a map from a tenant`
              + ` to a number, and ${k('of')} calls`
              + ` ${k('manager.cache(tenant, () -> new CacheBuilder().capacity(...))')}.`
              + ` The capacities are data looked up at the first request, not a`
              + ` branch per tenant. Isolation is free: each tenant has a whole`
              + ` cache, so no tenant's put can choose another's victim. The weak`
              + ` spots: ${k('capacity')} checks "does the cache exist" and then`
              + ` stores the number, two steps, so a cache built between them keeps`
              + ` the old number; and a thousand tenants are a thousand caches with`
              + ` no shared budget. A shared budget with a floor per tenant is a`
              + ` different design, inside the eviction walk.` }) },
      ],
    },
  ],

  card: {
    one: 'The front is three small things around an unchanged cache: validate() at'
      + ' build() refuses a configuration that cannot mean anything; CacheManager'
      + ' hands out caches by name with get-or-create in one step; CommandLoop is a'
      + ' table from a word to a handler with one try around the call.',
    say: '"CacheBuilder checks its options against each other before a cache exists.'
      + ' Named caches come from a manager whose get-or-create is atomic, so two'
      + ' callers get one cache. A line of text is looked up in a table of handlers,'
      + ' and a bad line gets an error line back. A put decides everything, then'
      + ' mutates, and the caller\'s code never runs under the lock."',
    carries: 'Fail at the door with nothing changed (unit six\'s refusal, now for'
      + ' configuration). Check-then-act needs to be one step (unit four, now for a'
      + ' registry). The seams take a new value as one file.',
    reverses: 'Until now every stage added lines to Cache. This one adds none: the'
      + ' front is outside the core, and the core class changing in almost every'
      + ' earlier stage is the weakness to name first.',
  },
};
