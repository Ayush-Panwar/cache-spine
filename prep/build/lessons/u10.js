'use strict';
// Unit 10: eviction that knows the graph, in six steps, on the cache of unit nine.
// Nothing is shown finished first: protects, the guard, wrap, the wrapper class, the
// cost on the node, impact and the test on the family each arrive at the step whose
// run needed them. The stage's files come last, as the result.

const {
  c3, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-10-depevict';
const R = name => 'lab/u10/runs/' + name;
const STEP = (no, file) => `lab/u10/steps/s${no}/${file || 'Cache.java'}`;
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
const node = (x, y, name, note, extra) => box(x, y, 120, 44, extra)
  + `<text x="${x + 12}" y="${y + 19}" ${MONO}>${name}</text>`
  + `<text x="${x + 12}" y="${y + 36}" font-size="11">${note}</text>`;

// ---------------------------------------------------------------- the drawings

const figCascade = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Three entries in the order
 the rule would evict them: base, other, derived. An arrow from derived to base says
 derived is computed from base. A fourth entry needs one slot. As the cache stands,
 base leaves and derived leaves with it. What is being asked for: base stays and other
 leaves.">${ARROW('ca')}${SVG_G}
 <text x="30" y="24">coldest first: the order the rule offers</text>
 ${node(30, 40, 'base', 'coldest')}
 ${node(190, 40, 'other', '')}
 ${node(350, 40, 'derived', 'most recently used')}
 <path d="M410,84 C410,128 90,128 90,90" fill="none" stroke="currentColor"
  marker-end="url(#ca)"/>
 <text x="176" y="130">derived is computed from base</text>
 <text x="30" y="170" font-weight="600">put new: one slot is needed</text>
 <text x="30" y="196">as the cache stands: base leaves, and derived goes with it. Two
 exits for one slot.</text>
 <text x="30" y="220">what is asked for: base may not leave while derived is here. The
 next coldest, other, leaves.</text>
 </g></svg>`,
  caption: `The rule knows an order. The graph knows who is computed from whom. Until
this unit the eviction asked only the first.`,
});

const figWrap = figure({
  svg: `<svg viewBox="0 0 720 270" role="img" aria-label="Three nested boxes. The
 cache holds one rule. That rule is the parent guard, which holds the least impact
 wrapper, which holds least recently used. Five calls come in from the cache. Three
 pass straight through to the innermost rule. coldFirst is answered by the least
 impact wrapper, which sorts what the rule inside offers. protects is answered by the
 parent guard.">${ARROW('wr')}${SVG_G}
 <text x="30" y="24">Cache.policy: one field, one rule, as far as the cache can tell</text>
 ${box(30, 38, 660, 190)}
 <text x="46" y="60" font-weight="600">ParentGuardPolicy</text>
 <text x="46" y="80">answers protects(node): has it live dependents?</text>
 ${box(250, 92, 424, 124)}
 <text x="266" y="114" font-weight="600">LeastImpactPolicy</text>
 <text x="266" y="134">answers coldFirst(): what the rule inside offers, sorted</text>
 ${box(440, 146, 220, 58)}
 <text x="456" y="168" font-weight="600">LruPolicy</text>
 <text x="456" y="188">keeps the order; answers the rest</text>
 <text x="46" y="128" ${MONO}>onInsert</text>
 <text x="46" y="150" ${MONO}>onAccess</text>
 <text x="46" y="172" ${MONO}>onRemove</text>
 <line x1="120" y1="146" x2="434" y2="172" stroke="currentColor"
  stroke-dasharray="4 4" marker-end="url(#wr)"/>
 <text x="46" y="208">passed on, untouched, by both</text>
 <text x="30" y="254">A wrapper overrides the one question it has an opinion about.
 Everything else falls through to the rule inside.</text>
 </g></svg>`,
  caption: `A rule around a rule around a rule. Each layer is the same interface, so
the cache holds the outermost one in the field it has always had.`,
});

const figImpact = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Four entries with what each
 costs to compute again. base costs 1 and report, which costs 50, is computed from it,
 so losing base loses 51. mid costs 10 and nothing is computed from it. new costs 5.
 By own cost base is the cheapest. By impact mid is.">${ARROW('im')}${SVG_G}
 ${node(40, 30, 'base', 'own cost 1')}
 ${node(40, 130, 'report', 'own cost 50')}
 <line x1="100" y1="130" x2="100" y2="80" stroke="currentColor" marker-end="url(#im)"/>
 <text x="110" y="110" font-size="11">computed from</text>
 ${node(250, 30, 'mid', 'own cost 10')}
 <text x="440" y="34" font-weight="600">what leaving would lose</text>
 <text x="440" y="60">base: itself and report, 1 + 50 = 51</text>
 <text x="440" y="84">report: itself, 50</text>
 <text x="440" y="108">mid: itself, 10</text>
 <text x="440" y="144" font-weight="600">who is offered first</text>
 <text x="440" y="170">by own cost: base, then mid</text>
 <text x="440" y="194">by impact: mid, then report, then base</text>
 </g></svg>`,
  caption: `The cheapest entry to compute is not the cheapest to lose. What an eviction
costs is everything that leaves with it.`,
});

const figWalk = figure({
  svg: `<svg viewBox="0 0 720 290" role="img" aria-label="The victim walk as four
 questions asked of each candidate in turn. Is it the entry being written? Does the rule
 protect it? Would the entry being written leave with it? Would a protected entry leave
 with it? A yes to any of the four passes the candidate over. Otherwise it and all that
 leaves with it join the list, and the walk stops when the list frees enough. If the
 candidates run out, the answer is no list, and the write is refused.">${ARROW('wk')}
 ${SVG_G}
 <text x="30" y="24">for each candidate, in the order the rule offers them</text>
 ${box(30, 38, 300, 34)}<text x="44" y="60">is it the entry being written?</text>
 ${box(30, 84, 300, 34)}<text x="44" y="106">does the rule protect it?</text>
 ${box(30, 130, 300, 34)}<text x="44" y="152">would the written entry leave with it?</text>
 ${box(30, 176, 300, 34)}<text x="44" y="198">would a protected entry leave with it?</text>
 ${box(440, 84, 250, 34, 'stroke-dasharray="5 4"')}
 <text x="454" y="106">yes to any: pass it over</text>
 <line x1="330" y1="55" x2="434" y2="94" stroke="currentColor" marker-end="url(#wk)"/>
 <line x1="330" y1="101" x2="434" y2="101" stroke="currentColor" marker-end="url(#wk)"/>
 <line x1="330" y1="147" x2="434" y2="108" stroke="currentColor" marker-end="url(#wk)"/>
 <line x1="330" y1="193" x2="434" y2="114" stroke="currentColor" marker-end="url(#wk)"/>
 ${box(30, 228, 300, 34)}<text x="44" y="250">four times no: it and its family join the list</text>
 <line x1="180" y1="210" x2="180" y2="224" stroke="currentColor" marker-end="url(#wk)"/>
 <text x="350" y="244">enough room now: return the list</text>
 <text x="350" y="264">candidates ran out: return null, and the write is refused</text>
 </g></svg>`,
  caption: `The second question is step 2 and the fourth is step 6. The other two were
there before this unit. All of it only reads.`,
});

