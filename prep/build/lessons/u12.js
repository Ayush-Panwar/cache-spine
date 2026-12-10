'use strict';
// Unit 12: wrappers on the rule, and why their order matters, in five steps, on the
// cache of unit eleven. Nothing is shown finished first: the flag and pin, the
// builder's wrap, admit on the rule, the exact counts and then the sketch each arrive
// at the step whose run needed them. The stage's files come last, as the result.

const {
  c3, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-12-wrappers';
const R = name => 'lab/u12/runs/' + name;
const STEP = (no, file) => `lab/u12/steps/s${no}/${file || 'Cache.java'}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;
const node = (x, y, name, note, extra) => box(x, y, 130, 44, extra)
  + `<text x="${x + 12}" y="${y + 19}" ${MONO}>${name}</text>`
  + `<text x="${x + 12}" y="${y + 36}" font-size="11">${note}</text>`;

// ---------------------------------------------------------------- the drawings

const figAsked = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Two requests the cache of unit
 eleven cannot serve. On the left a cache of two holds config and a; b arrives and
 config, the coldest, leaves, though the caller wanted it kept. On the right a cache of
 two holds a and b, each read five times; n1 and n2 arrive, asked for once each, and a
 and b leave.">${ARROW('aa')}${SVG_G}
 <text x="30" y="24" font-weight="600">"never evict config"</text>
 ${node(30, 40, 'config', 'coldest')}
 ${node(170, 40, 'a', '')}
 <text x="30" y="112">put b: the coldest leaves. That is config.</text>
 <text x="30" y="134">Wanted: a flag on the entry that the eviction respects.</text>
 <line x1="350" y1="20" x2="350" y2="230" stroke="currentColor" stroke-dasharray="4 4"/>
 <text x="380" y="24" font-weight="600">"a key asked once must not push out a favourite"</text>
 ${node(380, 40, 'a', 'read 5 times')}
 ${node(520, 40, 'b', 'read 5 times')}
 <text x="380" y="112">put n1, put n2, asked for once each:</text>
 <text x="380" y="134">a and b leave. The next two reads miss.</text>
 <text x="380" y="156">Wanted: the new key is compared with what it</text>
 <text x="380" y="176">would push out, BEFORE anything leaves.</text>
 <text x="30" y="216">Both are opinions about one put. Unit ten gave such opinions a home:</text>
 <text x="30" y="236">a rule around the rule.</text>
 </g></svg>`,
  caption: `Two sentences from an interviewer, and what unit eleven's cache does with
each. Neither is a new eviction order.`,
});

const figLayers = figure({
  svg: `<svg viewBox="0 0 720 280" role="img" aria-label="The rule as the cache holds
 it, drawn as nested boxes. The CacheBuilder call pinning then admission puts the pinning
 wrapper around least recently used and the admission wrapper around that. The call
 admission then pinning puts them the other way round. The cache's wrap applies the
 list in the order the calls were made, so the last call is the outermost box.">
 ${SVG_G}
 <text x="30" y="22" ${MONO}>.pinning().admission()</text>
 ${box(30, 34, 310, 150)}
 <text x="44" y="56" font-weight="600">TinyLfuPolicy</text>
 <text x="44" y="74" font-size="11">answers admit; counts onAccess</text>
 ${box(60, 86, 266, 88)}
 <text x="74" y="108" font-weight="600">PinningPolicy</text>
 <text x="74" y="126" font-size="11">answers protects</text>
 ${box(170, 118, 142, 44)}
 <text x="184" y="145" font-weight="600">LruPolicy</text>
 <text x="380" y="22" ${MONO}>.admission().pinning()</text>
 ${box(380, 34, 310, 150)}
 <text x="394" y="56" font-weight="600">PinningPolicy</text>
 <text x="394" y="74" font-size="11">answers protects</text>
 ${box(410, 86, 266, 88)}
 <text x="424" y="108" font-weight="600">TinyLfuPolicy</text>
 <text x="424" y="126" font-size="11">answers admit; counts onAccess</text>
 ${box(520, 118, 142, 44)}
 <text x="534" y="145" font-weight="600">LruPolicy</text>
 <text x="30" y="214">CacheBuilder keeps a list of functions, each from a rule to a rule.
 wrap(rule) applies them in the order</text>
 <text x="30" y="234">they were added: the first call is innermost, the last call is the
 outermost box, the one the cache holds.</text>
 <text x="30" y="262">Does the left cache behave differently from the right one? Hold
 the question; a section below runs both.</text>
 </g></svg>`,
  caption: `Two calls on CacheBuilder in two orders give two different objects. Whether they
give two different caches is the question of this unit.`,
});

const figWrite = figure({
  svg: `<svg viewBox="0 0 720 300" role="img" aria-label="The write path as four
 boxes from top to bottom. First expired entries are purged. Then the victims are
 selected, which only reads; no list means the write is refused. Then, new in this
 stage, for a new key the rule is asked admit with the key and that list of victims;
 a no means the write is refused. Only then are the victims evicted and the entry
 written. Everything above the last box changes nothing.">${ARROW('wr')}${SVG_G}
 ${box(30, 20, 400, 36)}<text x="44" y="43">purge what has expired (unit three)</text>
 ${box(30, 76, 400, 36)}<text x="44" y="99">selectVictims(need, self): who would leave</text>
 ${box(30, 132, 400, 36, 'stroke-width="2.5"')}
 <text x="44" y="155" font-weight="600">new key? policy.admit(key, victims)</text>
 ${box(30, 208, 400, 36)}<text x="44" y="231">evict the victims; write the entry</text>
 <line x1="230" y1="56" x2="230" y2="72" stroke="currentColor" marker-end="url(#wr)"/>
 <line x1="230" y1="112" x2="230" y2="128" stroke="currentColor" marker-end="url(#wr)"/>
 <line x1="230" y1="168" x2="230" y2="204" stroke="currentColor" marker-end="url(#wr)"/>
 <line x1="430" y1="94" x2="500" y2="94" stroke="currentColor" marker-end="url(#wr)"/>
 <text x="508" y="90">no such list:</text><text x="508" y="108">refused (unit six)</text>
 <line x1="430" y1="150" x2="500" y2="150" stroke="currentColor" marker-end="url(#wr)"/>
 <text x="508" y="146">the rule says no:</text><text x="508" y="164">refused (this unit)</text>
 <line x1="20" y1="188" x2="700" y2="188" stroke="currentColor" stroke-dasharray="5 4"/>
 <text x="444" y="184" font-size="11">above this line nothing has changed</text>
 <text x="30" y="276">The list is the cache's own answer, with every protection already
 applied. The rule is handed it; it does not</text>
 <text x="30" y="294">work it out again.</text>
 </g></svg>`,
  caption: `Decide, then mutate, from unit six. Admission is one more decision, and it
is the last one before the first change.`,
});

const figSketch = figure({
  svg: `<svg viewBox="0 0 720 270" role="img" aria-label="A count-min sketch drawn as
 four rows of eight counters. One key is hashed four ways and lands on one counter in
 each row; an ask adds one to all four. Its estimate is the smallest of the four. A
 second key shares one of those counters, which makes that counter too high, never too
 low, and the smallest of four usually avoids it.">${SVG_G}
 ${[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4, 5, 6, 7].map(c =>
    `<rect x="${150 + c * 44}" y="${30 + r * 40}" width="40" height="30" rx="4"
 fill="none" stroke="currentColor"/>`).join('')).join('')}
 <text x="30" y="50">row 0</text><text x="30" y="90">row 1</text>
 <text x="30" y="130">row 2</text><text x="30" y="170">row 3</text>
 <text x="251" y="50" ${MONO}>3</text><text x="427" y="90" ${MONO}>3</text>
 <text x="163" y="130" ${MONO}>5</text><text x="339" y="170" ${MONO}>3</text>
 <rect x="238" y="30" width="40" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/>
 <rect x="414" y="70" width="40" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/>
 <rect x="150" y="110" width="40" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/>
 <rect x="326" y="150" width="40" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/>
 <text x="520" y="50">the key "a", asked for 3 times,</text>
 <text x="520" y="68">adds 1 to one counter per row</text>
 <text x="520" y="130">row 2: another key landed</text>
 <text x="520" y="148">here twice. Too high.</text>
 <text x="30" y="214">estimate("a") = the smallest of its four counters = min(3, 3, 5, 3) = 3</text>
 <text x="30" y="238">A shared counter can only be too high. So the estimate is never
 below the truth, and the minimum</text>
 <text x="30" y="256">throws away the worst of the sharing. Memory: rows times width
 counters, however many keys arrive.</text>
 </g></svg>`,
  caption: `Four small rows instead of one count per key. The drawing has eight
counters to a row; the stage's default is ${g(256)}.`,
});