module.exports = {
  repMinutes: 30,
  lede: `You hold the cache of unit nine: entries can be computed from entries, and when
one leaves, what was computed from it leaves too. An interviewer now says "that entry is
expensive and three others hang off it; do not evict it", and then "evict whatever costs
least to lose". Six small steps teach the eviction to look at the graph. The rule gains
one question, two small classes wrap any rule you already have, and a put that finds
nobody may leave is refused with the cache as it was. Every step is a program that was
run, every name arrives at the step that needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'cascade', kind: 'mechanism', covers: ['V9.04'],
      short: 'One slot needed, two entries gone',
      question: 'What does unit nine\'s cache do when the coldest entry has a dependent?',
      parts: [
        p(`Two words first. When ${k('derived')} is computed from ${k('base')}, call`
          + ` ${k('base')} the ${t('parent entry', 'parent')} and ${k('derived')} its`
          + ` dependent. And when an entry leaves and its dependents are made to leave`
          + ` with it, that is a ${t('cascade')}. Unit nine built the cascade into the one`
          + ` way out, so it happens for every cause: a remove, an expiry, and an`
          + ` eviction.`),
        figCascade,
        { part: 'step1', title: 'Step 1: the cache as it stands, with a parent at the cold end',
          html:
          p(`Start from the cache of unit nine and change nothing. Capacity`
            + ` ${g(3)}, least recently used. Put ${k('base')}, ${k('derived')} and`
            + ` ${k('other')}; say ${k('derived')} is computed from ${k('base')}; read`
            + ` ${k('derived')} so that it is the most recently used entry. Then put a`
            + ` fourth key.`)
          + predict({ id: 'p-s1',
            q: `One slot is needed. Which entries leave, and with which cause does`
              + ` the listener hear each?`,
            keys: 'base|derived|two|DEPENDENCY',
            a: `Two leave. ${k('base')} is the coldest and is evicted, cause`
              + ` ${k('EVICTED')}. ${k('derived')} is computed from it and leaves`
              + ` with it, cause ${k('DEPENDENCY')}.` })
          + predict({ id: 'p-s1b',
            q: `${k('derived')} was the most recently used entry in the cache. Did`
              + ` the rule choose it?`,
            keys: 'no|not|graph|cascade',
            a: `No. The rule chose ${k('base')}. The graph took ${k('derived')}.`
              + ` The eviction asked the rule "who is coldest?" and never asked`
              + ` "what goes with it?".` })
          + stepRun(1)
          + p(`${n('2', S, R('s1.txt'))} entries left for one slot, and the second`
            + ` was the hottest entry there was. That is correct behaviour for unit`
            + ` nine: a dependent of a missing parent would be stale. But there is no`
            + ` way to ask for anything else. ${k('CacheBuilder')} has no option for it, and`
            + ` the eviction rule cannot say "not that one": its interface has four`
            + ` methods and none of them answers a question about a single node.`)
          + predict({ id: 'p-s1c',
            q: `The rule's interface has ${k('onInsert')}, ${k('onAccess')},`
              + ` ${k('onRemove')} and ${k('coldFirst')}. With only those four, how`
              + ` could a rule keep one node from being chosen?`,
            keys: 'coldFirst|leave it out|not offer|hide|cannot',
            a: `Only by leaving the node out of ${k('coldFirst()')}, so that the`
              + ` walk never sees it. That is a lie about what the rule holds, and`
              + ` other code reads the same list. A section further down runs that`
              + ` version to see what breaks.` })
          + check({
            q: `Could the caller get the effect from outside, by reading`
              + ` ${k('base')} now and then to keep it warm?`,
            a: `Only by luck. Under least recently used a read moves it to the hot`
              + ` end, and enough other traffic moves it back. Under first in, first`
              + ` out a read moves nothing. The protection has to be a fact the`
              + ` eviction checks, not a position in an order.` })
          + say(`As unit nine left it, evicting an entry takes everything computed`
            + ` from it: here one slot was needed and`
            + ` ${n('2', S, R('s1.txt'))} entries left, the second the most recently`
            + ` used. Nothing in the rule's interface can refuse a victim.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'ask', kind: 'mechanism', covers: ['V9.04', 'F17', 'K10'],
      short: 'The rule is asked: do you protect this one?',
      nofig: 'the section is three small diffs and one short class, each beside the'
        + ' sentence that says why; the layers are drawn two sections down, when'
        + ' there is more than one',
      question: 'Where does "not that one" go: in the cache, or in the rule?',
      parts: [
        { part: 'step2', title: 'Step 2: one more question on the rule, and a guard that answers it',
          html:
          p(`The victim walk, ${k('selectVictims')}, already passes one candidate`
            + ` over: the entry being written. "Passed over" is the behaviour that is`
            + ` wanted. What is missing is somebody to say which other candidates to`
            + ` pass over. Who should that be? The walk belongs to the cache, and the`
            + ` cache could test the graph itself. But the next protection, a pinned`
            + ` key, would be a second test in the same loop, and the one after that a`
            + ` third. The cache already has a place for opinions about victims: the`
            + ` rule. So the rule is asked.`)
          + p(`The interface gains a fifth method,`
            + ` ${k('boolean protects(Node<K, V> node)')}: may this node not be`
            + ` evicted? It is written as a ${k('default')} method that returns`
            + ` ${k('false')}. A ${k('default')} method is a method with a body in the`
            + ` interface itself; a class that implements the interface inherits it`
            + ` unless it writes its own. So the four rules of unit two do not change`
            + ` by a line, and each of them protects nothing. An entry for which some`
            + ` rule answers yes is a ${t('protected entry')}.`)
          + p(`The walk asks it, in the same ${k('if')} that already skipped the`
            + ` written entry:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 347, to: 364, word: 'unit nine',
              label: 'unit nine\'s walk' },
            fixed: { stage: S, file: STEP(2), from: 348, to: 365, word: 'step 2',
              label: 'step 2: the rule is asked' } })
          + flow(`Somebody has to answer yes. The answer needs the graph, and the`
            + ` order needs the rule the caller chose, so the guard is a rule that`
            + ` HOLDS a rule: it passes four calls on, and answers the fifth itself.`
            + ` Its cost: ${k('hasDependents')} is one lookup in a map, constant`
            + ` time.`)
          + fileBench({ stage: S, file: 'lab/u10/steps/s2/ParentGuard.java', notes: [
            { lines: '13-14', text: `The rule inside, and the cache's own graph. It`
              + ` reads the graph only when the cache calls it, which is under the`
              + ` cache's lock.` },
            { lines: '21-35', text: `Four methods that say nothing of their own. Keep`
              + ` an eye on these twelve lines; step 4 has something to say about`
              + ` them.` },
            { lines: '37-39', text: `The whole opinion. "Has dependents" means live`
              + ` ones: unit nine removes an entry's edges when it leaves.` },
          ] })
          + predict({ id: 'p-s2a',
            q: `The guard needs the cache's graph, which is a private field. So who`
              + ` can construct the guard: the caller, or the cache?`,
            keys: 'cache|constructor|inside',
            a: `Only the cache. The caller cannot write`
              + ` ${k('policy(() -> new ParentGuard<>(rule, graph))')}: there is no`
              + ` graph to hand over until the cache exists. So the caller says what`
              + ` they want, ${k('skipParents()')}, and the cache's constructor puts`
              + ` the guard around whatever rule was chosen.` })
          + diffBench({
            broken: { stage: S, file: STEP(1, 'CacheBuilder.java'), from: 38, to: 38,
              word: 'unit nine', label: 'unit nine\'s builder' },
            fixed: { stage: S, file: STEP(2, 'CacheBuilder.java'), from: 38, to: 39,
              word: 'step 2', label: 'step 2: a flag, false by default' } })
          + flow(`${k('CacheBuilder')} also gains the method ${k('skipParents()')}, which`
            + ` sets the flag. The constructor reads it:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 96, to: 98, word: 'unit nine',
              label: 'unit nine\'s constructor' },
            fixed: { stage: S, file: STEP(2), from: 96, to: 99, word: 'step 2',
              label: 'step 2: the guard goes around the chosen rule' } })
          + predict({ id: 'p-s2b',
            q: `The run of step 1 again, built with ${k('skipParents()')}. Coldest`
              + ` first: ${k('base')}, ${k('other')}, ${k('derived')}. Who leaves?`,
            keys: 'other',
            a: `${k('other')}. ${k('base')} has a live dependent and is passed`
              + ` over; the next candidate is ${k('other')}, which nothing is`
              + ` computed from. One exit, cause ${k('EVICTED')}.` })
          + predict({ id: 'p-s2c',
            q: `A budget of ${g(10)} bytes: ${k('parent')} weighs eight, ${k('child')}`
              + ` weighs two, and ${k('child')} is computed from ${k('parent')}. Put`
              + ` ${k('big')}, five bytes. Walk it. What does the cache hold`
              + ` afterwards?`,
            keys: 'parent|child|same|nothing|refused',
            a: `${k('parent')} and ${k('child')}, as before. The need is five.`
              + ` ${k('parent')} is protected. ${k('child')} would free two, which`
              + ` is not enough, and there is nobody else. ${k('selectVictims')}`
              + ` returns ${k('null')}, and unit six decided what that means: the`
              + ` put is refused, and ${k('child')}, which the walk had on its list,`
              + ` was only looked at.` })
          + stepRun(2, { to: 6 })
          + p(`The parent was spared. And the put that nobody could make room for`
            + ` changed nothing: the same keys, the same weight,`
            + ` ${n('1', S, R('s2.txt'))} refusal counted, the listener silent, the`
            + ` sheet clean. No line was written for that case in this step. It is`
            + ` unit six's ${k('if (victims == null)')}, which was written for a`
            + ` reason to refuse that did not exist yet. This is that reason.`)
          + predict({ id: 'p-s2d',
            q: `The cache can change its rule while it runs:`
              + ` ${k('setPolicy(next)')}, from unit two. The guard was put on in`
              + ` the constructor. After ${k('setPolicy(new LruPolicy<>())')}, is`
              + ` ${k('base')} still protected?`,
            keys: 'no|lost|gone',
            a: `No. ${k('setPolicy')} stores the rule it is handed. The guard was`
              + ` around the OLD rule and left with it.` })
          + stepRun(2, { from: 7 })
          + p(`After one call of ${k('setPolicy')} the cache is unit nine's again:`
            + ` ${k('base')} evicted, ${k('derived')} gone with it. The caller asked`
            + ` for ${k('skipParents()')} once, at construction, and lost it by`
            + ` changing something else.`)
          + check({
            q: `${k('protects')} is on the interface every rule implements, and`
              + ` none of the four rules overrides it. Which principle does`
              + ` that bend, and why is it still the right call here?`,
            a: `Interface segregation: a class should not carry a method it has no`
              + ` use for. The other shape is a second interface, say`
              + ` ${k('Protector')}, and a cache that holds a rule AND a list of`
              + ` protectors. That is two fields to install, to swap and to keep in`
              + ` step, for one yes-or-no question. The ${k('default')} body makes`
              + ` the bend cost nothing: no rule file changed. Say it before you are`
              + ` asked.` })
          + say(`The victim walk asks the rule protects(node) for every candidate,`
            + ` and passes over a yes. The method is a default that says no, so the`
            + ` existing rules did not change. When every candidate is passed over,`
            + ` the put is refused and changes nothing: here`
            + ` ${n('1', S, R('s2.txt'))} refusal, the same keys and weight.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'wrap', kind: 'mechanism', covers: ['V9.04', 'S2'],
      short: 'One place that dresses the rule',
      nofig: 'one diff of two methods and its run; the layers are drawn in the next'
        + ' section',
      question: 'How does the guard survive a change of rule?',
      parts: [
        { part: 'step3', title: 'Step 3: both places that install a rule install wrap(rule)',
          html:
          predict({ id: 'p-s3b',
            q: `In how many places does a rule enter the cache? Name them before`
              + ` reading on.`,
            keys: 'two|2|constructor|setPolicy',
            a: `Two: the constructor, and ${k('setPolicy')}. Step 2 put the guard`
              + ` on in the first and forgot the second.` })
          + p(`A rule enters the cache in two places: the constructor, and`
            + ` ${k('setPolicy')}. Step 2 dressed it in one of them. The repair is not`
            + ` to copy the line into the other. It is to give the dressing a name, so`
            + ` that there is one place that knows what the configuration asked for:`
            + ` a private method ${k('wrap(rule)')}, which takes the rule the caller`
            + ` chose and returns the rule the cache will use. Both places call it.`
            + ` The flag has to outlive the constructor now, so it becomes a field.`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 563, to: 577, word: 'step 2',
              label: 'step 2: setPolicy stores what it is handed' },
            fixed: { stage: S, file: STEP(3), from: 565, to: 588, word: 'step 3',
              label: 'step 3: setPolicy stores wrap(next)' } })
          + flow(`And the constructor says the same thing in the same words:`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 96, to: 99, word: 'step 2',
              label: 'step 2' },
            fixed: { stage: S, file: STEP(3), from: 98, to: 101, word: 'step 3',
              label: 'step 3' } })
          + predict({ id: 'p-s3a',
            q: `${k('setPolicy')} hands the new rule every node the old rule held,`
              + ` by calling ${k('onInsert')} on it. The new rule is now a guard`
              + ` around a rule. Does the inner rule still get the nodes?`,
            keys: 'yes|pass|through',
            a: `Yes. ${k('onInsert')} on the guard passes straight through to the`
              + ` rule inside. That is what the four quiet methods are for: to the`
              + ` cache, a guarded rule behaves as a rule.` })
          + stepRun(3, { to: 4 })
          + p(`Two changes of rule, and ${k('base')} was held through both. Read the`
            + ` second line closely: under first in, first out it was`
            + ` ${k('derived')} that left. That is allowed. Skip protects an entry`
            + ` that others are computed FROM; a dependent is an ordinary entry. And`
            + ` once ${k('derived')} is gone, ${k('base')} has no live dependent and`
            + ` is an ordinary entry too.`)
          + check({
            q: `${k('wrap')} is private and has one line in it. Why is it a method`
              + ` at all?`,
            a: `Because the rule is installed in two places and they must agree. A`
              + ` line copied into both agrees today. With a name, the next wrapper`
              + ` is added in one place and both install sites get it. The next step`
              + ` adds exactly that.` })
          + flow(`The second thing the interviewer asked for has nothing to do with`
            + ` protecting. The same program ends with three entries whose values are`
            + ` what each costs to compute again:`)
          + predict({ id: 'p-s3c',
            q: `Capacity ${g(3)}, least recently used, no options. Put ${k('dear')},`
              + ` which took a hundred units of work to compute, then ${k('mid')},`
              + ` ten, then ${k('cheap')}, one. Put a fourth key. Who leaves?`,
            keys: 'dear',
            a: `${k('dear')}. It is the coldest, and the coldest is all the rule`
              + ` knows.` })
          + stepRun(3, { from: 5 })
          + p(`Least recently used did its job: the coldest entry left. It happened`
            + ` to be the one that cost a hundred, while an entry that cost one sat`
            + ` beside it. The cache cannot do better, because it does not know what`
            + ` anything costs to compute. Nobody has told it.`)
          + say(`The rule is installed in two places, the constructor and setPolicy,`
            + ` and both install wrap(rule): the chosen rule inside whatever the`
            + ` configuration asked for. So an option given once at construction`
            + ` outlives every later change of rule.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'cost', kind: 'mechanism', covers: ['V9.05', 'S2'],
      short: 'A cost on the node, and a second rule around a rule',
      question: 'How does the cheapest entry leave first, without rewriting a rule?',
      parts: [
        { part: 'step4', title: 'Step 4: the cache is told what an entry costs to compute again',
          html:
          p(`This is unit six again with a different number. Who knows what a value`
            + ` cost to compute? The caller. So the caller hands ${k('CacheBuilder')} a`
            + ` function, ${k('cost((key, value) -> ...)')}, from an entry to a`
            + ` ${k('long')}. The cache calls it where it calls the weigher: in`
            + ` ${k('newNode')}, before the lock, because it is the caller's code. The`
            + ` answer is kept on the node in a new field, ${k('Node.cost')}, which`
            + ` starts at one. With no cost function every entry costs one.`)
          + diffBench({
            broken: { stage: S, file: STEP(3), from: 287, to: 293, word: 'step 3',
              label: 'step 3: newNode weighs' },
            fixed: { stage: S, file: STEP(4), from: 292, to: 299, word: 'step 4',
              label: 'step 4: and asks the cost' } })
          + flow(`An update takes the new value's cost, one line in ${k('write')}`
            + ` beside the line that takes its weight. Now, who uses the number? The`
            + ` victim walk takes candidates in the order ${k('coldFirst()')} offers`
            + ` them. To make the cheapest leave first, change that order. That is a`
            + ` second class that holds a rule, passes four calls on and answers`
            + ` one. Before writing it, look at what it would repeat.`)
          + predict({ id: 'p-s4a',
            q: `The guard of step 2 has five methods, four of which only pass the`
              + ` call on. A second class of the same kind would have the same four.`
              + ` Where do they go?`,
            keys: 'base|abstract|parent class|super|one class',
            a: `Into a class of their own that both extend: it holds the rule inside`
              + ` and passes EVERY call on, all five. A subclass then overrides only`
              + ` the question it has an opinion about.` })
          + p(`That class is ${k('PolicyWrapper')}, and what it is has a name: a`
            + ` ${t('rule wrapper', 'rule around a rule')}. It is abstract, because`
            + ` a wrapper with no opinion is no use to anyone.`)
          + fileBench({ stage: S, file: 'strategies/PolicyWrapper.java', notes: [
            { lines: '11-12', text: `It IS a rule, and it HAS a rule. The field is`
              + ` ${k('protected')} so that a subclass can ask the rule inside.` },
            { lines: '18-32', text: `The four pass-throughs of step 2's guard, moved`
              + ` here, once.` },
            { lines: '34-36', text: `The fifth passes through too. So a wrapper that`
              + ` has nothing to say about protection does not silence one further`
              + ` in.` },
          ] })
          + flow(`The guard, rewritten on top of it, keeps only its opinion:`)
          + diffBench({
            broken: { stage: S, file: 'lab/u10/steps/s2/ParentGuard.java', from: 12,
              to: 40, word: 'step 2', label: 'step 2: five methods' },
            fixed: { stage: S, file: 'strategies/ParentGuardPolicy.java', from: 10,
              to: 22, word: 'step 4', label: 'step 4: one method' } })
          + p(`One thing changed besides the length: it now answers`
            + ` ${k('graph.hasDependents(node.key) || inner.protects(node)')}. If the`
            + ` rule inside protects the node, so does the guard. A layer may add a`
            + ` yes; it never takes one away.`)
          + figWrap
          + flow(`And the new wrapper is short for the same reason. Its cost, said`
            + ` before it is read: it copies every node the rule inside offers and`
            + ` sorts them, on each eviction. That is ${k('O(n log n)')} where least`
            + ` recently used alone looks at one node. The numbers are measured`
            + ` further down.`)
          + fileBench({ stage: S, file: 'lab/u10/steps/s4/LeastImpactPolicy.java',
            notes: [
              { lines: '15-18', text: `Step 4's version. It needs nothing but the`
                + ` rule inside.` },
              { lines: '20-26', text: `The one override. ${k('List.sort')} is`
                + ` stable: nodes of equal cost stay in the order the rule inside`
                + ` gave them. So the rule still decides between equals.` },
            ] })
          + flow(`${k('wrap')} gets its second line, and both install sites have`
            + ` the new wrapper without being touched:`)
          + diffBench({
            broken: { stage: S, file: STEP(3), from: 585, to: 588, word: 'step 3',
              label: 'step 3' },
            fixed: { stage: S, file: STEP(4), from: 592, to: 596, word: 'step 4',
              label: 'step 4: two wrappers' } })
          + predict({ id: 'p-s4b',
            q: `No cost function, so every entry costs one. Capacity ${g(2)}, with`
              + ` least impact on: put ${k('a')}, put ${k('b')}, get ${k('a')}, put`
              + ` ${k('c')}. Who leaves?`,
            keys: 'b',
            a: `${k('b')}. All costs are equal, the sort moves nothing, and the`
              + ` order is still least recently used's: ${k('b')} is the coldest.` })
          + predict({ id: 'p-s4c',
            q: `${k('base')} costs one. ${k('report')} costs fifty and is computed`
              + ` from ${k('base')}. ${k('mid')} costs ten. The cache is full and one`
              + ` slot is needed. Sorted by cost, who is offered first, and what`
              + ` leaves?`,
            keys: 'base|report|both|51',
            a: `${k('base')} is offered first, at a cost of one. It is evicted, and`
              + ` ${k('report')} leaves with it by the cascade of step 1. The`
              + ` cheapest victim cost fifty-one.` })
          + stepRun(4)
          + p(`The first two runs are what was asked for. The third is the two halves`
            + ` of this unit meeting: the victim cost one, and what has to be computed`
            + ` again costs ${n('51', S, R('s4.txt'))}, where evicting ${k('mid')}`
            + ` would have cost ten. The wrapper sorted by the wrong number. What an`
            + ` eviction costs is not the entry; it is everything that leaves.`)
          + check({
            q: `${k('keys()')} printed "cheapest first" in this run, and "coldest`
              + ` first" in every run before. Nobody changed ${k('keys()')}. Why?`,
            a: `${k('keys()')} lists what ${k('coldFirst()')} offers, and the`
              + ` wrapper overrides ${k('coldFirst()')}. So with least impact on,`
              + ` ${k('keys()')} is in eviction order by impact. A caller who read`
              + ` ${k('keys()')} as "least recently used first" is now wrong. That is a real cost of`
              + ` wrapping the order, and worth one sentence in the room.` })
          + say(`A rule around a rule implements the rule's interface and holds`
            + ` another rule. The base class passes every call through; a subclass`
            + ` overrides one. Sorting by each entry's own cost is not enough: here a`
            + ` victim that cost one took ${n('51', S, R('s4.txt'))} with it.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'impact', kind: 'mechanism', covers: ['V9.05', 'K10'],
      short: 'What it costs to lose an entry',
      question: 'Who can work out what leaves with an entry: the wrapper, or the cache?',
      parts: [
        figImpact,
        { part: 'step5', title: 'Step 5: the cache works out the impact and hands the wrapper the function',
          html:
          p(`The number to sort by is the entry's own cost plus the cost of`
            + ` everything computed from it, directly or not. Call it the`
            + ` ${t('impact of an entry', 'impact')}. To work it out you need the`
            + ` graph, to find the dependents, and the map, to find their nodes. Both`
            + ` are private to the cache.`)
          + predict({ id: 'p-s5a',
            q: `The wrapper needs a number only the cache can compute. Three ways:`
              + ` hand the wrapper the graph and the map; hand it the cache; hand it`
              + ` a function from a node to a number. Which, and why?`,
            keys: 'function|lambda',
            a: `The function. With the graph and the map the wrapper would reach`
              + ` into the cache's state. With the cache it would depend on a class`
              + ` in ${k('services/')}, and the cache already depends on it: a`
              + ` circle. A function from node to ${k('long')} is all it needs to`
              + ` sort, and it can be tested with any function.` })
          + p(`So the cache gains a private method ${k('impact(node)')}, and`
            + ` ${k('wrap')} hands it over as ${k('this::impact')}. Its cost, before`
            + ` you read it: ${k('graph.order(key)')} is unit nine's walk over`
            + ` everything below the key, linear in the number of dependents and`
            + ` constant when there are none; then one map lookup each.`)
          + diffBench({
            broken: { stage: S, file: STEP(4), from: 588, to: 596, word: 'step 4',
              label: 'step 4: sorted by own cost' },
            fixed: { stage: S, file: STEP(5), from: 589, to: 610, word: 'step 5',
              label: 'step 5: the cache supplies the impact' } })
          + flow(`The wrapper takes the function in its constructor and sorts by it.`
            + ` It still knows nothing of graphs:`)
          + diffBench({
            broken: { stage: S, file: 'lab/u10/steps/s4/LeastImpactPolicy.java',
              from: 15, to: 27, word: 'step 4', label: 'step 4: node.cost' },
            fixed: { stage: S, file: 'strategies/LeastImpactPolicy.java', from: 18,
              to: 34, word: 'step 5', label: 'step 5: whatever it is handed' } })
          + predict({ id: 'p-s5b',
            q: `The run that step 4 got wrong: ${k('base')} one, ${k('report')}`
              + ` fifty and computed from ${k('base')}, ${k('mid')} ten. Write the`
              + ` three impacts and say who leaves.`,
            keys: 'mid|10',
            a: `${k('base')}: one plus fifty, fifty-one. ${k('report')}: fifty.`
              + ` ${k('mid')}: ten. ${k('mid')} leaves, alone.` })
          + stepRun(5, { to: 3 })
          + p(`One exit, and it is the entry whose loss costs least. Notice where`
            + ` ${k('base')} sits in the order now: last. An entry that is cheap by`
            + ` itself and has something dear computed from it has become the`
            + ` hardest to evict, with no protection switched on.`)
          + check({
            q: `${k('impact')} reads the graph and the map. It is called from inside`
              + ` a sort, inside ${k('coldFirst()')}. Is that safe with other`
              + ` threads?`,
            a: `Only because of who calls ${k('coldFirst()')}: the victim walk,`
              + ` ${k('keys()')}, the audit and ${k('setPolicy')}, each under the`
              + ` cache's lock. The wrapper itself has no lock and needs none, as`
              + ` long as nobody calls a rule from outside the cache. Nobody can:`
              + ` the field is private.` })
          + flow(`One more need, and it is about protection again. So far the only`
            + ` protector is the parent guard. The seam exists to take more. Here is`
            + ` a second one from the lab: a wrapper that protects the keys it is`
            + ` told to keep. It needs nothing from the cache, so the caller hands`
            + ` it in as the rule.`)
          + fileBench({ stage: S, file: 'lab/u10/steps/Keeps.java', notes: [
            { lines: '17-24', text: `A stand-in, and it says so. One new file, and`
              + ` the cache did not change to take it: that is what the seam`
              + ` costs.` },
            { lines: '26-29', text: `Its opinion, or the opinion of the rule`
              + ` inside.` },
          ] })
          + predict({ id: 'p-s5c',
            q: `${k('derived')} is kept, and it is computed from ${k('base')}, which`
              + ` is not kept. ${k('base')} is the coldest. The walk asks`
              + ` ${k('protects(base)')}. What happens to ${k('derived')}?`,
            keys: 'leaves|gone|cascade|evicted',
            a: `It leaves. ${k('base')} is not protected, so it is chosen, and the`
              + ` cascade takes ${k('derived')} with it. The walk asked about the`
              + ` candidate and never about what goes with it.` })
          + stepRun(5, { from: 4 })
          + say(`The impact of an entry is its own cost plus the cost of everything`
            + ` computed from it. The cache works it out, because it owns the graph`
            + ` and the map, and hands the wrapper a function; the wrapper only`
            + ` sorts. Here the victim had an impact of ten where the cheapest entry`
            + ` by itself had ${n('51', S, R('s5.txt'))}.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'family', kind: 'mechanism', covers: ['V9.04', 'F17', 'K10'],
      short: 'Nobody protected leaves behind someone else',
      question: 'What if the protected entry is the dependent, not the parent?',
      parts: [
        figWalk,
        { part: 'step6', title: 'Step 6: a candidate is passed over if anything leaving with it is protected',
          html:
          predict({ id: 'p-s6c',
            q: `The walk of unit nine already builds a list for every candidate,`
              + ` for a purpose of its own. Which list, and what does it use it`
              + ` for?`,
            keys: 'family|leave with|self|written',
            a: `The candidate's family: itself and everything that would leave`
              + ` with it. It uses it so that the entry being written is never`
              + ` swept out behind a parent.` })
          + p(`Unit nine's walk already computes, for each candidate, its`
            + ` ${k('family')}: the candidate and every entry that would leave with`
            + ` it. It uses it to refuse a candidate whose family contains the entry`
            + ` being written. The same list answers the new question. If any member`
            + ` of the family is protected, the candidate is passed over.`)
          + diffBench({
            broken: { stage: S, file: STEP(5), from: 358, to: 375, word: 'step 5',
              label: 'step 5: asks about the candidate' },
            fixed: { stage: S, file: STEP(6), from: 358, to: 378, word: 'step 6',
              label: 'step 6: and about all that leaves with it' } })
          + p(`Its cost: one ${k('protects')} call per member of the family, on top`
            + ` of building the family. For a candidate with no dependents that is`
            + ` one call more than before.`)
          + predict({ id: 'p-s6a',
            q: `The last run again, on step 6. Coldest first: ${k('base')},`
              + ` ${k('derived')} (kept), ${k('other')}. Who leaves?`,
            keys: 'other',
            a: `${k('other')}. ${k('base')} is passed over because ${k('derived')}`
              + ` would leave with it. ${k('derived')} is passed over because it is`
              + ` kept. ${k('other')} is free to go.` })
          + predict({ id: 'p-s6b',
            q: `Now the same two entries in a cache of ${g(2)}, with nothing else in`
              + ` it. Put a third key. What happens?`,
            keys: 'refused|nothing|rejected',
            a: `The put is refused. Neither entry may leave, there is no third`
              + ` candidate, ${k('selectVictims')} returns ${k('null')}, and the`
              + ` cache is as it was. Every key protected is a state the cache can`
              + ` be in, and it answers with a counted refusal.` })
          + stepRun(6)
          + p(`Step 6's file and the stage's cache are the same file. A program`
            + ` compared them:`)
          + run({ stage: S, file: R('s6-is-the-stage.txt'), by: 'lab/u10/run-all.sh' })
          + check({
            q: `With only the product's own protector, the parent guard, can the`
              + ` new test ever say yes?`,
            a: `No. A candidate with dependents is itself protected and never gets`
              + ` as far as its family; a candidate without dependents has a family`
              + ` of one. The test fires only when something protects a DEPENDENT,`
              + ` and nothing in this stage's product does. It was shown with a`
              + ` stand-in from the lab. It is in the stage because the seam is for`
              + ` more than one protector, and the ten-minute rep below adds one`
              + ` that needs it.` })
          + check({
            q: `What is skip NOT?`,
            a: `It is not "a parent never leaves". Only eviction asks`
              + ` ${k('protects')}. A protected parent still expires, is still`
              + ` removed by hand, and takes its dependents with it both times; a`
              + ` run further down shows it. And it is not "a parent and its`
              + ` children stay together": the child is an ordinary victim. It is`
              + ` near to ${t('pinning')}, a protection the caller switches on per`
              + ` key, and is not that either: nobody chose these`
              + ` entries, the graph did, and the protection ends by itself when`
              + ` the last dependent leaves.` })
          + say(`An entry is passed over as a victim if the rule protects it, or`
            + ` protects anything that would leave with it. When that leaves`
            + ` nobody, the put is refused and changes nothing: in the run, a full`
            + ` cache of two with ${n('1', S, R('s6.txt'))} refusal counted and the`
            + ` listener silent.`,
          { from: 'measured', stage: S, run: R('s6.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'walk', kind: 'mechanism', covers: ['K10', 'V9.04', 'V9.05'],
      short: 'Eight operations, three ways',
      nofig: 'the stepper draws the nodes, their costs and which are parents, frame by'
        + ' frame, from three recordings of the finished cache',
      question: 'The same eight operations: who leaves under cascade, skip and least impact?',
      parts: [
        p(`The finished cache, capacity ${g(3)}, least recently used, through eight`
          + ` operations. Three recordings of the same program: as built, with`
          + ` ${k('skipParents()')}, and with ${k('leastImpact()')}. The number`
          + ` after each key is what it costs to compute again. Switch between the`
          + ` three with the tabs, and answer before each step that asks.`),
        stepper({
          id: 'st-depevict',
          caption: 'Capacity three; eight operations on the finished cache, three ways.',
          tracks: [
            { label: 'cascade (as built)', stage: S, rec: R('trace-cascade.json'),
              by: 'lab/u10/drivers/Trace.java' },
            { label: 'skipParents()', stage: S, rec: R('trace-skip.json'),
              by: 'lab/u10/drivers/Trace.java' },
            { label: 'leastImpact()', stage: S, rec: R('trace-least.json'),
              by: 'lab/u10/drivers/Trace.java' },
          ],
          predicts: {
            4: { about: 'put new, cost 5', keys: 'base|report|mid',
              q: 'Full: base (1), report (50, computed from base), mid (10); base is'
                + ' the coldest. Who leaves under each of the three?',
              a: 'Cascade: base, and report with it. Skip: base is a parent, so the'
                + ' next coldest, report. Least impact: mid, the impact of 10.' },
            6: { about: 'put x, cost 20', keys: 'nobody|mid|new',
              q: 'After a get of base. Cascade holds two entries. Skip holds mid,'
                + ' new, base, and base is no longer a parent. Least impact holds'
                + ' new (5), report (50), base (51). Who leaves?',
              a: 'Cascade: nobody, there is room. Skip: mid, now the coldest. Least'
                + ' impact: new, the entry just put in.' },
            7: { about: 'put y, cost 2', keys: 'x|new|mid',
              q: 'One more. Under least impact the cache holds x (20), report (50),'
                + ' base (51). Who leaves, and what does that say about cheap'
                + ' entries?',
              a: 'x, again the newest. Under least impact a cheap entry leaves the'
                + ' moment a slot is needed, however recently it was used: the rule'
                + ' only breaks ties. Cascade evicts mid; skip evicts new.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u10/drivers/Trace.java' }),
        table(['', 'cascade (as built)', 'skipParents()', 'leastImpact()'], [
          ['who is offered first', 'the coldest', 'the coldest that is not a parent',
            'the least impact; the coldest among equals'],
          ['what one eviction can take', 'the victim and everything computed from it',
            'exactly one entry', 'usually one: a family is dear, so it sorts last'],
          ['what it protects', 'nothing', 'an entry with a live dependent',
            'nothing; it orders'],
          ['what it gives up',
            'hot dependents, lost behind a cold parent',
            'the dependents: at put new it evicted report, which cost fifty, to keep'
            + ' base, which cost one',
            'how recently an entry was used: a new cheap entry is the first to'
            + ' leave, twice in this trace'],
          ['a put can be refused', 'no', 'yes: every candidate a parent', 'no'],
        ]),
        check({
          q: `Read the skip column's weak spot again. Skip kept ${k('base')} and`
            + ` threw out the fifty it was kept for. Is that a bug?`,
          a: `No, it is what skip means, and it is the question to expect. Skip`
            + ` protects the entry others are computed from, on the reasoning that`
            + ` losing it loses them all. It does not weigh anything. If the`
            + ` dependents are what is dear, least impact is the option that says`
            + ` so. The two can be on together: least impact orders the candidates`
            + ` and skip strikes the parents out.` }),
        say(`Three behaviours on one cache. As built, an eviction takes the family.`
          + ` With skip, an entry others are computed from is passed over. With`
          + ` least impact, the victim is the entry whose loss costs least, and the`
          + ` chosen rule only breaks ties.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'result', kind: 'result', covers: ['K10', 'V9.04', 'V9.05', 'S2'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 6 is the product. In the folders a reviewer expects it is three new`
          + ` files in ${k('strategies/')}, one new entry file, and added lines in`
          + ` ${k('EvictionPolicy')}, ${k('Node')}, ${k('CacheBuilder')},`
          + ` ${k('Cache')} and ${k('Main')}. Typed in this order: the interface, the`
          + ` wrapper and its two subclasses, the node, ${k('CacheBuilder')}, the cache, the`
          + ` entry files. Nothing in them is new; each line came out of a step`
          + ` above. No rule file changes, and nothing an earlier unit shipped`
          + ` changed its name, its type or its signature.`),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why "may this node be evicted?" is asked of the rule and not tested`
              + ` in the cache.`,
            `Why ${k('protects')} is a default method on the one interface, and`
              + ` which principle that bends.`,
            `Why the guard is built by the cache and not handed in by the caller.`,
            `Why ${k('wrap')} is a method, and which two places call it.`,
            `Why the wrapper is handed a function for the impact, and not the`
              + ` graph or the cache.`,
            `Why a wrapper answers ${k('|| inner.protects(node)')}.`,
            `Why "nobody may leave" needed no new code.`,
          ],
        }),
        fileBench({ stage: S, file: 'strategies/EvictionPolicy.java', notes: [
          { lines: '24-29', text: `Step 2. The fifth method, with a body. The four`
            + ` rules of unit two inherit the "no" and did not change.` },
        ] }),
        flow(`The base class of every rule around a rule.`),
        fileBench({ stage: S, file: 'strategies/PolicyWrapper.java', notes: [
          { lines: '11-16', text: `Step 4. Abstract; the constructor is`
            + ` ${k('protected')}, for subclasses only.` },
          { lines: '18-36', text: `Five pass-throughs. A subclass overrides one.` },
        ] }),
        flow(`The first subclass is skip: the guard of step 2, now one override long.`),
        fileBench({ stage: S, file: 'strategies/ParentGuardPolicy.java', notes: [
          { lines: '11', text: `The cache's own graph, handed in by ${k('wrap')}.` },
          { lines: '18-21', text: `Step 2, then step 4. Constant time. A yes from the`
            + ` rule inside is kept.` },
        ] }),
        flow(`The second subclass is least impact: the same base class, a different override.`),
        fileBench({ stage: S, file: 'strategies/LeastImpactPolicy.java', notes: [
          { lines: '19', text: `Step 5. A function from a node to a number. This`
            + ` class imports nothing from ${k('services/')}.` },
          { lines: '27-33', text: `Step 4, then step 5. Copy, sort, return. The sort is`
            + ` stable, so equal impacts keep the inner rule's order. It asks the`
            + ` impact on every comparison, not once per node; the count is in the`
            + ` section on what the stage meets.` },
        ] }),
        flow(`The node carries what the cost function said.`),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '20', text: `Step 4. The default of one is the neutral value:`
            + ` every impact equal, so least impact changes nothing.` },
        ] }),
        flow(`${k('CacheBuilder')} takes the function and the two options.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '40-42', text: `Step 2, then step 4. Three neutral defaults: a cost`
            + ` of one, and two flags that are off. An earlier entry file prints`
            + ` what it printed.` },
          { lines: '151-173', text: `Three methods, each returning ${k('this')}, so the calls chain.` },
        ] }),
        flow(`Then the cache. Its marks are computed from the recorded diff against`
          + ` unit nine's stage.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '75-77', text: `Step 3, then step 4: what ${k('wrap')} and`
            + ` ${k('newNode')} read after the constructor has returned.` },
          { lines: '103-106', text: `Step 3. The fields are set before`
            + ` ${k('wrap')} reads them; the order of these four lines matters.` },
          { lines: '297', text: `Step 4. The caller's code, called before the`
            + ` lock, beside the weigher.` },
          { lines: '336', text: `Step 4. An update takes the new cost.` },
          { lines: '364', text: `Step 2. The candidate itself.` },
          { lines: '366-369', text: `Step 6. And everything that would leave with`
            + ` it. Above this, the walk only reads.` },
          { lines: '585', text: `Step 3. The second install site.` },
          { lines: '596-600', text: `Step 3, then step 4. Least impact inside, the guard`
            + ` outside. A run below shows the order does not change who leaves.` },
          { lines: '606-613', text: `Step 5. Own cost plus that of every live`
            + ` dependent, direct or not.` },
        ] }),
        flow(`The entry file of this concern: the cascade, skip, the refusal when`
          + ` nothing may leave, least impact against the rule alone, impact through`
          + ` the graph, and a tie.`),
        fileBench({ stage: S, file: 'DepEvictMain.java', notes: [
          { lines: '15-25', text: `No option: unit nine's behaviour, and the`
            + ` listener's two causes.` },
          { lines: '29-37', text: `${k('skipParents()')}: the coldest entry is a`
            + ` parent and stays.` },
          { lines: '41-53', text: `Four concerns on one product: a byte budget, the`
            + ` graph, the guard and the refusal. The parent is protected and the`
            + ` child is the entry being written, so nobody may leave.` },
          { lines: '57-70', text: `The same four puts into two caches that differ`
            + ` in one builder call.` },
          { lines: '73-81', text: `Step 5's run.` },
          { lines: '84-91', text: `Step 4's tie.` },
        ] }),
        flow(`Run, it prints six lines of keys and one refusal.`),
        run({ stage: S, file: R('depevict.txt'), by: 'DepEvictMain.java' }),
        flow(`${k('Main')} gains a requirement and one line of ledger. Its demo is`
          + ` untouched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '29-30', text: `The requirement, numbered after the earlier`
            + ` ones.` },
          { lines: '60', text: `The ledger: the wrapper, and the stage that added`
            + ` it.` },
        ] }),
        p(`${k('Main')} still builds its cache with ${k('new Cache<>(2)')}, so it is`
          + ` the test of the neutral defaults: with both options off and no cost,`
          + ` the stage prints what stage one printed.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the files this stage did not touch. Eviction that knows the graph`
          + ` reached none of the four eviction rules, not the graph itself, and`
          + ` none of the earlier entry files:`),
        pointedAt(S, [
          'BytesMain.java', 'DependMain.java', 'ExitsMain.java', 'ExpiryMain.java',
          'LoadingMain.java', 'RulesMain.java', 'StoreMain.java', 'ThreadsMain.java',
          'models/Audit.java', 'models/CacheStats.java', 'models/Clock.java',
          'models/DependencyGraph.java', 'models/ExpiryHeap.java', 'models/Load.java',
          'models/ManualClock.java', 'models/NodeList.java',
          'models/RemovalCause.java', 'models/RemovalEvent.java',
          'models/StoreWrite.java', 'repository/MapStore.java',
          'repository/Store.java', 'strategies/ClockPolicy.java',
          'strategies/ExpireAfterAccess.java', 'strategies/ExpireAfterWrite.java',
          'strategies/ExpiryPolicy.java', 'strategies/FifoPolicy.java',
          'strategies/LfuPolicy.java', 'strategies/Loader.java',
          'strategies/LruPolicy.java', 'strategies/Policies.java',
          'strategies/RemovalListener.java', 'strategies/Weigher.java',
          'strategies/WriteBehind.java', 'strategies/WritePolicy.java',
          'strategies/WriteThrough.java',
        ].map(file => ({ file, why: 'as unit nine left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'against', kind: 'result', covers: ['F17', 'V9.04', 'V9.05', 'S2'],
      short: 'Against the budget, the order, the lock, expiry',
      nofig: 'the section is two runs, each line of which is one earlier concern'
        + ' meeting this one; the states they talk about are the ones the stepper'
        + ' above draws',
      question: 'What happens where this stage meets what the cache already had?',
      parts: [
        p(`A concern that is stacked has to hold against everything under it. Seven`
          + ` meetings, one program, on the finished stage:`),
        run({ stage: S, file: R('interactions.txt'),
          by: 'lab/u10/drivers/Interactions.java' }),
        table(['the meeting', 'what was forced', 'what the run shows'], [
          ['dependencies and eviction: nobody may leave',
            `a full budget of ten bytes under skip; the child grows, then a new`
            + ` key that the child alone cannot make room for`,
            `both puts refused; the listener heard`
            + ` ${n('0', S, R('interactions.txt'))}; the same keys, weights and`
            + ` edges before and after; the sheet clean`],
          ['the cascade and the byte budget',
            `nine of ten bytes held by a parent and its two dependents; a put`
            + ` that needs one more byte`,
            `as built, ${n('9', S, R('interactions.txt'))} bytes were freed in`
            + ` three exits to find one. A cascade frees more than was asked. Under`
            + ` skip the same put freed three bytes in one exit`],
          ['least impact and the rule\'s order',
            `${n('20000', S, R('interactions.txt'))} random operations with no`
            + ` cost given, on least recently used and on least frequently used,`
            + ` each beside the same rule with least impact around it`,
            `${k('keys()')} differed after ${n('0', S, R('interactions.txt'))}`
            + ` of them, across ${n('8818', S, R('interactions.txt'))} evictions:`
            + ` equal impacts keep the rule's order, exactly`],
          ['two wrappers, either way round',
            `the lab's Keeps around least impact, and least impact around Keeps,`
            + ` through the same random operations`,
            `the same keys after every operation. Which wrapper is outside does`
            + ` not change who leaves, because they override different methods`],
          ['the cost function and the lock',
            `a cost function that waits for another thread to get an answer from`
            + ` the cache`,
            `the other thread was answered, so the lock was free while the cost`
            + ` function ran`],
          ['skip, against expiry and remove',
            `a protected parent whose time runs out, and one removed by hand`,
            `it left both times and its dependent left with it. Protection is`
            + ` from eviction only`],
          ['the guard and a change of rule',
            `${n('2000', S, R('interactions.txt'))} puts into a cache of four`
            + ` while the rule is changed ${n('20', S, R('interactions.txt'))}`
            + ` times`,
            `a parent that was never read was held after every put, through`
            + ` ${n('1916', S, R('interactions.txt'))} evictions`],
        ]),
        check({
          q: `The fourth line used the lab's Keeps and a cost-only impact function,`
            + ` not the product's own two wrappers. What does it NOT prove?`,
          a: `That the product's pair, the parent guard and least impact with the`
            + ` cache's own impact, commute. ${k('wrap')} is private and builds them`
            + ` in one fixed order, so no program can build the other order to`
            + ` compare. The argument for the product is the same one: one overrides`
            + ` ${k('protects')}, the other ${k('coldFirst')}, and neither reads`
            + ` what the other changes. It is an argument, not a run.` }),
        { part: 'price', title: 'What least impact costs',
          html:
          p(`Least recently used finds its victim by looking at one node. Least`
            + ` impact copies and sorts every node on each eviction, and the sort`
            + ` asks the impact again on every comparison. Counted, with an impact`
            + ` function that only reads the node:`)
          + predict({ id: 'p-cost',
            q: `A full cache of ${g(4096)} entries. One put, one eviction. Roughly`
              + ` how many times is the impact of a node asked for: about four`
              + ` thousand, or many more?`,
            keys: 'more|many|log|tens of thousands|80|90',
            a: `Many more: a sort makes about n times log n comparisons and asks`
              + ` twice per comparison. And in the product each ask walks the`
              + ` entry's dependents.` })
          + run({ stage: S, file: R('cost.txt'), by: 'lab/u10/drivers/Cost.java' })
          + p(`${n('88030', S, R('cost.txt'))} calls for one eviction at the largest`
            + ` size, ${n('21.5', S, R('cost.txt'))} per entry, against`
            + ` ${n('9.6', S, R('cost.txt'))} per entry at the smallest. It grows`
            + ` faster than the cache. This is the soft spot of the stage, and an`
            + ` interviewer who reads ${k('coldFirst()')} will find it.`)
          + check({
            q: `Name two repairs, cheapest first, and say why the stage has`
              + ` neither.`,
            a: `First: compute each impact once into a list of pairs and sort the`
              + ` pairs; the calls drop to one per entry. Second: keep the entries`
              + ` in a heap ordered by impact, updated when a cost or an edge`
              + ` changes; an eviction is then logarithmic, and every`
              + ` ${k('addDependency')} has to re-place a whole chain of parents.`
              + ` The stage has neither because the question was "can the victim be`
              + ` chosen by impact", and a correct sort answers it in ten lines. Say`
              + ` the price, and the first repair, before you are asked.` })
          + say(`Least impact pays on every eviction: it sorts all the candidates,`
            + ` and asks the impact on each comparison. Measured at ${n('4096', S, R('cost.txt'))} entries,`
            + ` ${n('88030', S, R('cost.txt'))} calls for one eviction where least`
            + ` recently used looks at one node.`,
          { from: 'measured', stage: S, run: R('cost.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'sheet', kind: 'result', covers: ['K10', 'F17', 'V9.04'],
      short: 'Hide the parent: the wrong version, and the sheet',
      nofig: 'a wrong version beside the fixed one and the runs of both; the walk it'
        + ' tries to shortcut is drawn above',
      question: 'Why not protect an entry by simply not offering it?',
      parts: [
        { part: 'wrong', title: 'The version that needs no new method',
          html:
          p(`There is a way to write skip that leaves the interface alone, and it`
            + ` is tempting for exactly that reason. The victim walk reads`
            + ` ${k('coldFirst()')}. So leave the parents out of`
            + ` ${k('coldFirst()')}: what is not offered cannot be chosen. Unit six's`
            + ` lab used this trick for a stand-in and said it was one. Here it is`
            + ` as a design:`)
          + fileBench({ stage: S, file: 'lab/u10/wrong/HidesParents.java', notes: [
            { lines: '17-23', text: `A wrapper like the others. It has no graph, so`
              + ` the program that runs it tells it which keys are parents.` },
            { lines: '25-32', text: `The whole idea: a parent is not offered.` },
          ] })
          + predict({ id: 'p-wrong',
            q: `${k('coldFirst()')} has other readers than the victim walk. Name two`
              + ` from earlier units, and say what each now gets wrong.`,
            keys: 'keys|setPolicy|audit|sheet',
            a: `${k('keys()')} lists what ${k('coldFirst()')} offers, so a parent`
              + ` vanishes from it while it is still in the map. ${k('setPolicy')}`
              + ` hands the next rule exactly the nodes ${k('coldFirst()')} lists,`
              + ` so after a change of rule the parent is in the map and in no rule`
              + ` at all. And the sheet's first line compares the two.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u10/drivers/WrongRun.java' })
          + p(`The wrong guard does spare the parent; that part works. But the sheet`
            + ` is broken after ${n('6', S, R('wrong.txt'))} of six operations: the`
            + ` map holds an entry the rule does not. ${k('keys()')} never lists`
            + ` ${k('base')}. And look at the last three lines. After the change of`
            + ` rule, ${k('derived')} is removed, so ${k('base')} is nobody's parent`
            + ` and should be an ordinary entry. It is in no rule, so it can never`
            + ` be evicted: three more puts go by and it is still there, a slot of`
            + ` the cache lost for good. The stage's guard, through the same six`
            + ` operations, keeps the sheet clean and evicts ${k('base')} in its`
            + ` turn.`)
          + check({
            q: `Say in one sentence what the wrong version confused.`,
            a: `"Which entries does the rule hold, in what order" and "which of`
              + ` them may leave" are two questions, and it answered the second by`
              + ` lying about the first. ${k('protects')} exists so that`
              + ` ${k('coldFirst()')} can stay true.` }) },
        { part: 'sheet', title: 'The sheet and the oracle, grown',
          html:
          p(`Two rules join the invariants. ${k('I16')}: under skip, an eviction`
            + ` never takes a dependent with it. If the victim had a dependent, the`
            + ` guard should have passed it over. ${k('I17')}: a cascade leaves no`
            + ` orphan. That one is unit nine's ${k('I15')}, every edge joins two`
            + ` live entries, read after an eviction that took a family; the sheet`
            + ` already checks it after every operation, so the sheet's file did not`
            + ` change:`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '69-84', text: `${k('I15')}, and so ${k('I17')}: a dependent`
              + ` left behind by an eviction would be an edge to a parent that is`
              + ` not in the cache.` },
          ] })
          + p(`${k('I16')} is about what LEFT, which no audit of what remains can`
            + ` show. It needs the events of one operation, so it lives in the`
            + ` oracle, which hears them.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '126-130', text: `The oracle's listener now keeps the events`
              + ` themselves, not only a count per cause.` },
            { lines: '135-138', text: `Every cache has a cost. A third of the seeds`
              + ` run with skip, a third with least impact, a third as built: every`
              + ` earlier rule is checked under each.` },
            { lines: '147', text: `The events of one operation only.` },
            { lines: '259-272', text: `${k('I16')}. A ${k('DEPENDENCY')} exit whose`
              + ` root cause is ${k('EVICTED')} is the cascade that skip`
              + ` forbids. One whose root is an expiry or a remove is allowed.` },
          ] })
          + p(`Six seeds, every rule, every earlier concern still switched on. It`
            + ` made ${n('269044', S, R('oracle.txt'))} operations and`
            + ` ${n('72030', S, R('oracle.txt'))} checks of the sheet:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + check({
            q: `The oracle passed. What does that NOT tell you about ${k('I16')}?`,
            a: `How often it had anything to check. The oracle does not count the`
              + ` evictions under skip that met a parent, so "zero failures" could`
              + ` be zero chances. What shows the guard at work is elsewhere: step`
              + ` 2's run, the meeting above where a never-read parent outlived`
              + ` ${n('1916', S, R('interactions.txt'))} evictions, and the grader`
              + ` below. Say that plainly; a check that may never have fired is not`
              + ` evidence.` })
          + say(`Protecting an entry by leaving it out of the rule's order breaks`
            + ` everything else that reads the order: here the sheet was broken`
            + ` after ${n('6', S, R('wrong.txt'))} of the six operations and an entry`
            + ` nobody depended on could never be evicted. The rule answers`
            + ` protects instead, and its order stays true.`,
          { from: 'measured', stage: S, run: R('wrong.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'names', kind: 'result', covers: ['K10', 'S2'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind it`
          + ` in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Decorator`,
            `${k('PolicyWrapper')} and its two subclasses`,
            `"A wrapper implements the rule's interface and holds a rule. The cache`
            + ` cannot tell a wrapped rule from a plain one, so behaviour is added`
            + ` without touching any rule."`,
            `skip and least impact work around all four rules with two classes; by`
            + ` subclassing each rule it would be eight. No rule file changed`,
            `when the layers must know about each other or their order matters.`
            + ` Then the stack is a hidden protocol, and one class that says the`
            + ` order aloud is clearer`],
          [`Chain of responsibility`,
            `${k('|| inner.protects(node)')} in ${k('ParentGuardPolicy')}; the`
            + ` pass-through in ${k('PolicyWrapper')}`,
            `"Each layer may answer yes; otherwise the question goes to the rule`
            + ` inside. A no is only final at the innermost rule."`,
            `a second protector, the lab's Keeps, was one file and nothing else`
            + ` changed`,
            `when exactly one handler must answer and the others must not see the`
            + ` request. Here every layer may see it`],
          [`Strategy, again`,
            `${k('cost')}, a function the caller hands to ${k('CacheBuilder')}; the`
            + ` ${k('ToLongFunction')} handed to ${k('LeastImpactPolicy')}`,
            `"What an entry costs is the caller's knowledge, and what its loss`
            + ` costs is the cache's. Each is a function handed to the code that`
            + ` needs the number."`,
            `the wrapper was tested in the lab with a cost-only function, without`
            + ` a graph`,
            `if there is one fixed notion of cost; then a field is enough`],
          [`Null object, as a neutral default`,
            `${k('default boolean protects')} returning ${k('false')};`
            + ` ${k('Node.cost = 1')}`,
            `"With no protector there is still an answer: no. With no cost there`
            + ` is still a cost: one. So there is a single code path."`,
            `${n('20000', S, R('interactions.txt'))} operations with least impact`
            + ` on and no cost matched the bare rule, with`
            + ` ${n('0', S, R('interactions.txt'))} differences`,
            `when "nobody answered" must be told apart from "the answer is no"`],
          [`Open/closed principle`,
            `the four rule files against this stage`,
            `"A new opinion about victims is a new wrapper. The rules and the walk`
            + ` are closed to edits for it."`,
            `the ten-minute rep below adds a protector as one new class and one`
            + ` line in ${k('wrap')}`,
            `claimed for the stage as a whole: adding the seam did edit the`
            + ` interface, the cache, the node and ${k('CacheBuilder')}. It is closed from`
            + ` here on`],
          [`Liskov substitution`,
            `${k('Cache.policy')} holding a ${k('PolicyWrapper')}`,
            `"Anywhere a rule is expected, a wrapped rule works: it keeps every`
            + ` promise of the interface."`,
            `${k('setPolicy')} migrates nodes through a guard without knowing it`
            + ` is one`,
            `it is exactly what the wrong version broke: its ${k('coldFirst()')}`
            + ` no longer listed every node the rule holds, and three callers`
            + ` failed`],
          [`Dependency inversion`,
            `${k('LeastImpactPolicy')} takes a function; ${k('wrap')} passes`
            + ` ${k('this::impact')}`,
            `"The strategy depends on a function type, not on the cache. The cache`
            + ` depends on the strategy. No circle."`,
            `${k('strategies/')} imports nothing from ${k('services/')}`,
            `when the helper needs most of the owner's state anyway; then the`
            + ` function grows parameters until it is the owner in disguise`],
          [`Composition over inheritance`,
            `${k('PolicyWrapper.inner')}`,
            `"The guard has a rule; it is not a kind of least recently used."`,
            `the rule inside can be swapped at run time and the guard stays`,
            `for the wrappers themselves the stage does use inheritance, one level,`
            + ` to share the pass-throughs. That is a small, closed hierarchy; a`
            + ` deep one would be the mistake`],
        ]),
        p(`One principle the stage bends, said again because it will be asked:`
          + ` interface segregation. ${k('protects')} sits on the interface of every`
          + ` rule and most never override it. And three names an interviewer may`
          + ` offer that this code does NOT have. Proxy: a wrapper here adds an`
          + ` opinion; it does not stand in for a rule that is remote, lazy or`
          + ` guarded. Template method: ${k('PolicyWrapper')} is abstract, but it`
          + ` has no fixed sequence of steps with holes for a subclass to fill; it`
          + ` has five independent pass-throughs. Composite: a wrapper holds one`
          + ` rule, not a collection of them.`),
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'rebuild', kind: 'practice', covers: ['K10', 'V9.04', 'V9.05', 'F17', 'S2'],
      short: 'Rebuild it, then pin a key',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you teach your own cache\'s eviction about the graph, and add a second protection?',
      parts: [
        ladder([
          { name: 'Read', text: ' the six steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of the walk and of wrap that carry'
            + ' the unit.' },
          { name: 'Cold', text: ' the stage from unit nine\'s; then pinning in ten'
            + ' minutes.' },
        ]),
        p(`First the lines that carry the unit. In the walk, three are blank: the`
          + ` two questions this stage added.`),
        completion({ stage: S, file: 'services/Cache.java', from: 358, to: 378,
          blank: [364, 366, 367],
          hint: 'Ask the rule about the candidate, then about everything that'
            + ' would leave with it.' }),
        flow(`And in the two private methods, four: which wrapper, around what,`
          + ` handed what; and the two lines that add up an impact.`),
        completion({ stage: S, file: 'services/Cache.java', from: 592, to: 613,
          blank: [597, 598, 607, 610],
          hint: 'Each wrapper goes around the rule so far. The impact starts from'
            + ' the node itself.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit nine's stage, not from an empty folder:`
          + ` copy ${k('prep/code/stages/stage-09-depend')} (its ${k('models/')},`
          + ` ${k('services/')}, ${k('strategies/')}, ${k('repository/')} and`
          + ` ${k('Main.java')}) into ${k('prep/drills/u10')} and grow it. The path`
          + ` is the one you read:`),
        steps([
          `${k('EvictionPolicy.protects')}, a default that says no. Say why a`
            + ` default.`,
          `The walk asks it about the candidate. Run unit nine's entry file: it`
            + ` must print what it printed.`,
          `${k('PolicyWrapper')}: five pass-throughs. You know now that there will`
            + ` be two wrappers, so write the base class first.`,
          `${k('ParentGuardPolicy')}: one override. ${k('skipParents()')} on`
            + ` ${k('CacheBuilder')}; the field in the cache.`,
          `${k('wrap(rule)')}, called from the constructor and from`
            + ` ${k('setPolicy')}. Say aloud which two places.`,
          `${k('Node.cost')}; ${k('cost(fn)')} on ${k('CacheBuilder')}; one line in`
            + ` ${k('newNode')} and one in the update. Say why before the lock.`,
          `${k('impact(node)')} in the cache. Say its cost before typing it.`,
          `${k('LeastImpactPolicy')}, handed a function. ${k('leastImpact()')}`
            + ` on ${k('CacheBuilder')}; the second line of ${k('wrap')}.`,
          `The family test in the walk. Say what it is for, since no option of`
            + ` this stage can make it fire.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u10/drill/grade.sh',
          prompt: `Starting from a copy of unit nine's stage in`
            + ` ${k('prep/drills/u10')}: make the eviction able to spare an entry`
            + ` others are computed from, and able to choose the victim that costs`
            + ` least to lose, around any rule. No notes, no page.`,
          print: [
            'You have the cache of unit nine: entries can be computed from'
              + ' entries; when one leaves, its dependents leave with it.',
            'CacheBuilder.skipParents(): an entry that live entries are computed'
              + ' from is never evicted. Its dependents are ordinary entries.',
            'It is protected from eviction only: it still expires and can be'
              + ' removed, and its dependents go with it.',
            'If nobody may leave, the put is refused and changes nothing: no'
              + ' entry leaves, no listener is told, stats().rejected counts it.',
            'CacheBuilder.cost(fn) takes a function from a key and a value to a'
              + ' long: what the entry costs to compute again. Default 1.',
            'CacheBuilder.leastImpact(): the victim is the entry whose loss costs'
              + ' least: its own cost plus that of everything computed from it.',
            'Equal impacts: the chosen rule\'s order decides. An update takes'
              + ' the new value\'s cost.',
            'Both options work around any rule, together, and outlive'
              + ' setPolicy. With neither, nothing changes.',
            'The cost function is the caller\'s code: it never runs under the'
              + ' lock.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-10-depevict')}. It reads your folder`
          + ` through ${k('CacheBuilder')}, ${k('put')}, ${k('get')}, ${k('peek')},`
          + ` ${k('keys')}, ${k('remove')}, ${k('addDependency')},`
          + ` ${k('setPolicy')}, ${k('stats')} and what the listener hears. It never`
          + ` looks at how you wrapped the rule. This is what it prints for the`
          + ` finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u10/drill/grade.sh' }),
        p(`It cannot see WHERE your cost function runs; one called under the lock`
          + ` passes it. And it cannot see whether you wrote a wrapper at all: a`
          + ` cache with both tests written straight into the walk passes all`
          + ` ${n('13', S, R('grade-reference.txt'))} checks. The next ten minutes`
          + ` are where that version starts to hurt.`),
        { part: 'absorb', title: 'Ten minutes: pin a key',
          html:
          p(`The round's version of this unit is one sentence, late, with the clock`
            + ` running: "I also want to mark some keys so they are never evicted".`
            + ` That is pinning: a protection the caller switches on and`
            + ` off per key. It is a second protector beside the parent guard, and`
            + ` it brings the state this stage kept meeting: every key protected.`
            + ` Do it on your rebuilt stage, or on a copy of this stage's files.`
            + ` The earlier prep built pinning on a cache with no graph:`
            + ` ${c3('u07', 'refusal', 'refusing a put, and pinned keys')}; and its`
            + ` own cache with dependencies is at`
            + ` ${c3('u34', 'lease', 'entries that depend on entries, dropped on a change')}.`)
          + say(`A cache that keeps dependencies between its entries is asked for`
            + ` in two of the newer question-bank prompts, one from Microsoft and`
            + ` one from Kotak.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 10, stage: S, grader: 'lab/u10/drill/absorb.sh',
            prompt: `Add ${k('pin(key)')} and ${k('unpin(key)')} to the cache in`
              + ` ${k('prep/drills/u10')}. Say aloud, before you type, which one`
              + ` existing method gets one new line, and which lines of the walk`
              + ` you will not touch.`,
            print: [
              'cache.pin(key) protects a live entry from eviction; it returns'
                + ' false if the key is not there. cache.unpin(key) undoes it.',
              'A pinned entry can still be written, removed, and still expires.',
              'A pinned entry that is computed from another keeps that other'
                + ' entry from being evicted too.',
              'It works beside skipParents(), around any rule, and outlives'
                + ' setPolicy.',
              'If every entry is pinned, a put of a new key is refused and'
                + ' changes nothing.',
              'It is one more operation on a cache other threads are using.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it stands,`
            + ` with no such method in it. The last line is the lab's own: it`
            + ` records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u10/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab and`
            + ` not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u10/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: did you touch ${k('selectVictims')}? And what`
              + ` did you do about the cache where every key is pinned?`,
            a: `You should not have touched the walk, and you should have done`
              + ` nothing about the full cache. A flag on the node; a wrapper of`
              + ` one override that answers "pinned, or whatever the rule inside`
              + ` says"; one more line in ${k('wrap')}; and ${k('pin')} and`
              + ` ${k('unpin')}, which find the node under the lock and set the`
              + ` flag. Check seven is step 6's family test doing the job it was`
              + ` written for. Check four is unit six's refusal: every key`
              + ` protected is answered by code that was already there. The`
              + ` reference answer puts the pinning wrapper on every cache; a later`
              + ` unit makes it an option of ${k('CacheBuilder')}.` }) },
      ],
    },
  ],

  card: {
    one: 'The victim walk asks the rule protects(node), about each candidate and about'
      + ' everything that would leave with it. A rule around a rule adds an opinion to'
      + ' any rule: skip protects an entry with live dependents; least impact offers'
      + ' the cheapest loss first.',
    say: '"Eviction asks the rule, and a wrapper answers: the guard says a parent may'
      + ' not leave, least impact sorts the candidates by what their loss would cost,'
      + ' own cost plus dependents. The cache dresses the chosen rule in one place,'
      + ' wrap, so it survives setPolicy. If nobody may leave, the put is refused and'
      + ' nothing changes."',
    carries: 'Decide, then mutate: a new reason to pass a victim over joined the'
      + ' decide block and needed no code for the refusal. And the caller\'s function'
      + ' runs before the lock, as the weigher does.',
    reverses: 'Until now coldFirst() alone chose the victim. Now the rule can also'
      + ' say no to one, and the order itself can be re-sorted by a layer around the'
      + ' rule.',
  },
};