module.exports = {
  repMinutes: 40,
  lede: `You hold the cache of unit eleven. An interviewer says "some keys must never be
evicted", and then "a key somebody asked for once should not push out one that is read
all day". Unit ten built the place for both: a rule around the rule. Five small steps
put two wrappers there. One protects a pinned entry. The other makes a new key earn
its place against everything that would leave for it, counted in a sketch of fixed
size. Then the question in the title: the two wrappers can be stacked in two orders,
and you will predict, and run, what that changes. Every step is a program that was
run, every name arrives at the step that needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'asked', kind: 'mechanism', covers: ['V2.01', 'V2.02'],
      short: 'Two things the cache cannot be told',
      question: 'What does unit eleven\'s cache do with "never evict this" and "make it earn its place"?',
      parts: [
        figAsked,
        { part: 'step1', title: 'Step 1: the cache as it stands, asked for both',
          html:
          p(`Start from the cache of unit eleven and change nothing. Two small`
            + ` programs. In the first, capacity ${g(2)}: put ${k('config')}, put`
            + ` ${k('a')}, put ${k('b')}. In the second, capacity ${g(2)}: put`
            + ` ${k('a')} and ${k('b')}, read each five times, then put two keys`
            + ` nobody has asked for before, ${k('n1')} and ${k('n2')}.`)
          + predict({ id: 'p-s1a',
            q: `First program. Who leaves, and is there anything on the cache or on`
              + ` ${k('CacheBuilder')} the caller could have used to stop it?`,
            keys: 'config|nothing|no',
            a: `${k('config')} leaves: it is the coldest. There is nothing to stop`
              + ` it. Unit ten's ${k('skipParents()')} protects an entry others`
              + ` are computed from, and nobody is computed from ${k('config')}.` })
          + predict({ id: 'p-s1b',
            q: `Second program. After the two puts, which two keys does the cache`
              + ` hold, and how many of the next reads of ${k('a')} and ${k('b')}`
              + ` miss?`,
            keys: 'n1|n2|both|2|two',
            a: `${k('n1')} and ${k('n2')}. Both reads miss. Least recently used`
              + ` looks at WHEN a key was last used, never at how often; one put`
              + ` makes a key the most recent there is.` })
          + stepRun(1)
          + p(`${n('2', S, R('s1.txt'))} keys that were asked for once pushed out`
            + ` two keys that had ${n('10', S, R('s1.txt'))} hits between them, and`
            + ` both of the next reads missed. A scan over cold data does this to a`
            + ` cache of any size. Notice what the two requests have in common. Both`
            + ` are about a put that needs room: "not that victim", and "is this`
            + ` newcomer worth any victim at all". The first is the question unit`
            + ` ten put on the rule, ${k('protects(node)')}. The second has no`
            + ` method yet.`)
          + predict({ id: 'p-s1c',
            q: `Both requests are about a put that needs room. Unit ten put one`
              + ` such question on the rule. Which, and which of the two requests`
              + ` does it already fit?`,
            keys: 'protects|first|pin|never evict',
            a: `${k('protects(node)')}: may this node not be evicted? "Never`
              + ` evict config" is exactly that question with a different reason`
              + ` for the yes. The second request fits no method the rule has.` })
          + check({
            q: `Would switching the rule to least frequently used, from unit two,`
              + ` answer the second request?`,
            a: `Partly, and it costs the order. Under least frequently used the new`
              + ` key has a count of one and is the next victim, so ${k('a')} and`
              + ` ${k('b')} would survive ${k('n2')}. But ${k('n1')} still got in,`
              + ` and it pushed somebody out to do so. The request was that a key`
              + ` asked for once does not get in at all while the cache is full of`
              + ` better ones, under whichever rule orders the victims. That is a`
              + ` question asked before the eviction, not a different order.` })
          + say(`As unit eleven left it, nothing can keep one entry from being`
            + ` evicted, and a key asked for once always gets in: here`
            + ` ${n('2', S, R('s1.txt'))} such keys pushed out two entries read`
            + ` five times each.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'pin', kind: 'mechanism', covers: ['V2.01', 'K12'],
      short: 'A flag, two methods and a wrapper of one line',
      nofig: 'the section is one short file and one diff, each beside the sentence that'
        + ' says why; the layers are drawn in the next section, when the cache builds'
        + ' them',
      question: 'What is the least that makes "never evict this key" true?',
      parts: [
        { part: 'step2', title: 'Step 2: pin(key), and a rule around the rule that reads the flag',
          html:
          p(`${t('pinning', 'Pinning')} is a protection the caller switches on and`
            + ` off per key. If you did unit ten's ten-minute rep you have written it`
            + ` once already. Three pieces, and each has one job.`)
          + p(`First, where the fact lives. "This entry is pinned" is a fact about`
            + ` one entry, so it is a field on the node: ${k('Node.pinned')}, a`
            + ` ${k('boolean')}, ${k('false')} unless somebody sets it. Second, who`
            + ` sets it: the cache, because only the cache can find a node, and it`
            + ` must do so under its lock. Third, who reads it: the victim walk`
            + ` already asks the rule ${k('protects(node)')} for every candidate,`
            + ` so the reader is a rule around the rule that answers yes for a`
            + ` pinned node.`)
          + fileBench({ stage: S, file: 'strategies/PinningPolicy.java', notes: [
            { lines: '7-9', text: `It extends unit ten's ${k('PolicyWrapper')},`
              + ` which keeps the rule inside: every other call passes through`
              + ` to it.` },
            { lines: '11-14', text: `The whole opinion. Pinned, or whatever the rule`
              + ` inside says: a layer may add a yes and never takes one away.`
              + ` One field read, constant time.` },
          ] })
          + flow(`The cache gains ${k('pin')} and ${k('unpin')}. Their cost, before`
            + ` you read them: one map lookup under the lock, constant time. This`
            + ` is step 2's cache beside unit eleven's:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 606, to: 615, word: 'unit eleven',
              label: 'unit eleven: nothing after impact' },
            fixed: { stage: S, file: STEP(2), from: 606, to: 637, word: 'step 2',
              label: 'step 2: pin, unpin and the one method both call' } })
          + p(`${k('find(key)')} is unit three's lookup that treats an expired entry`
            + ` as absent, so a key that is not live cannot be pinned and the caller`
            + ` is told: ${k('false')}. The flag is on the node, so it leaves with`
            + ` the node. Nothing else in the cache changes in this step; the`
            + ` caller puts the wrapper on by hand, through unit two's`
            + ` ${k('policy(...)')}.`)
          + predict({ id: 'p-s2a',
            q: `Capacity ${g(2)}, ${k('a')} then ${k('b')}. Pin ${k('a')}, put`
              + ` ${k('c')}. Then pin ${k('c')} too, and put ${k('d')}. What happens`
              + ` at each put?`,
            keys: 'b|refused|rejected|nothing',
            a: `At the first, ${k('b')} leaves: ${k('a')} is the coldest and is`
              + ` passed over. At the second, both entries are pinned and nobody`
              + ` may leave. The walk returns no list, and unit six decided what`
              + ` that means: the put is refused and nothing changes. No line was`
              + ` written for that case here.` })
          + stepRun(2, { to: 4 })
          + p(`It works, and the refusal came for free:`
            + ` ${n('1', S, R('s2.txt'))} counted, the listener silent, the sheet`
            + ` clean. Now two things a caller can do to this cache without being`
            + ` told anything is wrong.`)
          + predict({ id: 'p-s2b',
            q: `A cache built without the wrapper: ${k('pin("a")')} finds the node`
              + ` and sets the flag. What does it return, and is ${k('a')}`
              + ` protected?`,
            keys: 'true|not|no',
            a: `It returns ${k('true')}, and ${k('a')} is not protected. Nobody`
              + ` reads the flag. The method said yes to a promise the cache`
              + ` cannot keep.` })
          + predict({ id: 'p-s2c',
            q: `A cache built WITH the wrapper, then`
              + ` ${k('setPolicy(new FifoPolicy<>())')}. Is ${k('a')} still`
              + ` protected?`,
            keys: 'no|lost|gone',
            a: `No. This is unit ten's step 2 again: the wrapper went in with the`
              + ` rule the caller handed over, and left with it.` })
          + stepRun(2, { from: 5 })
          + check({
            q: `Why is the flag a field on the node and not a set of pinned keys in`
              + ` the wrapper?`,
            a: `A set in the wrapper would have to be told when a pinned entry`
              + ` expires or is removed, or it keeps keys of entries that are gone`
              + ` and pins the next entry that reuses the key. The node's field`
              + ` leaves with the node. It is also why unit one's comment on`
              + ` ${k('Node')} says every per-entry attribute a concern needs is one`
              + ` more field there. The price is one ${k('boolean')} per entry,`
              + ` pinned or not.` })
          + say(`A pinned entry is a flag on the node that a rule around the rule`
            + ` reads in protects. When every entry is pinned, the put is refused`
            + ` and nothing changes: here ${n('1', S, R('s2.txt'))} refusal and a`
            + ` silent listener. Handed in by the caller, the protection is lost`
            + ` in silence two ways: by forgetting the wrapper, and by changing`
            + ` the rule.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'builder', kind: 'mechanism', covers: ['V2.01', 'V2.03', 'K12'],
      short: 'CacheBuilder takes wrappers; the cache puts them on',
      question: 'How does a wrapper the caller chose survive a change of rule?',
      parts: [
        { part: 'step3', title: 'Step 3: wrap(fn) on CacheBuilder, and a loop in the cache\'s own wrap',
          html:
          p(`Unit ten solved this for its two wrappers with a private method,`
            + ` ${k('wrap(rule)')}, called from both places a rule enters the`
            + ` cache: the constructor and ${k('setPolicy')}. It has one line per`
            + ` wrapper, each behind a flag. A third flag and a third line would`
            + ` work for pinning. But the next wrapper is already known, and after`
            + ` it a caller may bring one of their own. So instead of a flag per`
            + ` wrapper, ${k('CacheBuilder')} keeps a LIST of them.`)
          + predict({ id: 'p-s3a',
            q: `The cache must be able to put the same wrapper on again around a`
              + ` DIFFERENT rule, at every ${k('setPolicy')}. So what does the list`
              + ` hold: wrapper objects, or something else?`,
            keys: 'function|factory|constructor|operator|lambda',
            a: `Functions from a rule to a rule. A wrapper object already holds`
              + ` its inner rule and cannot be moved to another. A function such`
              + ` as ${k('PinningPolicy::new')} makes a fresh wrapper around`
              + ` whatever rule it is given, as often as it is called.` })
          + p(`Java's type for a function from a thing to the same kind of thing is`
            + ` ${k('UnaryOperator<T>')}, and ${k('rule = wrapper.apply(rule)')}`
            + ` calls it. ${k('CacheBuilder')} gains two fields, both with a default`
            + ` that changes nothing: an empty list, and a flag that is off.`)
          + diffBench({
            broken: { stage: S, file: STEP(2, 'CacheBuilder.java'), from: 170, to: 177,
              word: 'step 2', label: 'step 2: CacheBuilder ends at leastImpact()' },
            fixed: { stage: S, file: STEP(3, 'CacheBuilder.java'), from: 176, to: 197,
              word: 'step 3', label: 'step 3: wrap(fn), and pinning() on top of it' } })
          + flow(`${k('pinning()')} is ${k('wrap(PinningPolicy::new)')} plus one`
            + ` flag. The cache copies the list, and its own ${k('wrap')} applies it`
            + ` after unit ten's two lines:`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 592, to: 600, word: 'step 2',
              label: 'step 2: unit ten\'s two lines' },
            fixed: { stage: S, file: STEP(3), from: 597, to: 608, word: 'step 3',
              label: 'step 3: then every wrapper CacheBuilder was given' } })
          + figLayers
          + flow(`And the flag closes the other hole. ${k('pin')} on a cache that`
            + ` was built without the wrapper now says so, loudly:`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 624, to: 635, word: 'step 2',
              label: 'step 2: sets a flag nobody reads' },
            fixed: { stage: S, file: STEP(3), from: 632, to: 646, word: 'step 3',
              label: 'step 3: refuses' } })
          + predict({ id: 'p-s3b',
            q: `A budget of ${g(10)} bytes. ${k('a')} weighs eight and is pinned.`
              + ` Put ${k('b')}, five bytes. Walk it: what is needed, who could`
              + ` leave, and what does the cache hold afterwards?`,
            keys: 'a|refused|same|8',
            a: `Three more bytes are needed than are free. The only candidate is`
              + ` ${k('a')}, and it is protected. No list, so the put is refused:`
              + ` ${k('a')} alone, weight eight, as before. Pinned bytes are bytes`
              + ` the budget can never get back.` })
          + stepRun(3)
          + p(`All three holes are closed. The pin held through a change of rule,`
            + ` ${k('pin')} without ${k('pinning()')} threw, and the put that`
            + ` pinned bytes made impossible was refused with the weight still`
            + ` ${n('8', S, R('s3.txt'))}; a put of two bytes then fitted. The`
            + ` audit now reports the pinned keys, one line in ${k('audit()')}, so`
            + ` that the sheet can check them.`)
          + predict({ id: 'p-s3c',
            q: `${k('.pinning().wrap(mine)')}: which wrapper does the cache hold`
              + ` in its ${k('policy')} field, and which one sits directly around`
              + ` the rule?`,
            keys: 'mine|last|outermost|pinning',
            a: `It holds ${k('mine')}: the last one added is outermost. The`
              + ` pinning wrapper, added first, sits directly around the rule.` })
          + check({
            q: `Why does ${k('pin')} throw on a cache built without`
              + ` ${k('pinning()')}, instead of returning ${k('false')}?`,
            a: `${k('false')} already means "that key is not here", which is an`
              + ` ordinary answer the caller may ignore. "This cache cannot pin`
              + ` anything" is a mistake in how the cache was built, and it should`
              + ` stop the program at the first call, not at the first eviction`
              + ` weeks later. The other honest design is to put the pinning`
              + ` wrapper on every cache, as unit ten's rep did; then every`
              + ` eviction pays one more call for a feature most caches do not`
              + ` use.` })
          + check({
            q: `The functions in the list are the caller's code, and`
              + ` ${k('wrap')} calls them from ${k('setPolicy')}, which holds the`
              + ` lock. Unit four said the caller's code never runs under the lock.`
              + ` Is this a breach?`,
            a: `It is the same exception the rule itself has had since unit two:`
              + ` a rule is caller-supplied code and every one of its methods runs`
              + ` under the lock, because it reads and links the cache's nodes. A`
              + ` wrapper is a rule. What must stay outside the lock is code that`
              + ` can block or call back into the cache: a loader, a listener, a`
              + ` weigher. A rule or a wrapper that did either would be a bug in`
              + ` the rule. Say that sentence before you are asked.` })
          + say(`CacheBuilder keeps a list of functions from a rule to a rule, and`
            + ` the cache applies the list wherever a rule is installed. So a`
            + ` wrapper asked for once outlives setPolicy. With eight of ten bytes`
            + ` pinned a put of five is refused and the weight stays`
            + ` ${n('8', S, R('s3.txt'))}.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'admit', kind: 'mechanism', covers: ['V2.02', 'K12', 'F20'],
      short: 'The rule is asked: is this newcomer worth them?',
      question: 'Where in a put can a new key still be turned away, and who decides?',
      parts: [
        figWrite,
        { part: 'step4', title: 'Step 4: admit(key, victims) on the rule, and a wrapper that counts every ask',
          html:
          p(`${t('admission', 'Admission')} is the second request of step 1: a`
            + ` new key gets in only if it is worth what would leave for it. Two`
            + ` decisions. Who is asked, and when.`)
          + p(`Who: the rule, for the reason unit ten gave. The cache has one place`
            + ` for opinions about a put that needs room, and a second place would`
            + ` be a second thing to install, swap and keep in step. So the`
            + ` interface gains a sixth method,`
            + ` ${k('default boolean admit(K key, List<Node<K, V>> victims)')},`
            + ` whose body is ${k('return true')}. A plain rule admits everything,`
            + ` and no rule file changes. ${k('PolicyWrapper')} gains the matching`
            + ` pass-through, ${k('return inner.admit(key, victims)')}.`)
          + p(`When: after the victims are chosen and before any of them leaves.`
            + ` Unit six split ${k('write')} into a part that decides and a part`
            + ` that changes. The question belongs at the very end of the first`
            + ` part, where the list of victims exists and nothing has happened to`
            + ` it yet.`)
          + diffBench({
            broken: { stage: S, file: STEP(3), from: 317, to: 328, word: 'step 3',
              label: 'step 3: one way to be refused' },
            fixed: { stage: S, file: STEP(4), from: 317, to: 332, word: 'step 4',
              label: 'step 4: and a second, for a new key only' } })
          + predict({ id: 'p-s4a',
            q: `The new lines test ${k('node == null')} first. What is ${k('node')}`
              + ` there, and why is an update never put to the question?`,
            keys: 'held|existing|already|update|not new',
            a: `${k('node')} is the entry already held under this key, or`
              + ` ${k('null')}. A key that is held has earned its place; writing a`
              + ` new value to it is not a newcomer asking to get in. Refusing it`
              + ` would leave the OLD value in the cache, which is worse than`
              + ` either outcome.` })
          + flow(`Now somebody has to answer no. The simplest honest wrapper counts,`
            + ` exactly, how often every key has been asked for, in a map. Its`
            + ` costs, before you read it: a hit is one map update; ${k('admit')}`
            + ` is one update and one lookup per victim.`)
          + fileBench({ stage: S, file: STEP(4, 'ExactAdmission.java'), notes: [
            { lines: '17', text: `One count per key it has ever seen. Read that`
              + ` phrase again before the run.` },
            { lines: '23-27', text: `A read or an update of a held key is an ask.`
              + ` Then the call goes on to the rule inside, which still keeps the`
              + ` order.` },
            { lines: '29-38', text: `A put of a new key is an ask too, counted`
              + ` whether or not it gets in. Nobody leaving means nothing to beat.`
              + ` Otherwise: more than ALL the victims together. And a wrapper`
              + ` further in may still say no.` },
          ] })
          + predict({ id: 'p-s4b',
            q: `Step 1's second program on this cache. ${k('a')} and ${k('b')} were`
              + ` each put once and read five times, ${k('a')} first each round.`
              + ` ${k('n')} is put again and again. Write ${k('a')}'s count, and`
              + ` say at which put of ${k('n')} it gets in.`,
            keys: '7|seven|seventh',
            a: `${k('a')}: one put and five reads, six. ${k('a')} is the coldest,`
              + ` so it is the victim. ${k('n')} needs MORE than six: it is refused`
              + ` six times and admitted at its seventh ask. A tie goes to the`
              + ` entry that is already there.` })
          + stepRun(4, { to: 6 })
          + p(`The first put of ${k('n')} was refused and changed nothing: the same`
            + ` keys, the listener silent, the sheet clean. It got in at ask`
            + ` ${n('7', S, R('s4.txt'))}. With room to spare, or for a key already`
            + ` held, there was no contest. That is the feature. Now its price.`)
          + predict({ id: 'p-s4c',
            q: `A cache of ${g(2)} is sent ${g(100000)} different keys, each once.`
              + ` How many entries does the cache hold at the end, and how many`
              + ` counts does the wrapper hold?`,
            keys: '100002|100000|all|every',
            a: `Two entries. And a count for every key that ever arrived, the`
              + ` refused ones included: that is the point of counting them. The`
              + ` map inside the wrapper grows without limit.` })
          + stepRun(4, { from: 7 })
          + p(`A cache built to hold two entries is keeping`
            + ` ${n('100002', S, R('s4.txt'))} counts. The capacity bounds the`
            + ` entries and nothing bounds the bookkeeping. An exact count per key`
            + ` ever seen is a memory leak with a purpose.`)
          + check({
            q: `A refused put changes nothing: that is the rule since unit six.`
              + ` Is it still true?`,
            a: `Of the cache's entries, yes: the same keys, values, weights and`
              + ` deadlines, and no listener is told. But the wrapper counted the`
              + ` ask, and it must, or a key could never work its way in. So the`
              + ` precise sentence is: a refused put changes nothing a caller can`
              + ` read back, and it leaves a trace in the admission counts. The`
              + ` sheet's line for this, ${k('I21')}, compares the live entries before and`
              + ` after.` })
          + say(`Between choosing the victims and evicting them, the cache asks`
            + ` the rule admit(key, victims) for a new key. A wrapper that counts`
            + ` asks lets it in only when it has been asked for more than all of`
            + ` them together: here at its ask number ${n('7', S, R('s4.txt'))}.`
            + ` Counted exactly, a cache of two kept`
            + ` ${n('100002', S, R('s4.txt'))} counts.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'sketch', kind: 'mechanism', covers: ['V2.02', 'S6', 'K12'],
      short: 'Counts in fixed memory',
      question: 'How do you count asks for keys you do not hold, without a count per key?',
      parts: [
        figSketch,
        { part: 'step5', title: 'Step 5: the counts in fixed memory, and admission() on CacheBuilder',
          html:
          p(`Admission does not need the exact count. It needs to know which of`
            + ` two keys was asked for more, and it can afford to be a little wrong.`
            + ` A ${t('count-min sketch')} gives that in fixed memory: a few rows of`
            + ` counters, a different hash per row, and a key's estimate is the`
            + ` smallest of its counters. Two keys that share a counter make it too`
            + ` high for both. So an estimate can be over the truth and is never`
            + ` under it.`)
          + p(`One more need. Counts that only go up remember a favourite of last`
            + ` week for ever. So after a fixed number of asks every counter is`
            + ` halved: ${t('aging')}. Costs, before the file: ${k('increment')}`
            + ` and ${k('estimate')} touch four counters, constant time.`
            + ` ${k('age')} touches all of them, but only once every ten-times-width`
            + ` asks, so it adds less than one counter of work per ask on average.`)
          + fileBench({ stage: S, file: 'models/FrequencySketch.java', notes: [
            { lines: '13-17', text: `Four rows of ${k('int')}. Memory is`
              + ` ${k('4 * width')} counters, fixed at construction.` },
            { lines: '19-23', text: `${k('sample')}: how many asks until the`
              + ` counters are halved.` },
            { lines: '25-28', text: `An ask: one counter in each row. Then, at the`
              + ` sample, age.` },
            { lines: '30-36', text: `The smallest of the four. That is the "min" in`
              + ` the name.` },
            { lines: '38-42', text: `A different odd multiplier per row turns one`
              + ` ${k('hashCode')} into four slots. ${k('floorMod')} keeps the slot`
              + ` positive when the hash is negative.` },
            { lines: '44-49', text: `Halve everything, start counting asks again.` },
          ] })
          + flow(`The wrapper is step 4's with the map swapped for the sketch. Left,`
            + ` the lab's exact counter; right, the stage's:`)
          + diffBench({
            broken: { stage: S, file: STEP(4, 'ExactAdmission.java'), from: 16, to: 38,
              word: 'step 4', label: 'step 4: a map, one count per key ever seen' },
            fixed: { stage: S, file: 'strategies/TinyLfuPolicy.java', from: 15, to: 41,
              word: 'step 5', label: 'step 5: a sketch of fixed size' } })
          + p(`${k('CacheBuilder')} gains ${k('admission()')}, which is`
            + ` ${k('wrap(TinyLfuPolicy::new)')}: one line, on top of step 3. The`
            + ` name is the one the Caffeine library uses for this idea, TinyLFU`
            + ` (recalled, not verified here; what is on this page is this stage's`
            + ` own small one).`)
          + predict({ id: 'p-s5a',
            q: `A sketch with ${g(256)} counters to a row. ${g(300)} keys are`
              + ` counted, ${n('1197', S, R('s5.txt'))} asks in all. More keys`
              + ` than counters in a row, so some share. How many of the`
              + ` estimates can be BELOW the true count?`,
            keys: '0|none|zero|never',
            a: `None. Sharing only adds. Some will be too high.` })
          + predict({ id: 'p-s5b',
            q: `A key is asked for ${g(100)} times. Then other keys are asked for`
              + ` until the sketch has counted ${g(2560)} asks, its sample for a`
              + ` width of ${g(256)}.`
              + ` Roughly what is the old key's estimate after that?`,
            keys: '50|51|half',
            a: `About fifty: every counter is halved when the sample is reached.` })
          + stepRun(5, { to: 5 })
          + p(`${n('232', S, R('s5.txt'))} of the estimates were exact,`
            + ` ${n('68', S, R('s5.txt'))} too high by at most`
            + ` ${n('6', S, R('s5.txt'))}, and ${n('0', S, R('s5.txt'))} too low.`
            + ` The old favourite stood at ${n('103', S, R('s5.txt'))}, three over`
            + ` its true hundred because others shared its counters, and at`
            + ` ${n('51', S, R('s5.txt'))} after the halving. Now the cache.`)
          + stepRun(5, { from: 6 })
          + p(`Step 4's run gives the same answer: ${k('n')} in at ask`
            + ` ${n('7', S, R('s5.txt'))}. And the flood of ${g(100000)} keys is`
            + ` now counted in ${n('1024', S, R('s5.txt'))} counters, whatever arrives. But read the last line`
            + ` honestly. With exact counts every one of them was refused. With the`
            + ` sketch ${n('294', S, R('s5.txt'))} got in. Two things let them: the`
            + ` halving kept cutting the residents' counts while nobody read them,`
            + ` and newcomers shared counters with each other, so a key asked for`
            + ` once was sometimes estimated above a resident. That is the trade:`
            + ` fixed memory, bought with a small rate of wrong admissions.`)
          + flow(`How small depends on the width. One more program asks the sketch`
            + ` about keys it has NEVER seen:`)
          + run({ stage: S, file: R('sketch.txt'), by: 'lab/u12/drivers/Sketch.java' })
          + table(['what you choose', 'what it costs in memory', 'what it buys'], [
            [`exact counts (step 4)`, `one map entry per key ever seen, without limit`,
              `no wrong admissions`],
            [`a sketch ${g(256)} wide (the stage's default)`,
              `${n('4096', S, R('sketch.txt'))} bytes per cache, fixed`,
              `good while few distinct keys arrive between two halvings; after ${g(2000)}`
              + ` keys, ${n('938', S, R('sketch.txt'))} of ${g(1000)} unseen keys had a`
              + ` count above zero`],
            [`a sketch ${g(4096)} wide`, `${n('65536', S, R('sketch.txt'))} bytes per cache`,
              `after the same keys, ${n('18', S, R('sketch.txt'))} of them`],
          ])
          + predict({ id: 'p-s5c',
            q: `From the table: a cache that sees thousands of different keys`
              + ` between two halvings uses the default width. What goes wrong`
              + ` with admission, in one sentence?`,
            keys: 'unseen|never|noise|wrong|overcount|too high',
            a: `Keys nobody has asked for are estimated above zero, so a key on`
              + ` its first ask can look as if it had been asked for several`
              + ` times and beat a resident it should have lost to.` })
          + check({
            q: `"What does this cost in memory?" Answer for both wrappers, per entry`
              + ` and per cache.`,
            a: `Pinning: one ${k('boolean')} on every node, pinned or not, and`
              + ` nothing per cache. Admission: nothing per entry, and four rows of`
              + ` ${k('int')} per cache, ${n('4096', S, R('sketch.txt'))} bytes at the`
              + ` default width. The weak spot to name yourself: the width is`
              + ` fixed at ${g(256)} and is not`
              + ` sized from the capacity. ${k('admission()')} takes no argument.`
              + ` A cache of a hundred thousand entries should not use it as it`
              + ` is; it would call`
              + ` ${k('wrap(rule -> new TinyLfuPolicy<>(rule, width))')} with a`
              + ` width near its capacity. The second constructor exists for`
              + ` that.` })
          + check({
            q: `What is admission NOT?`,
            a: `It is not an eviction rule: it never chooses a victim, it only`
              + ` says whether the chosen ones may be displaced. It is not least`
              + ` frequently used: that rule keeps a count per HELD entry and`
              + ` orders by it; admission counts keys it does not hold and orders`
              + ` nothing. And it is not a refusal of the caller's write in the`
              + ` sense of an error: ${k('put')} returns nothing, the caller is not`
              + ` told, and a later ${k('get')} is a miss. A caller who must know`
              + ` reads ${k('stats().rejected')}.` })
          + p(`The earlier prep built admission on a cache of its own, and then a`
            + ` small window in front of it so that a brand-new key gets a short`
            + ` stay to prove itself: ${c3('u15', 'admit', 'a new key must beat the'
            + ' one it replaces')}, and ${c3('u16', 'window', 'a window for new'
            + ' keys')}. This stage has no window; with it, the first put of a key`
            + ` would not be refused outright.`)
          + say(`Admission counts every ask in a count-min sketch: four rows of`
            + ` counters, the estimate is the smallest of a key's four, never below`
            + ` the truth, halved every so often so an old favourite fades. It is`
            + ` fixed memory, and it is sometimes wrong: of ${g(100000)} keys put once`
            + ` each, ${n('294', S, R('s5.txt'))} got in where exact counts`
            + ` admitted none.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'order', kind: 'mechanism', covers: ['V2.03', 'K12', 'F21'],
      short: 'Both orders, one trace',
      nofig: 'the stepper draws the nodes, their counts and which is pinned, frame by'
        + ' frame, from two recordings of the finished cache; the two stacks are drawn'
        + ' in the section on the builder',
      question: 'Pinning outside admission, or admission outside pinning: what changes?',
      parts: [
        p(`Step 5's files are the stage. Now the title's question. ${k('CacheBuilder')}`
          + ` applies wrappers in the order they were asked for, so`
          + ` ${k('.admission().pinning()')} builds`
          + ` ${k('Pinning(TinyLfu(LRU))')} and ${k('.pinning().admission()')}`
          + ` builds ${k('TinyLfu(Pinning(LRU))')}. Two different objects. Before`
          + ` you step through them, commit to an answer.`),
        predict({ id: 'p-order',
          q: `${k('hot')} has been asked for three times. ${k('cold')} once, and it`
            + ` is the coldest entry, and pinned. A new key ${k('n')} arrives, asked`
            + ` for once. Against whom is ${k('n')} compared: ${k('cold')}, which`
            + ` the order offers first, or ${k('hot')}? And does that depend on`
            + ` which wrapper is outside?`,
          keys: 'hot|no|same|not depend',
          a: `Against ${k('hot')}, in both orders. The cache works out the victims`
            + ` first, by its own walk, asking the WHOLE stack ${k('protects')}; a`
            + ` pass-through carries that question to the pinning wrapper wherever`
            + ` it sits. ${k('cold')} is passed over, so the list is ${k('hot')}.`
            + ` Then the cache hands that list to ${k('admit')}, and a pass-through`
            + ` carries THAT to the admission wrapper wherever it sits. Neither`
            + ` wrapper has to see through the other.` }),
        p(`Twelve operations on the finished cache, capacity ${g(2)}, recorded once`
          + ` in each order. The number after each key is how often it has been`
          + ` asked for. Switch between the two with the tabs, and answer before`
          + ` each step that asks.`),
        stepper({
          id: 'st-wrappers',
          caption: 'Capacity two; twelve operations on the finished cache, in both orders of the two wrappers.',
          tracks: [
            { label: 'Pinning(TinyLfu(LRU))', stage: S, rec: R('trace-pin-outside.json'),
              by: 'lab/u12/drivers/Trace.java' },
            { label: 'TinyLfu(Pinning(LRU))', stage: S, rec: R('trace-pin-inside.json'),
              by: 'lab/u12/drivers/Trace.java' },
          ],
          predicts: {
            5: { about: 'put n', keys: 'hot|refused|no',
              q: 'hot has been asked for 3 times; cold once, and it is pinned. n is'
                + ' put for the first time. Who would have to leave, and does n'
                + ' get in?',
              a: 'hot would have to leave: cold is protected. n has 1 ask against'
                + ' 3. Refused, and nothing changes.' },
            8: { about: 'put n', keys: 'hot|admitted|yes|in',
              q: 'This is the fourth put of n. hot still stands at 3. What'
                + ' happens, and what happens to cold, asked for once?',
              a: 'n has 4 asks against 3: admitted, and hot leaves. cold stays. It'
                + ' was never in the contest; a pin is not a count.' },
            10: { about: 'put m', keys: 'cold|refused|tie|no',
              q: 'cold has just been unpinned, and is the coldest. m is put for'
                + ' the first time. Who is the victim now, and does m get in?',
              a: 'cold, with 1 ask. m has 1 ask. One is not more than one, so m'
                + ' is refused: a tie goes to the entry already there.' },
            11: { about: 'put m', keys: 'cold|admitted|yes',
              q: 'The second put of m.',
              a: '2 asks against cold\'s 1: admitted, and cold leaves.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u12/drivers/Trace.java' }),
        p(`Frame for frame the same: the program compared the two recordings and`
          + ` says so in its last line, with ${n('4', S, R('trace.txt'))} puts`
          + ` refused in each. A trace of twelve operations is one case. The`
          + ` section on what the stage meets runs both orders through twenty`
          + ` thousand random ones.`),
        table(['the question', 'who asks it', 'who answers', 'how it gets there'], [
          [`${k('protects(node)')}: may this one not leave?`,
            `the cache's walk, for every candidate`, `${k('PinningPolicy')}`,
            `if admission is outside, its inherited pass-through hands it in`],
          [`${k('admit(key, victims)')}: is the newcomer worth these?`,
            `${k('write')}, once, with the list the walk produced`,
            `${k('TinyLfuPolicy')}`,
            `if pinning is outside, its inherited pass-through hands it in`],
          [`${k('onAccess(node)')}: it was used`, `${k('get')} and an update`,
            `${k('TinyLfuPolicy')} counts it, then the rule inside moves it`,
            `pinning passes it through from either side`],
        ]),
        check({
          q: `So when DOES the order of two wrappers matter? Give the condition,`
            + ` not an example.`,
          a: `When one wrapper's answer depends on something another wrapper`
            + ` changes, and it gets that something by asking the rule INSIDE it`
            + ` instead of being handed it. Then a wrapper outside it is invisible`
            + ` to it. Here each wrapper answers a different question and the`
            + ` cache carries the one shared fact, the list of victims, between`
            + ` them. The section on the wrong admissions runs an admission that`
            + ` works the victim out for itself, and there the two orders give two`
            + ` different caches.` }),
        check({
          q: `What does "the same in both orders" NOT promise?`,
          a: `It is a statement about these two wrappers. Unit ten's least impact`
            + ` overrides ${k('coldFirst()')}, the order itself. A caller's`
            + ` wrapper that also re-sorts the order would compose with it in an`
            + ` order-dependent way: the outer sort wins. The stage fixes that`
            + ` case by not offering it: least impact and the parent guard are`
            + ` put on by the cache in one fixed order, before the caller's list.` }),
        say(`The two wrappers give the same cache in either order, because each`
          + ` answers a different question and the cache hands admission the real`
          + ` victims, chosen with every protection applied. In the recorded trace`
          + ` both orders refused ${n('4', S, R('trace.txt'))} puts and matched`
          + ` frame for frame.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'result', kind: 'result', covers: ['K12', 'V2.01', 'V2.02', 'V2.03', 'S6'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with its'
        + ' notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 5 is the product; a program compared its two files with the stage's:`),
        run({ stage: S, file: R('s5-is-the-stage.txt'), by: 'lab/u12/run-all.sh' }),
        p(`In the folders a reviewer expects it is one new file in ${k('models/')},`
          + ` two in ${k('strategies/')}, one new entry file, and added lines in`
          + ` ${k('Node')}, ${k('Audit')}, ${k('EvictionPolicy')},`
          + ` ${k('PolicyWrapper')}, ${k('CacheBuilder')}, ${k('Cache')} and`
          + ` ${k('Main')}. Typed in this order: the models, the interface, the`
          + ` wrappers, ${k('CacheBuilder')}, the cache, the entry files. Nothing in them is`
          + ` new; each line came out of a step above. Every change is an added`
          + ` line: nothing an earlier unit shipped changed its name, its type or`
          + ` its signature.`),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why "pinned" is a field on the node and not a set in the wrapper.`,
            `Why ${k('CacheBuilder')} keeps functions from a rule to a rule, not wrapper`
              + ` objects.`,
            `Why ${k('pin')} throws on a cache built without ${k('pinning()')}.`,
            `Why ${k('admit')} is asked after the victims are chosen and before`
              + ` any leaves, and only for a new key.`,
            `Why the newcomer must beat the sum of its victims, not the first.`,
            `Why a sketch and not a map, and what the sketch gets wrong.`,
            `Why the order of the two wrappers does not change the result.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '21', text: `Step 2. ${k('false')} is the neutral value: nothing`
            + ` is pinned until somebody says so.` },
        ] }),
        flow(`The audit reports the pinned keys, for the sheet.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '35', text: `Step 3. Filled by one line in ${k('audit()')}.` },
        ] }),
        flow(`The counts: a model of their own, used by one wrapper and readable`
          + ` without it.`),
        fileBench({ stage: S, file: 'models/FrequencySketch.java', notes: [
          { lines: '13-17', text: `Step 5. It knows nothing of caches, nodes or`
            + ` rules; it counts objects.` },
          { lines: '25-36', text: `Constant time, four counters each.` },
          { lines: '44-49', text: `Linear in the counters, once per`
            + ` ${k('sample')} asks.` },
        ] }),
        flow(`The rule's interface: one more question with an answer already in it.`),
        fileBench({ stage: S, file: 'strategies/EvictionPolicy.java', notes: [
          { lines: '32-38', text: `Step 4. The sixth method, with a body. No rule`
            + ` file changed.` },
        ] }),
        flow(`The base class of every rule around a rule passes it on.`),
        fileBench({ stage: S, file: 'strategies/PolicyWrapper.java', notes: [
          { lines: '39-41', text: `Step 4. Without these three lines a wrapper`
            + ` outside admission would inherit the interface's ${k('return true')}`
            + ` and silence it. With them, the order of the wrappers cannot hide`
            + ` one from the cache.` },
        ] }),
        flow(`The two wrappers of this stage: one override, and two.`),
        fileBench({ stage: S, file: 'strategies/PinningPolicy.java', notes: [
          { lines: '11-14', text: `Step 2.` },
        ] }),
        flow(`Admission overrides two methods: it counts each use, and it answers`
          + ` the new question.`),
        fileBench({ stage: S, file: 'strategies/TinyLfuPolicy.java', notes: [
          { lines: '18-25', text: `Step 5. The one-argument constructor is what`
            + ` ${k('admission()')} uses; the second takes the sketch's width.` },
          { lines: '27-31', text: `A use is an ask.` },
          { lines: '33-40', text: `Step 4's logic. One estimate per victim, four`
            + ` counters each: linear in the victims, which is one for a cache`
            + ` counted in entries.` },
        ] }),
        flow(`${k('CacheBuilder')} takes the wrappers.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '48-49', text: `Step 3. Two neutral defaults: no wrappers, no`
            + ` pinning. An earlier entry file prints what it printed.` },
          { lines: '182-189', text: `Step 3. The seam for any wrapper, the`
            + ` caller's own included.` },
          { lines: '191-198', text: `Step 5 and step 3. Each is ${k('wrap')} with`
            + ` a constructor reference.` },
        ] }),
        flow(`Then the cache. Its marks are computed from the recorded diff against`
          + ` unit eleven's stage.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '79-80', text: `Step 3. What ${k('wrap')} and ${k('setPinned')}`
            + ` read after the constructor has returned.` },
          { lines: '109-111', text: `Step 3. Set before ${k('wrap')} reads them:`
            + ` the order of these lines matters.` },
          { lines: '326-329', text: `Step 4. The last decision. Above the`
            + ` ${k('for')} that follows, nothing has changed.` },
          { lines: '608-610', text: `Step 3. After unit ten's two, in the order`
            + ` ${k('CacheBuilder')} was given them.` },
          { lines: '627-650', text: `Step 2, and the three-line refusal of step`
            + ` 3.` },
          { lines: '925', text: `Step 3. For the sheet.` },
        ] }),
        flow(`The entry file of this concern: pinning, pinned bytes, admission,`
          + ` room to spare, a heavy newcomer, both orders, and the refusal of`
          + ` ${k('pin')}.`),
        fileBench({ stage: S, file: 'WrappersMain.java', notes: [
          { lines: '14-30', text: `Step 2's three runs.` },
          { lines: '32-41', text: `Step 3's budget.` },
          { lines: '43-58', text: `Step 4's run: refused at the first ask, in at`
            + ` the seventh.` },
          { lines: '67-79', text: `One key of six bytes against three of two. It`
            + ` needs four asks, not two.` },
          { lines: '81-105', text: `The same trace under both orders.` },
          { lines: '107-112', text: `${k('new Cache<>(2)')} has no wrapper.` },
        ] }),
        flow(`Run, it prints this. Its lines are long, so the lab folds them to`
          + ` fit the page.`),
        run({ stage: S, file: R('wrappers.txt'), by: 'WrappersMain.java' }),
        flow(`${k('Main')} gains a requirement and two lines of ledger. Its demo is`
          + ` untouched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '32', text: `The requirement, numbered after the earlier ones.` },
          { lines: '51', text: `The ledger: the sketch, and the stage that added`
            + ` it.` },
          { lines: '66', text: `And the two wrappers.` },
        ] }),
        p(`${k('Main')} still builds its cache with ${k('new Cache<>(2)')}: no`
          + ` wrappers, so ${k('admit')} is the interface's ${k('return true')}. It`
          + ` is the test of the neutral defaults.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the files this stage did not touch: none of the four eviction`
          + ` rules, neither of unit ten's wrappers, not the leveled cache, and`
          + ` none of the earlier entry files.`),
        pointedAt(S, [
          'BytesMain.java', 'DepEvictMain.java', 'DependMain.java', 'ExitsMain.java',
          'ExpiryMain.java', 'LevelsMain.java', 'LoadingMain.java', 'RulesMain.java',
          'StoreMain.java', 'ThreadsMain.java',
          'models/CacheStats.java', 'models/Clock.java',
          'models/DependencyGraph.java', 'models/ExpiryHeap.java',
          'models/LevelSpec.java', 'models/LevelStats.java', 'models/Load.java',
          'models/ManualClock.java', 'models/NodeList.java',
          'models/RemovalCause.java', 'models/RemovalEvent.java',
          'models/StoreWrite.java', 'repository/MapStore.java',
          'repository/Store.java', 'services/LeveledCache.java',
          'strategies/ClockPolicy.java',
          'strategies/ExpireAfterAccess.java', 'strategies/ExpireAfterWrite.java',
          'strategies/ExpiryPolicy.java', 'strategies/FifoPolicy.java',
          'strategies/LeastImpactPolicy.java',
          'strategies/LfuPolicy.java', 'strategies/Loader.java',
          'strategies/LruPolicy.java', 'strategies/ParentGuardPolicy.java',
          'strategies/Policies.java',
          'strategies/RemovalListener.java', 'strategies/Weigher.java',
          'strategies/WriteBehind.java', 'strategies/WritePolicy.java',
          'strategies/WriteThrough.java',
        ].map(file => ({ file, why: 'as unit eleven left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'against', kind: 'result', covers: ['F20', 'V2.01', 'V2.02', 'V2.03', 'K12'],
      short: 'Against bytes, expiry, a change of rule, loading',
      nofig: 'the section is one run, each block of which is one earlier concern'
        + ' meeting this one; the states they talk about are the ones the stepper'
        + ' above draws',
      question: 'What happens where this stage meets what the cache already had?',
      parts: [
        p(`A concern that is stacked has to hold against everything under it. Seven`
          + ` meetings, one program, on the finished stage. Predict the first`
          + ` before you read it.`),
        predict({ id: 'p-heavy',
          q: `A budget of ${g(6)} bytes holds ${k('a')}, ${k('b')} and ${k('c')},`
            + ` two bytes each, each asked for once. ${k('big')} is six bytes. To`
            + ` fit, all three must leave. At which put of ${k('big')} is it`
            + ` admitted: the second, or later?`,
          keys: '4|four|fourth',
          a: `The fourth. It displaces three entries with three asks between`
            + ` them, so it needs more than three. An admission that compared it`
            + ` with the first victim alone would let it in at its second ask.` }),
        run({ stage: S, file: R('interactions.txt'),
          by: 'lab/u12/drivers/Interactions.java' }),
        table(['the meeting', 'what was forced', 'what the run shows'], [
          ['admission and weight',
            `one key of six bytes against three of two, each asked for once`,
            `refused ${n('3', S, R('interactions.txt'))} times, admitted at its`
            + ` fourth ask, and only then did three entries leave`],
          ['pinning and the byte budget',
            `eight of ten bytes pinned; a new key of three bytes; then a pinned`
            + ` entry grown from four bytes to seven`,
            `both refused, the same keys and weight, the listener silent, the`
            + ` sheet clean. A put of two bytes then evicted the one entry that`
            + ` was not pinned`],
          ['admission and expiry',
            `two entries read five times each, both past their time; one put of`
            + ` a new key`,
            `admitted with one ask. ${k('write')} purges expired entries before it`
            + ` selects victims, so the list was empty and there was nobody to`
            + ` beat. An expired victim needs no contest`],
          ['the two wrappers in both orders',
            `${n('20000', S, R('interactions.txt'))} random gets, puts, pins and`
            + ` unpins over a moving set of keys, on both stacks, with a narrow`
            + ` sketch so that counts fade often`,
            `the keys and the pinned set differed after`
            + ` ${n('0', S, R('interactions.txt'))} operations, across`
            + ` ${n('71', S, R('interactions.txt'))} evictions and`
            + ` ${n('7938', S, R('interactions.txt'))} refusals in each`],
          ['a pin, against expiry, remove and a second put',
            `a pinned entry whose time runs out; one written again and then`
            + ` removed; the removed key put back`,
            `both left. Writing again kept the pin, since it is the same node.`
            + ` The key put back after a remove is a NEW node and is not pinned:`
            + ` it was evicted two puts later`],
          ['both wrappers and a change of rule',
            `two entries read five times, one pinned; ${k('setPolicy')}; one put`
            + ` of a new key`,
            `the pin held. But the newcomer got in with one ask: ${k('wrap')}`
            + ` built a NEW admission wrapper around the new rule, and its sketch`
            + ` is empty`],
          ['admission and a get that loads',
            `a loader that knows the key; the cache full of entries read five`
            + ` times`,
            `the caller got the loaded value both times; the value was not kept,`
            + ` so the loader ran ${n('2', S, R('interactions.txt'))} times for`
            + ` two gets`],
        ]),
        check({
          q: `The sixth meeting is a real weakness. Say what was lost, and one`
            + ` repair.`,
          a: `Every count. The pin is a flag on the node and survives; the counts`
            + ` are inside the wrapper object, and ${k('setPolicy')} makes a new`
            + ` one. Until the sketch warms up again, every new key beats every`
            + ` resident. A repair inside what the stage has: the cache keeps the`
            + ` sketch as a field of its own and hands it to the wrapper it`
            + ` builds, as it hands the graph to the parent guard. The stage does`
            + ` not, because ${k('admission()')} is one line through the general`
            + ` ${k('wrap(fn)')}, and changing the rule on a live cache is rare.`
            + ` Name it before the interviewer finds it.` }),
        check({
          q: `The seventh: a loaded value that is not kept. Is that a bug?`,
          a: `It is what admission means for a load: the key has not earned a`
            + ` place, so it is loaded every time until it has. The caller is`
            + ` still answered. If the loader is expensive this is the wrong`
            + ` trade, and admission should not be switched on for that cache.` }),
        say(`Stacked on the earlier concerns: a heavy newcomer must out-count the`
          + ` sum of what it displaces, here ${n('3', S, R('interactions.txt'))}`
          + ` refusals before it got in; pinned bytes can make a put impossible,`
          + ` and it is refused; an expired entry is never a contest; and both`
          + ` orders of the wrappers agreed after all`
          + ` ${n('20000', S, R('interactions.txt'))} operations.`,
        { from: 'measured', stage: S, run: R('interactions.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'wrong', kind: 'result', covers: ['F20', 'F21', 'K12', 'V2.03'],
      short: 'Two wrong admissions, and the sheet',
      nofig: 'two wrong admissions beside the stage\'s and the run of all three; the'
        + ' write path they shortcut is drawn in the section on admit',
      question: 'Why hand the rule the list of victims at all?',
      parts: [
        { part: 'wrong', title: 'The admission that looks at one victim, and the one that finds its own',
          html:
          p(`Admission is usually described in one sentence: "compare the new key`
            + ` with the victim". Two reasonable programs come out of that`
            + ` sentence, and both are wrong on this cache. The first takes "the`
            + ` victim" to be the first of the list:`)
          + fileBench({ stage: S, file: 'lab/u12/wrong/FirstVictimAdmission.java',
            notes: [
              { lines: '29-35', text: `Right while every entry weighs one, because`
                + ` then the list has one member. Unit six made it a list.` },
            ] })
          + flow(`The second does not use the list at all. It was written for a`
            + ` rule interface with no ${k('victims')} parameter, the simpler`
            + ` signature ${k('admit(key)')}, and so it works the victim out for`
            + ` itself: the coldest entry of the rule inside it that the rule`
            + ` inside it does not protect.`)
          + fileBench({ stage: S, file: 'lab/u12/wrong/OwnVictimAdmission.java',
            notes: [
              { lines: '32-36', text: `It asks ${k('inner')}. A wrapper around it`
                + ` is not ${k('inner')}.` },
            ] })
          + predict({ id: 'p-wrong',
            q: `The second one, with pinning. ${k('hot')} read five times,`
              + ` ${k('cold')} pinned and coldest, ${k('n')} put three times. In`
              + ` which order of the two wrappers does it go wrong, and what is`
              + ` lost?`,
            keys: 'outside|Pinning\\(|hot',
            a: `With pinning OUTSIDE. The rule inside the admission is then plain`
              + ` least recently used, which protects nothing, so it compares`
              + ` ${k('n')} with ${k('cold')}, one ask. At its second put ${k('n')}`
              + ` wins. Then the cache evicts the real victim, ${k('hot')}, asked`
              + ` for six times, for a key asked for twice. With pinning inside,`
              + ` it sees the pin and is right.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u12/drivers/WrongRun.java' })
          + p(`The first wrong admission let six bytes in at ask`
            + ` ${n('2', S, R('wrong.txt'))}, pushing out three entries that had`
            + ` been asked for three times between them; the stage held out until`
            + ` ask ${n('4', S, R('wrong.txt'))}. The second gave two different`
            + ` caches for the two orders: one kept ${k('hot')}, one lost it. The`
            + ` stage's two lines are equal. That is the reason for the second`
            + ` parameter: the cache already knows who would leave, with every`
            + ` protection and every byte counted, and it says so. A wrapper that`
            + ` works it out again can only do so from where it sits.`)
          + check({
            q: `Say in one sentence what both wrong admissions got wrong.`,
            a: `Each answered "is the newcomer worth it?" against a victim of its`
              + ` own choosing instead of the victims the cache had chosen; the`
              + ` first chose too few, the second chose blind.` }) },
        { part: 'sheet', title: 'The sheet and the oracle, grown',
          html:
          p(`Two rules join the invariants. ${k('I20')}: a pinned key never leaves`
            + ` by eviction. ${k('I21')}: a refused put changes nothing, which now`
            + ` has a second way to be reached, a newcomer the rule turned away.`
            + ` The sheet reads a copy of what the cache holds, so it can check`
            + ` half of ${k('I20')}: every pinned key is a live entry.`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '87-92', text: `The half an audit can see. A pin whose entry`
              + ` is gone would be a flag kept somewhere other than the node.` },
          ] })
          + p(`The other half is about what LEFT, and with which cause. That needs`
            + ` the events, so it lives in the oracle, which hears them.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '129', text: `The oracle's own record of what it pinned.` },
            { lines: '134-137', text: `${k('I20')}. An ${k('EVICTED')} event for a`
              + ` key it pinned is a failure. Any other exit unpins it in the`
              + ` record: a new entry under that key is not pinned.` },
            { lines: '147-148', text: `Every cache has pinning; every second seed`
              + ` has admission as well. So every earlier rule is checked under`
              + ` both.` },
            { lines: '172-178', text: `${k('I21')}. If the refusal count rose, the`
              + ` live entries before and after must be equal. It was written for`
              + ` unit six's refusal and now also covers a rejected newcomer.` },
            { lines: '253-260', text: `Two new operations, ${k('pin')} and`
              + ` ${k('unpin')}, five in a hundred.` },
          ] })
          + p(`Six seeds, every rule, every earlier concern still switched on:`)
          + run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' })
          + check({
            q: `It passed, with ${n('288000', S, R('oracle.txt'))} operations.`
              + ` What does that NOT tell you about ${k('I20')} and ${k('I21')}?`,
            a: `How often either had anything to check. The oracle does not count`
              + ` the evictions that passed over a pinned key, nor the refusals`
              + ` that came from admission. Zero failures could be zero chances.`
              + ` What shows them at work is elsewhere: step 2's run, the meeting`
              + ` above with ${n('7938', S, R('interactions.txt'))} refusals in`
              + ` each order, and the grader below. And the oracle runs the`
              + ` wrappers in one order only, pinning outside.` })
          + say(`Admission is handed the list of victims because only the cache`
            + ` knows it. A wrapper that compared with the first victim let a`
            + ` heavy key in at ask ${n('2', S, R('wrong.txt'))} where the stage`
            + ` needed ${n('4', S, R('wrong.txt'))}; one that found its own`
            + ` victim gave a different cache for each order of the wrappers.`,
          { from: 'measured', stage: S, run: R('wrong.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'names', kind: 'result', covers: ['K12', 'V2.03', 'S6'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind it`
          + ` in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Decorator`,
            `${k('PinningPolicy')} and ${k('TinyLfuPolicy')} over`
            + ` ${k('PolicyWrapper')}`,
            `"Each wrapper implements the rule's interface and holds a rule, so`
            + ` the two stack in any order around any of the four rules."`,
            `two files for two behaviours over four rules; no rule file changed;`
            + ` both orders agreed after ${n('20000', S, R('interactions.txt'))}`
            + ` operations`,
            `when a layer needs to know what another layer did. The wrong admission`
            + ` that picked its own victim is that case: its result depended on`
            + ` its position`],
          [`Factory, as a function`,
            `${k('List<UnaryOperator<EvictionPolicy<K, V>>>')} in`
            + ` ${k('CacheBuilder')}; ${k('PinningPolicy::new')}`,
            `"CacheBuilder stores how to MAKE each wrapper, not a wrapper, so the`
            + ` cache can rebuild the stack around a new rule."`,
            `the pin outlived ${k('setPolicy')} with no line in ${k('setPolicy')}`,
            `when the made object carries state that must survive the rebuild.`
            + ` The sketch does, and lost its counts at the change of rule`],
          [`Builder`,
            `${k('wrap(fn)')}, ${k('pinning()')}, ${k('admission()')}`,
            `"Each option is one call that returns the CacheBuilder; the order of two`
            + ` calls is the order of the two layers."`,
            `three methods, ${n('25', S, 'DIFF.md')} added lines, and the cache's`
            + ` constructor did not gain a parameter`,
            `for an object with two or three required arguments and no options`],
          [`Null object, as a neutral default`,
            `${k('default boolean admit')} returning ${k('true')}; an empty`
            + ` wrapper list; ${k('Node.pinned')} false`,
            `"With no admission there is still an answer: yes. So there is one`
            + ` write path, with or without wrappers."`,
            `${k('Main')} prints what it printed in stage one`,
            `when "nobody was asked" must be told apart from "the answer is`
            + ` yes"`],
          [`Open/closed principle`,
            `${k('CacheBuilder.wrap')}`,
            `"A new opinion about a put is a new wrapper class handed to`
            + ` CacheBuilder. The cache is closed to edits for it."`,
            `the two wrong admissions and step 4's exact counter were each one file,`
            + ` plugged in through ${k('wrap')}, with no change to the cache`,
            `claimed for this stage as a whole: adding ${k('admit')} did edit the`
            + ` interface, the base wrapper and ${k('write')}`],
          [`Tell, don't ask`,
            `${k('policy.admit(key, victims)')}`,
            `"The cache tells the rule who would leave. The rule does not go and`
            + ` ask the cache, or the rule inside it."`,
            `the order of the wrappers stopped mattering; the one that asked`
            + ` gave two results`,
            `when the helper needs a different slice of the owner's state every`
            + ` time; then the parameter list grows without end`],
          [`Single responsibility`,
            `${k('FrequencySketch')} apart from ${k('TinyLfuPolicy')}`,
            `"The sketch counts. The wrapper decides. Either can change without`
            + ` the other."`,
            `the sketch was measured by itself, with no cache, in two programs`,
            `splitting a class of twenty lines that has one reader and will only`
            + ` ever have one`],
          [`Encapsulation`,
            `${k('Node.pinned')} set only by ${k('Cache.setPinned')}, under the`
            + ` lock`,
            `"A caller pins a KEY. The node never crosses the public API."`,
            `${k('pin')} is safe beside other threads with no new lock`,
            `the field itself is public, as every field of ${k('Node')} is; the`
            + ` protection is that no caller can get a node`],
        ]),
        p(`One principle the stage bends, the same one as unit ten and now a little`
          + ` further: interface segregation. ${k('EvictionPolicy')} has six`
          + ` methods and a plain rule implements four. And three names an`
          + ` interviewer may offer that this code does NOT have. Chain of`
          + ` responsibility fits ${k('protects')}, where any layer may answer`
          + ` yes; it does not fit ${k('admit')} as well, where every layer must`
          + ` agree. Proxy: neither wrapper stands in for a remote or lazy rule.`
          + ` Observer: the admission wrapper is told of every use through`
          + ` ${k('onAccess')}, but it is in the call path and can change the`
          + ` outcome; an observer cannot.`),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'rebuild', kind: 'practice', covers: ['K12', 'V2.01', 'V2.02', 'V2.03', 'F20', 'F21'],
      short: 'Rebuild it, then a rule with priorities',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put both wrappers on your own cache, and then absorb one more rule?',
      parts: [
        ladder([
          { name: 'Read', text: ' the five steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of write, of wrap and of admit that'
            + ' carry the unit.' },
          { name: 'Cold', text: ' the stage from unit eleven\'s; then a priority'
            + ' rule in twenty minutes.' },
        ]),
        p(`First the lines that carry the unit. In ${k('write')}, three are blank:`
          + ` the question this stage added.`),
        completion({ stage: S, file: 'services/Cache.java', from: 317, to: 332,
          blank: [326, 327, 328],
          hint: 'Only a new key is put to the question. A no is counted, and'
            + ' nothing has changed yet.' }),
        flow(`In ${k('wrap')}, two: the list ${k('CacheBuilder')} was given.`),
        completion({ stage: S, file: 'services/Cache.java', from: 605, to: 612,
          blank: [608, 609],
          hint: 'Each function takes the rule so far and returns the next layer.' }),
        flow(`And in the admission wrapper, three: what is counted, and what must`
          + ` be beaten.`),
        completion({ stage: S, file: 'strategies/TinyLfuPolicy.java', from: 33, to: 40,
          blank: [35, 38, 39],
          hint: 'Count the ask first. All the victims, not the first.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit eleven's stage, not from an empty folder:`
          + ` copy ${k('prep/code/stages/stage-11-levels')} (its ${k('models/')},`
          + ` ${k('services/')}, ${k('strategies/')}, ${k('repository/')} and`
          + ` ${k('Main.java')}) into ${k('prep/drills/u12')} and grow it. The path`
          + ` is the one you read:`),
        steps([
          `${k('Node.pinned')}. ${k('PinningPolicy')}: one override. Say why the`
            + ` flag is on the node.`,
          `${k('pin')}, ${k('unpin')} and ${k('setPinned')} in the cache. Say its`
            + ` cost, and why ${k('find')} and not ${k('map.get')}.`,
          `${k('wrap(fn)')} and the list on ${k('CacheBuilder')}; the loop in the`
            + ` cache's ${k('wrap')}. Say which two places install a rule.`,
          `${k('pinning()')}, its flag, and the refusal in ${k('setPinned')}.`,
          `${k('EvictionPolicy.admit')}, a default that says yes; the`
            + ` pass-through in ${k('PolicyWrapper')}. Say why the pass-through is`
            + ` not optional.`,
          `The four lines in ${k('write')}. Say why after the victims and before`
            + ` the first exit, and why only for a new key.`,
          `${k('FrequencySketch')}: increment, estimate, slot, age. Say each cost`
            + ` before typing it.`,
          `${k('TinyLfuPolicy')}: count on ${k('onAccess')} and in ${k('admit')};`
            + ` beat the sum. ${k('admission()')} on ${k('CacheBuilder')}.`,
          `Run unit eleven's entry files: each must print what it printed.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u12/drill/grade.sh',
          prompt: `Starting from a copy of unit eleven's stage in`
            + ` ${k('prep/drills/u12')}: let the caller pin keys, and make a new`
            + ` key earn its place, as wrappers around any rule. No notes, no`
            + ` page.`,
          print: [
            'You have the cache of unit eleven, with the rule\'s protects(node)'
              + ' and PolicyWrapper from unit ten.',
            'CacheBuilder.wrap(fn) takes a function from a rule to a rule. The'
              + ' wrappers are applied in the order given and outlive setPolicy.',
            'CacheBuilder.pinning(); cache.pin(key) and cache.unpin(key) return'
              + ' whether the key was live. A pinned entry is never evicted.',
            'A pinned entry can still be written, removed, and still expires.'
              + ' pin on a cache built without pinning() throws'
              + ' IllegalStateException.',
            'If nobody may leave, the put is refused and changes nothing: no'
              + ' entry leaves, no listener is told, stats().rejected counts it.',
            'The rule gains admit(key, victims), default true. The cache asks it'
              + ' for a NEW key, after choosing the victims and before any'
              + ' leaves. A no is a refused put.',
            'CacheBuilder.admission(): every put of a new key and every use of'
              + ' a held one is counted, in fixed memory. A new key gets in only'
              + ' if its count is greater than the sum of its victims\' counts.',
            'No victims, no contest. An update is never put to the question.',
            'Both wrappers together give the same result in either order.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-12-wrappers')}. It reads your folder`
          + ` through ${k('CacheBuilder')}, ${k('pin')}, ${k('unpin')}, ${k('put')},`
          + ` ${k('get')}, ${k('peek')}, ${k('keys')}, ${k('remove')},`
          + ` ${k('setPolicy')}, ${k('stats')} and what the listener hears; one`
          + ` check hands in a wrapper of its own, so it needs ${k('admit')} on`
          + ` ${k('PolicyWrapper')}. This is what it prints for the finished files`
          + ` of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'), by: 'lab/u12/drill/grade.sh' }),
        p(`What it cannot see: how you count. Exact counts in a map pass all`
          + ` ${n('16', S, R('grade-reference.txt'))} checks; no check sends`
          + ` enough keys to tell a sketch from a map, or to see a count fade. Say`
          + ` aloud which you wrote and what it costs.`),
        { part: 'absorb', title: 'Twenty minutes: expired first, then the lowest priority, then least recently used',
          html:
          p(`The round's form of a new requirement, late, with the clock`
            + ` running: "each key has a priority. When the cache is full, drop`
            + ` what has expired; if nothing has, drop the lowest priority; among`
            + ` equals, the least recently used." Do it on your rebuilt stage, or`
            + ` on a copy of this stage's files. Before you type, decide what KIND`
            + ` of thing this is: a wrapper, like the two you just built, or a`
            + ` rule?`)
          + say(`A cache that evicts the expired first, then by priority, then`
            + ` least recently used, is in this preparation's evidence as a`
            + ` candidate's design in an interview report; admission has no`
            + ` interview row at all and is in this unit for the order of the`
            + ` wrappers.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + p(`The earlier prep met this question as a pivot inside a cold round:`
            + ` ${c3('u45', 'pivot', 'the pivot you did not see coming')}. And`
            + ` pinning on a cache with no graph is at`
            + ` ${c3('u07', 'refusal', 'refusing a put, and pinned keys')}.`)
          + cold({
            minutes: 20, stage: S, grader: 'lab/u12/drill/absorb.sh',
            prompt: `Add ${k('strategies/PriorityPolicy')} to the cache in`
              + ` ${k('prep/drills/u12')}. Say aloud, before you type, which of the`
              + ` three clauses needs no code at all, and which files you will`
              + ` not touch.`,
            print: [
              'new PriorityPolicy<K, V>(fn) takes a ToIntFunction<K>: a key\'s'
                + ' priority. A key\'s priority does not change while it is held.',
              'It is an eviction rule: it implements EvictionPolicy and is handed'
                + ' to CacheBuilder.policy(...) or to setPolicy.',
              'The entry of the lowest priority is evicted first, however'
                + ' recently it was used.',
              'Among entries of equal priority, the least recently used leaves'
                + ' first. Writing an entry again is a use.',
              'An expired entry leaves before any live one, whatever its'
                + ' priority.',
              'keys() lists the entries in the order they would be evicted.',
              'It works under pinning(), with a budget in bytes, and when handed'
                + ' to setPolicy on a live cache.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it stands,`
            + ` with no such class in it. The last line is the lab's own: it`
            + ` records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u12/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab and`
            + ` not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u12/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: what kind of thing did you write, how many`
              + ` files did you touch, and what did you do about "expired`
              + ` first"?`,
            a: `A rule, not a wrapper: it decides the ORDER, which is what`
              + ` ${k('coldFirst()')} is for, and it has no rule inside it. One`
              + ` new file and nothing else. And nothing about expiry: since unit`
              + ` three ${k('write')} purges what has expired before it looks for`
              + ` a victim, under every rule; check five passes with no line for`
              + ` it. The reference keeps one list per priority in a sorted map,`
              + ` so an insert and a remove are logarithmic in the number of`
              + ` priorities in use and a use is a move within one list. Copying`
              + ` and sorting every node on each eviction also passes; say its`
              + ` cost if that is what you wrote. A wrapper that re-sorts the`
              + ` inner rule's order by priority passes too, and it is the one to`
              + ` be careful with: it is unit ten's least impact again, and two`
              + ` wrappers that both re-sort are the case where order matters.` }) },
      ],
    },
  ],

  card: {
    one: 'Two rules around the rule. Pinning: a flag on the node, read in protects.'
      + ' Admission: for a new key the cache asks admit(key, victims) after choosing'
      + ' the victims and before evicting them; the wrapper counts asks in a'
      + ' count-min sketch and admits only a key asked for more than all its victims'
      + ' together.',
    say: '"Pinning and admission are wrappers on the eviction rule, handed to'
      + ' CacheBuilder as functions so they survive a change of rule. The cache picks the'
      + ' victims, with every protection applied, and hands that list to admit; so'
      + ' the two wrappers give the same result in either order. Counts live in a'
      + ' fixed-size sketch that can overcount and never undercounts. If nobody may'
      + ' leave, or the newcomer loses, the put is refused and nothing changes."',
    carries: 'Decide, then mutate: admission is one more decision before the first'
      + ' change, and "every key pinned" needed no code. A rule around a rule, from'
      + ' unit ten, took both.',
    reverses: 'Until now a put that fitted always went in. Now a new key can be'
      + ' turned away while there are entries that could leave for it.',
  },
};
