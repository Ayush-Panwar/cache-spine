'use strict';
// Unit 1: the core, from a blank file. The learner has met LRU in depth already, so
// this page spends itself on the SHAPE of the core: why it is cut where it is cut, and
// what each cut is for in the stages that follow. Then the rebuild, on the clock.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, diffBench, run,
  stepper, predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-01-core';
const DEMO = 'lab/u01/runs/demo.txt';
const ORACLE = 'lab/u01/runs/oracle.txt';
const COMPILE = 'lab/u01/runs/compile.txt';
const GRADER = 'lab/u01/runs/grader-selftest.txt';
const BY_TRACE = 'lab/u01/drivers/Trace.java';
const BY_SELFTEST = 'lab/u01/drill/selftest.sh';
const WRONG = 'lab/u01/wrong/services/Cache.java';

// ---------------------------------------------------------------- the drawings

const figShape = figure({
  caption: 'Four types. The cache holds the index and asks a rule. The rule keeps the'
    + ' order and is told of every change. The entry is shared: the index points at'
    + ' it, and the rule links it into its order.',
  svg: `<svg viewBox="0 0 1000 350" role="img" aria-label="A diagram of four types.
 Top left, a solid box labelled Cache: it holds the index and the capacity. Top right,
 a dashed box labelled EvictionPolicy, an interface: it is told onInsert, onRead,
 onWrite and onRemove, and it is asked coldFirst. An arrow runs from Cache to
 EvictionPolicy. Bottom right, a solid box labelled LruPolicy, which implements
 EvictionPolicy. Bottom left, a solid box labelled Entry, holding key, value, prev
 and next. The Cache index points at Entry, and LruPolicy links Entry into a ring.">
<defs><marker id="u1a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7"
 markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>
<g font-family="IBM Plex Sans, sans-serif" font-size="13" fill="currentColor">

<rect x="40" y="30" width="320" height="112" rx="7" fill="none" stroke="currentColor"
 stroke-width="2"/>
<text x="56" y="54" font-family="IBM Plex Mono, monospace">services/Cache</text>
<text x="56" y="76" font-size="12" opacity="0.8">the index: a hash map, key to Entry</text>
<text x="56" y="96" font-size="12" opacity="0.8">the capacity</text>
<text x="56" y="116" font-size="12" opacity="0.8">get, put: decide, then mutate</text>
<text x="56" y="134" font-size="12" opacity="0.8">leave(): the one way out</text>

<rect x="620" y="30" width="340" height="112" rx="7" fill="none"
 style="stroke: var(--hot)" stroke-width="2" stroke-dasharray="5 4"/>
<text x="636" y="54" font-family="IBM Plex Mono, monospace"
 style="fill: var(--hot)">strategies/EvictionPolicy</text>
<text x="636" y="76" font-size="12" opacity="0.8">interface: the seam</text>
<text x="636" y="98" font-size="12" style="fill: var(--hot)">told: onInsert onRead
 onWrite onRemove</text>
<text x="636" y="120" font-size="12" style="fill: var(--hot)">asked: coldFirst()</text>

<line x1="360" y1="74" x2="620" y2="74" stroke="currentColor" marker-end="url(#u1a)"/>
<text x="420" y="66" font-size="12" opacity="0.8">holds one; tells it, asks it</text>

<line x1="790" y1="232" x2="790" y2="148" stroke="currentColor" stroke-dasharray="5 4"
 marker-end="url(#u1a)"/>
<text x="802" y="196" font-size="12" opacity="0.8">implements</text>

<rect x="620" y="232" width="340" height="70" rx="7" fill="none"
 style="stroke: var(--ok)" stroke-width="2"/>
<text x="636" y="256" font-family="IBM Plex Mono, monospace"
 style="fill: var(--ok)">strategies/LruPolicy</text>
<text x="636" y="278" font-size="12" opacity="0.8">a ring of entries through one
 sentinel</text>

<rect x="40" y="232" width="320" height="70" rx="7" fill="none" stroke="currentColor"
 stroke-width="2"/>
<text x="56" y="256" font-family="IBM Plex Mono, monospace">models/Entry</text>
<text x="56" y="278" font-size="12" opacity="0.8">key, value, and two links: prev,
 next</text>

<line x1="200" y1="142" x2="200" y2="232" stroke="currentColor"
 marker-end="url(#u1a)"/>
<text x="212" y="192" font-size="12" opacity="0.8">the index points at it</text>

<line x1="620" y1="267" x2="360" y2="267" stroke="currentColor"
 marker-end="url(#u1a)"/>
<text x="408" y="259" font-size="12" opacity="0.8">the rule links it</text>

<text x="40" y="334" font-size="12" opacity="0.8">A fifth type, models/Audit, is a
 read-only copy of both halves. Tests read it. It is not drawn.</text>
</g></svg>`,
});

const figPut = figure({
  caption: 'One put, left to right. Everything left of the dashed line only reads.'
    + ' A put that is refused stops on the left, so it leaves the cache as it was.',
  svg: `<svg viewBox="0 0 1000 250" role="img" aria-label="A put drawn as five boxes
 in a row. First: refuse a null key or value. Second: look the key up in the index.
 If the key is held, a branch goes down to a box that says update the value, tell
 the rule onWrite, and return. Otherwise third: decide, which counts the room needed
 and collects that many victims coldest first. Then a dashed vertical line. To its
 right, fourth: the victims leave, each through the one way out. Fifth: the new entry
 is stored and the rule is told onInsert.">
<defs><marker id="u1b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7"
 markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>
<g font-family="IBM Plex Sans, sans-serif" font-size="12" fill="currentColor">

<rect x="20" y="40" width="150" height="64" rx="7" fill="none" stroke="currentColor"/>
<text x="32" y="64">refuse a null key</text>
<text x="32" y="82">or a null value</text>

<line x1="170" y1="72" x2="200" y2="72" stroke="currentColor" marker-end="url(#u1b)"/>
<rect x="200" y="40" width="150" height="64" rx="7" fill="none" stroke="currentColor"/>
<text x="212" y="64">look the key up</text>
<text x="212" y="82">in the index</text>

<line x1="350" y1="72" x2="380" y2="72" stroke="currentColor" marker-end="url(#u1b)"/>
<rect x="380" y="40" width="200" height="64" rx="7" fill="none"
 style="stroke: var(--cold)" stroke-width="2"/>
<text x="392" y="60" style="fill: var(--cold)">DECIDE</text>
<text x="392" y="78">room needed; that many</text>
<text x="392" y="94">victims, coldest first</text>

<line x1="600" y1="20" x2="600" y2="180" style="stroke: var(--hot)"
 stroke-dasharray="6 5"/>
<text x="470" y="16" font-size="11" opacity="0.8">nothing has changed yet</text>
<text x="612" y="16" font-size="11" style="fill: var(--hot)">from here it changes</text>

<line x1="580" y1="72" x2="622" y2="72" stroke="currentColor" marker-end="url(#u1b)"/>
<rect x="622" y="40" width="170" height="64" rx="7" fill="none"
 style="stroke: var(--hot)" stroke-width="2"/>
<text x="634" y="60" style="fill: var(--hot)">MUTATE</text>
<text x="634" y="78">each victim leaves,</text>
<text x="634" y="94">through leave()</text>

<line x1="792" y1="72" x2="822" y2="72" stroke="currentColor" marker-end="url(#u1b)"/>
<rect x="822" y="40" width="160" height="64" rx="7" fill="none"
 style="stroke: var(--hot)" stroke-width="2"/>
<text x="834" y="64">store the new entry;</text>
<text x="834" y="82">tell the rule onInsert</text>

<line x1="275" y1="104" x2="275" y2="150" stroke="currentColor"
 marker-end="url(#u1b)"/>
<text x="286" y="132" font-size="11" opacity="0.8">the key is held</text>
<rect x="200" y="150" width="270" height="64" rx="7" fill="none"
 stroke="currentColor" stroke-dasharray="4 4"/>
<text x="212" y="174">set the value, tell the rule onWrite,</text>
<text x="212" y="192">return. No room is needed.</text>

<text x="20" y="240" font-size="12" opacity="0.8">The wrong version on this page
 moves the MUTATE box to before the look-up.</text>
</g></svg>`,
});

// ---------------------------------------------------------------- 1. the shape

const shape = {
  id: 'shape',
  short: 'The shape, and what it is for',
  kind: 'mechanism',
  covers: ['K01', 'V1.01', 'V6.01', 'S6', 'S8'],
  question: 'What do you type first, and why is it cut this way?',
  parts: [

    { part: 'words', html:
      p('A', t('cache'), 'keeps a bounded set of answers in memory. Its bound is its',
        t('capacity') + ': here, a count of entries. When it is full and a new key'
        + ' arrives, one entry has to go, and that is an', t('eviction') + '. A read'
        + ' that finds its key is a', t('hit') + '. A read that does not is a',
        t('miss') + '.')
      + p('You have built all of this before, one idea at a time:',
        c3('u01', 'what', 'what the thing is') + ',',
        c3('u01', 'recency', 'why least-recently-used needs a map and a list') + ',',
        c3('u03', 'shapes', 'the shapes that look right and are not') + ',',
        c3('u03', 'sentinels', 'why a dummy element removes the special cases') + ',',
        c3('u04', 'library', 'the five-line library answer') + ', and',
        c3('u05', 'seam', 'the rule moved out behind an interface') + '.',
        'This page does not teach them again. Follow a link when one feels thin.')
      + p('What you have not done is put them together from a blank file, on a'
        + ' clock, in a shape that will take a dozen more demands without a'
        + ' rewrite. That is this page. It has one job: by the end you can type'
        + ' this core in forty minutes and say why each cut is where it is.') },

    { part: 'names', title: 'Which pieces are there, and who owns what?', html:
      p('Four small types, plus one for tests. Learn who owns what before you read'
        + ' any code. Every later stage leans on this split.')
      + figShape
      + ul([
        k('Entry') + ': one key and its value. It is also the ' + t('node')
          + ' of the list: the object that carries the two links. One object per'
          + ' key, shared by both halves.',
        k('EvictionPolicy') + ': the ' + t('policy') + ', which this page also'
          + ' calls the rule. It keeps the order. It is told of four events and it'
          + ' is asked one question. It sits behind an interface, and that point is'
          + ' the ' + t('seam') + ': a place where the cache asks instead of'
          + ' deciding.',
        k('LruPolicy') + ': one rule. It orders entries by ' + t('recency')
          + ', which means how long ago each was last used. It keeps them in a ring'
          + ' through one ' + t('sentinel') + ', a dummy node that is always there,'
          + ' so no link is ever null.',
        k('Cache') + ': the index, the capacity, and the two operations. It never'
          + ' looks at the order. It tells the rule what happened and asks who could'
          + ' leave.',
        k('Audit') + ': a read-only copy of both halves. Only tests call it.',
      ]) },

    { part: 'next', title: 'What will this core be asked to take?', html:
      p('An interviewer does not stop at a working core. Each row below is a demand'
        + ' that a later page builds onto this same code. Read the last column as the'
        + ' reason for a line you are about to type.')
      + table(['the next demand', 'where it will plug in', 'what today’s core'
        + ' already has for it'], [
        ['a different rule, or the rule changed while it runs',
          'a new class behind ' + k('EvictionPolicy'),
          'the cache never touches the order, so it does not change'],
        ['entries that expire',
          'the decide step of ' + k('put') + ' and the top of ' + k('get'),
          'a place where victims are chosen before anything moves'],
        ['many threads',
          'one lock inside ' + k('Cache'),
          'all state is behind two methods of one class'],
        ['every exit reported, with a cause',
          k('leave()'),
          'one private method that every exit already goes through'],
        ['a budget in bytes, not a count',
          'the line that computes ' + k('need'),
          'a loop that can take several victims, not just one'],
        ['keys that must not be evicted',
          'the walk over ' + k('coldFirst()'),
          'candidates in order, so one can be skipped; and a refusal when none'
            + ' is left'],
      ])
      + p('These are where this preparation intends each demand to land. Each later'
        + ' page prints its own measured diff, so you will see whether the claim'
        + ' held.') },

    { part: 'predict1', html:
      predict({ id: 'pr-candidates',
        q: 'The usual seam has a method that returns one victim. This one returns'
          + ' the candidates, coldest first. Name one later demand from the table'
          + ' that a single victim could not serve.',
        a: 'A byte budget needs several victims for one put. A protected key means'
          + ' the first choice may be refused and the cache needs the next one.'
          + ' Either way the cache has to see more than one candidate before it'
          + ' touches anything. With a single victim it would have to evict, ask'
          + ' again, evict, and only then find out the put cannot be done.',
        keys: 'byte|budget|several|protected|pinned|skip|more than one|expire' }) },

    { part: 'code', title: 'The six files, in the order you type them', html:
      p('Leaf files first, the entry file last. Each compiles on its own once the'
        + ' ones above it exist. The notes beside the lines say what the line is'
        + ' for, now or later.')
      + fileBench({ stage: S, file: 'models/Entry.java', run: COMPILE, notes: [
        { lines: '5-6', text: 'The key never changes. The value can: an update'
          + ' writes it in place.' },
        { lines: '8-9', text: 'The links live in the entry. So a hit costs one map'
          + ' lookup and no second object. The price: these two fields are public,'
          + ' and only a comment says who may touch them.' },
      ] })
      + flow('That is the only state per key. Next, what a test is allowed to see.')
      + fileBench({ stage: S, file: 'models/Audit.java', run: COMPILE, notes: [
        { lines: '9-10', text: 'Both halves, side by side: the keys the index holds,'
          + ' and the keys the rule orders. A test compares them. A record gives'
          + ' you the constructor and the three readers for free.' },
      ] })
      + flow('Now the seam itself. Type this before any rule and before the cache:'
        + ' both of them are written against it.')
      + fileBench({ stage: S, file: 'strategies/EvictionPolicy.java', run: COMPILE,
        notes: [
          { lines: '12-22', text: 'Four events. A read and a write are told apart'
            + ' because some rules care: one that counts uses may count a write'
            + ' differently. For LRU they do the same thing.' },
          { lines: '24-28', text: 'The one question. It returns an iterator, not a'
            + ' victim, and asking changes nothing. The cache walks as far as it'
            + ' needs and may take none.' },
        ] })
      + flow('One rule that fits the seam. This is the list you know, bent into a'
        + ' ring so one sentinel does the work of two.')
      + fileBench({ stage: S, file: 'strategies/LruPolicy.java', run: COMPILE,
        notes: [
          { lines: '12-17', text: 'An empty ring is the sentinel pointing at itself.'
            + ' ' + k('ring.next') + ' is always the coldest entry, '
            + k('ring.prev') + ' the hottest.' },
          { lines: '19-25', text: 'Say it before you type it: every event is '
            + k('O(1)') + ', a handful of link writes. A read and a write both move'
            + ' the entry to the hot end.' },
          { lines: '27-40', text: 'The walk starts at the cold end and stops at the'
            + ' sentinel. It reads links and writes none.' },
          { lines: '47-60', text: 'Four link writes in, two out. No null checks,'
            + ' because the sentinel is always a neighbour. Clearing the links on'
            + ' the way out makes a double removal fail loudly.' },
        ] })
      + flow('Now the class that owns the index and the capacity, and asks the rule'
        + ' for everything else.')
      + fileBench({ stage: S, file: 'services/Cache.java', run: COMPILE, notes: [
        { lines: '16-18', text: 'The whole state. The index maps a key to its entry,'
          + ' so the rule can be handed the entry itself and never searches.' },
        { lines: '24-30', text: 'A capacity below one is refused here, once. A cache'
          + ' that can hold nothing has no sensible put.' },
        { lines: '32-39', text: 'Say it first: ' + k('O(1)') + ', one lookup and one'
          + ' event. A miss tells the rule nothing: there is no entry to tell it'
          + ' about.' },
        { lines: '41-51', text: 'Refuse first, then look. A held key is an update:'
          + ' it needs no room, so it returns before any victim is thought of.' },
        { lines: '53-62', text: 'Decide. Count the room needed, then collect that'
          + ' many candidates. Nothing has changed yet, so the refusal here leaves'
          + ' the cache as it was.' },
        { lines: '64-70', text: 'Mutate. Victims go out through one method. Then the'
          + ' entry is stored in the index and the rule is told, together.' },
        { lines: '81-88', text: 'For tests only, and it says so: this one is '
          + k('O(n)') + '. It copies; the caller cannot reach live state.' },
        { lines: '90-94', text: 'The one way out. Both halves lose the entry in the'
          + ' same two lines, so no exit can forget one of them.' },
      ] })
      + flow('Last, the entry file. It opens with the contract and the ledger, and'
        + ' its demo is a check of each numbered requirement.')
      + fileBench({ stage: S, file: 'Main.java', run: COMPILE, notes: [
        { lines: '9-18', text: 'The requirements, numbered. Each demo line below'
          + ' names the ones it shows.' },
        { lines: '20-21', text: 'What is left out, said in one line. Each item is a'
          + ' later stage on this same code.' },
        { lines: '23-29', text: 'One line per class, by folder. When a later stage'
          + ' adds a class, its line here says which stage.' },
        { lines: '36-66', text: 'The demo compares what the cache did with what the'
          + ' requirement says, and counts. Nothing is printed that was not'
          + ' computed.' },
      ] }) },

    { part: 'run', title: 'Does it do what the contract says?', html:
      p('The entry file, run. Read the left column: every line is a requirement'
        + ' number and what the cache actually returned.')
      + run({ stage: S, file: DEMO, by: 'Main.java',
        caption: 'each numbered requirement, checked by the program itself' })
      + decisions({
        title: 'What this code decided, and where you can see it',
        rows: [
          ['What does a miss return?', k('null') + ', and ' + k('null')
            + ' can never be a stored value',
            'the line ' + k('get(2) is now a miss')],
          ['What happens to a null key or value?', 'refused before anything is'
            + ' touched', 'the three lines after ' + k('a null value is refused')],
          ['What does capacity zero do?', 'the constructor refuses it',
            'the line ' + k('capacity 0 is refused')],
          ['Does an update count as a use?', 'yes: it moves to the hot end',
            'the line ' + k('put(3) again is an update')],
          ['Does an update on a full cache evict?', 'no: it needs no room',
            'the line ' + k('size stays at capacity')],
        ],
        where: 'How you would get these decisions from an interviewer is part of'
          + ' the round itself. That is taught once, in '
          + c3('u10', 'open', 'the round performed end to end') + '.',
      }) },

    { part: 'predict2', html:
      predict({ id: 'pr-miss',
        q: 'A get arrives for a key the cache does not hold. Which of the four'
          + ' events is the rule told, and what would go wrong if it were told one?',
        a: 'None. There is no entry, so there is nothing to hand the rule. If the'
          + ' cache made one up and told the rule, the rule would order a key the'
          + ' index does not hold. The two halves would disagree from then on.',
        keys: 'none|nothing|no event|not told|neither' })
      + predict({ id: 'pr-links',
        q: 'The links sit in <code>Entry</code>, not in a node class private to the'
          + ' rule. What does a hit cost because of that, in lookups and in new'
          + ' objects?',
        a: 'One lookup and no new object. The index hands back the entry and the'
          + ' rule relinks that same object. With a private node class the rule'
          + ' would need its own map from key to node: a second lookup on every'
          + ' hit, and a second object per key.',
        keys: 'one|single|no new|zero|none' }) },

    { part: 'memory', title: 'What does one entry cost in memory?', html:
      p('Per key there is one', k('Entry') + ': four references (key, value, two'
        + ' links) and the object header. Then the slot the hash map keeps for it.'
        + ' The rule adds one sentinel in total and nothing per key. This is a count'
        + ' of fields read from the code above. It is not a measurement in bytes:'
        + ' no program on this page weighed anything.')
      + p('Each later concern that adds a field per entry will say so on its own'
        + ' page, so you can answer the memory question for the whole stack.') },

    { part: 'not', title: 'Is the seam free?', html:
      p('No. It cost three things, and you should be able to name them.')
      + ul([
        'Two public mutable fields on ' + k('Entry') + '. Nothing stops other code'
          + ' from writing them. A private node class would, at the price of a'
          + ' second map.',
        'One sentence that the compiler cannot check: the index and the rule hold'
          + ' the same keys. The last section turns that sentence into a test.',
        'An iterator where a single call would have done today. With only LRU and a'
          + ' count, ' + k('need') + ' is never more than one.',
      ])
      + p('And it is not a plugin system. There is no registry and no lookup by'
        + ' name. A rule is passed to the constructor, and that is all.')
      + p('Said another way: the cache is a table that knows nothing about time,'
        + ' and the rule is a queue that knows nothing about values. The entry is'
        + ' the one object both of them hold.') },

    say('The cache keeps the index and the capacity and asks a rule who could'
      + ' leave. The rule is told of every insert, read, write and removal, and it'
      + ' hands back candidates coldest first. Get and put are both <code>O(1)</code>:'
      + ' one map lookup and a few link writes.', { from: 'kit practice' }),

    { part: 'checks', html:
      check({ q: 'Someone says the cache should call <code>coldFirst()</code> and'
        + ' remove from the iterator directly, to save the list of victims. Why not?',
        a: 'Because that mutates while deciding. If the walk runs out before'
          + ' enough room is found, some entries are already gone and the put still'
          + ' fails. Collect first, check the count, then let them leave. It also'
          + ' keeps the rule free of any remove-through-iterator code.' })
      + check({ q: 'Why is <code>leave()</code> its own method when it is two lines'
        + ' and has one caller?',
        a: 'Because it will not have one caller for long. Expiry, an explicit'
          + ' remove and a clear all make entries leave. If each wrote its own two'
          + ' lines, one of them would forget the rule one day. One method means'
          + ' one place that can be wrong.' }) },
  ],
};

// ---------------------------------------------------------------- 2. decide, then mutate

const decide = {
  id: 'decide',
  short: 'Decide, then mutate',
  kind: 'mechanism',
  covers: ['S4', 'S7'],
  question: 'Why does put decide everything before it changes anything?',
  parts: [

    { part: 'order', title: 'Two halves of one method', html:
      p('Every', k('put'), 'has two kinds of line. Some only read: is the key'
        + ' null, is it held, how much room is needed, who could go. Some change'
        + ' things: an entry leaves, an entry arrives. The habit this whole'
        + ' preparation rests on is to finish every reading line before the first'
        + ' changing one.')
      + figPut
      + p('It sounds like tidiness. It is not. It is what makes a refused put'
        + ' harmless, and later it is what keeps a byte budget true.',
        'The earlier build got this wrong once, in',
        c3('u05', 'invariant', 'the cache whose two halves drift apart') + ',',
        'and the damage showed only many operations later.') },

    { part: 'case', title: 'One update on a full cache', html:
      p('Capacity', g('3') + '. Keys', k('1'), k('2'), k('3'), 'go in, then',
        k('get(1)') + '. Coldest first, the order is now', k('[2, 3, 1]') + '. Then',
        k('put(3, C2)'), 'arrives. Key', k('3'), 'is already held.')
      + steps([
        'The right cache looks first. It finds ' + k('3') + '. An update needs no'
          + ' room. It sets the value, moves ' + k('3') + ' to the hot end, and'
          + ' returns. Order: ' + k('[2, 1, 3]') + '. Size ' + g('3') + '.',
        'The wrong cache checks the size first. It is full, so it evicts the'
          + ' coldest key, ' + k('2') + '. Only then does it look, and find '
          + k('3') + ' was there all along. Order: ' + k('[1, 3]') + '. Size '
          + g('2') + '.',
        'Key ' + k('2') + ' was thrown out to make room that nobody needed.',
      ])
      + p('Step through both below. Answer each question before you step past'
        + ' it.')
      + stepper({ id: 'two-puts',
        caption: 'The same seven operations on two caches. They agree for four'
          + ' steps.',
        tracks: [
          { label: 'decides first', stage: S, rec: 'lab/u01/runs/decides.json',
            by: BY_TRACE },
          { label: 'makes room first', stage: S, rec: 'lab/u01/runs/evictfirst.json',
            by: BY_TRACE },
        ],
        predicts: {
          4: { about: 'put(3, C2)',
            q: 'The cache is full and key <code>3</code> is already held. On each'
              + ' track, does any key leave?',
            a: 'On the first track nothing leaves: an update needs no room. On the'
              + ' second, key <code>2</code> leaves, because that cache evicts'
              + ' before it looks.',
            keys: 'nothing|none|no|2|second' },
          5: { about: 'get(2)',
            q: 'What does this return on each track?',
            a: 'B on the first. A miss on the second: the key was evicted one step'
              + ' ago for no reason. This is the first answer a caller could'
              + ' notice.',
            keys: 'miss|null|B' },
          6: { about: 'put(4, D)',
            q: 'On the first track the cache is full. Which key leaves, and why'
              + ' is it not <code>2</code>?',
            a: 'Key <code>1</code>. The get one step ago made <code>2</code> the'
              + ' hottest, so coldest first is 1, 3, 2. On the second track nothing'
              + ' leaves at all: that cache has a free slot it should not have.',
            keys: '1|one' },
        } }) },

    { part: 'diff', title: 'Where exactly do the two differ?', html:
      p('The two methods, side by side. The lines are nearly the same lines. What'
        + ' differs is which come first.')
      + diffBench({
        broken: { stage: S, file: WRONG, from: 41, to: 61,
          label: 'makes room, then looks' },
        fixed: { stage: S, file: 'services/Cache.java', from: 41, to: 71,
          label: 'looks, decides, then mutates' },
      })
      + p('The wrong one is shorter and reads well. It is what most people type'
        + ' under time: "full? evict" feels like the first thing to settle. And it'
        + ' passes the obvious test, because a new key into a full cache behaves'
        + ' the same in both.') },

    { part: 'caught', title: 'Would a test have caught it?', html:
      p('Only a test that names this edge. Below is the grader for this page, run'
        + ' on the wrong version. Seven named edges pass before one does not.')
      + run({ stage: S, file: GRADER, by: BY_SELFTEST, from: 23, to: 35,
        caption: 'the grader on the cache that makes room first' })
      + p('Note what did not catch it. Both halves of the wrong cache agree after'
        + ' every step, and it never goes over capacity. It is consistent and'
        + ' wrong. Only comparing its answers with what LRU should give shows the'
        + ' fault.') },

    { part: 'edges', title: 'Which edges get asked for by name?', html:
      p('Each of these is one line of the grader, and each is a decision taken'
        + ' before anything changes.')
      + table(['the edge', 'what the core does', 'why that way'], [
        ['a null key', 'refused, on ' + k('get') + ' and on ' + k('put'),
          'a hash map would accept it, and then nothing could tell it from a bug'],
        ['a null value', 'refused; the cache is unchanged',
          k('null') + ' is how ' + k('get') + ' says miss, so it cannot also be a'
            + ' value'],
        ['capacity zero or less', 'refused by the constructor',
          'a put could never succeed'],
        ['capacity one', 'each new key evicts the last',
          'the ring with one entry is the case that breaks hand-rolled lists'],
        ['the same key twice', 'one entry, the new value',
          'an update is not an insert'],
        ['an update when full', 'nothing leaves', 'it needs no room'],
      ])
      + p('The longer list of edges, and how to find them, is in',
        c3('u02', 'edges', 'the edges that decide the round') + '.') },

    { part: 'limits', title: 'What has this page not shown?', html:
      p('One branch of', k('put'), 'never ran: the refusal when the walk finds too'
        + ' few victims. With LRU and a count it cannot fire. A full cache always'
        + ' has a coldest entry. The branch is there for the day a rule may say'
        + ' "nobody", and that day has its own page. Until then it is code no run'
        + ' here has reached, and you should say so if asked.')
      + p('The same goes for the loop. Today', k('need'), 'is zero or one. The'
        + ' loop is shaped for more and has not yet been asked for more.') },

    say('Put reads everything first: null, held or new, room needed, who would'
      + ' leave. Only then does it change anything. So a refused put leaves the'
      + ' cache as it was, and an update on a full cache evicts nothing.',
      { from: 'measured', stage: S, run: GRADER }),

    { part: 'checks', html:
      check({ q: 'The wrong cache never broke "same keys in both halves" and never'
        + ' went over capacity. So what kind of test is needed to catch it?',
        a: 'One that knows the right answers. Checking that the structure is'
          + ' consistent is not enough: a cache that stores nothing is perfectly'
          + ' consistent. The grader also runs a slow, plain model of LRU beside'
          + ' the cache and compares every answer.' })
      + predict({ id: 'pr-null',
        q: 'In <code>put</code>, the two null checks come before the index lookup.'
          + ' Suppose they came after the eviction instead. Which call would then'
          + ' damage a full cache?',
        a: 'A put of a new key with a null value. It would evict a live entry,'
          + ' then throw. The caller gets an exception and has also lost an entry.'
          + ' Same fault as the wrong version, by another door.',
        keys: 'null value|null|new key' }) },
  ],
};

// ---------------------------------------------------------------- 3. the sheet, the oracle, the rep

const proof = {
  id: 'proof',
  short: 'The sheet, the oracle, the rebuild',
  kind: 'practice',
  covers: ['S1'],
  nofig: 'the two halves the sheet compares are drawn in the first section and'
    + ' stepped in the second; this section is the test and the rep',
  question: 'How would you test it, and can you build it in forty minutes?',
  parts: [

    { part: 'sheet', title: 'Two sentences that must always be true', html:
      p('An', t('invariant'), 'is a sentence that is true of the cache after every'
        + ' operation, whatever the operation was. This core has two. They go on a'
        + ' sheet, and every later stage adds lines to the same sheet. The program that'
        + ' checks the sheet, and checks the answers too, is the', t('oracle') + '. It'
        + ' comes right after.')
      + table(['', 'the sentence', 'what breaks it'], [
        [k('I1'), 'the index and the rule hold the same keys, the same count',
          'an exit that tells one half and not the other'],
        [k('I2'), 'the size is at most the capacity',
          'an insert with no eviction before it'],
      ])
      + p('The sheet as code. It reads the cache only through', k('audit()') + '.')
      + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', run: COMPILE,
        notes: [
          { lines: '22-32', text: 'Same keys AND same count. A rule that held one'
            + ' key twice would pass a set comparison, so the sizes are compared'
            + ' too.' },
          { lines: '34-37', text: 'The message carries the numbers. When this'
            + ' fires many operations into a random run, the line itself has to'
            + ' say what was seen.' },
        ] }) },

    { part: 'oracle', title: 'A test that knows the right answer', html:
      p('An oracle is a second, independent source of the right answer.'
        + ' Here it is a model of LRU so plain it cannot be wrong: a list that is'
        + ' searched. It is slow, and that does not matter in a test.')
      + p('The program below does three things. It runs the named edges. Then it'
        + ' runs random operations from fixed seeds, so a failure can be replayed.'
        + ' After every single operation it checks the sheet and compares the'
        + ' cache with the model. It ends in one line.')
      + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', run: COMPILE,
        notes: [
          { lines: '19-20', text: 'Fixed seeds. The same run every time, on any'
            + ' machine.' },
          { lines: '43-46', text: 'An edge is a name and a body that returns what'
            + ' went wrong, or null. The name is what gets printed.' },
          { lines: '81-89', text: 'The edge the wrong version fails. It is five'
            + ' calls long.' },
          { lines: '149-171', text: 'The model. A list in cold-first order and a'
            + ' plain map. Removing from the middle is a search, and nobody'
            + ' minds.' },
          { lines: '202-208', text: 'After EVERY operation, not at the end. A'
            + ' fault is reported at the operation that caused it.' },
        ] })
      + flow('And what it prints for the core on this page:')
      + run({ stage: S, file: ORACLE, by: 'lab/oracle/RandomOps.java',
        caption: 'the oracle on this stage' })
      + p('That is', n('10', S, ORACLE), 'named edges and',
        n('16000', S, ORACLE), 'random operations, across capacities from one to'
        + ' eight. What it does not show: anything about threads, and anything'
        + ' about speed. It shows the answers are right, one caller at a time.')
      + p('How to grow a test like this from nothing is in',
        c3('u02', 'testing', 'how you would test it') + '.') },

    defend({
      lead: 'Out loud, in whole sentences, before the rep.',
      items: [
        'Why the rule returns candidates and not one victim.',
        'Why the links are fields of the entry, and what that costs.',
        'Why a miss is null, and why null is refused as a value.',
        'Why put reads everything before it changes anything.',
        'Why leave() exists when it has one caller.',
        'The two lines of the sheet, without looking.',
      ],
    }),

    { part: 'drill', title: 'Your turn: the core, from an empty folder', html:
      `<div class="drill">`
      + ladder([
        { name: 'You have read it', text: 'Six files and the reason for each cut.' },
        { name: 'Now fill the gaps', text: 'The put method with its key lines'
          + ' missing.' },
        { name: 'Now from nothing', text: 'All six files, on the clock.' },
      ])
      + p('First draw the four boxes from memory: who holds the index, who holds'
        + ' the order, which one is an interface, what both share. Then fill in'
        + ' the lines below without scrolling up.')
      + completion({ stage: S, file: 'services/Cache.java', from: 41, to: 71,
        blank: [49, 54, 57, 60, 66, 70],
        hint: 'Each blank is one line. Spacing does not matter.' })
      + p('Now the rep itself. An empty folder and forty minutes. Before each'
        + ' method, say its cost out loud, then type it. Type the files in the'
        + ' order they appear on this page.')
      + cold({
        prompt: 'Rebuild the core in <code>stage-01-core/lab/u01/drill/attempt/</code>'
          + ' with the same layout as the stage: <code>Main.java</code>,'
          + ' <code>models/</code>, <code>services/</code>, <code>strategies/</code>.'
          + ' The grader needs <code>services.Cache</code> with a constructor taking'
          + ' the capacity, <code>get</code>, <code>put</code>, <code>size</code> and'
          + ' <code>audit()</code>, and <code>models.Audit</code> with'
          + ' <code>capacity()</code>, <code>indexKeys()</code> and'
          + ' <code>ruleKeysColdFirst()</code>. The names inside'
          + ' <code>strategies/</code> are yours.',
        minutes: 40,
        stage: S,
        grader: 'lab/u01/drill/grade.sh',
        selftest: 'lab/u01/drill/selftest.sh',
        print: [
          'An in-memory cache with a capacity. get and put in O(1).',
          'Least recently used leaves first. A get and a put both count as a use.',
          'The rule sits behind an interface the cache holds. It is told of insert,'
          + ' read, write and remove, and asked for candidates coldest first.',
          'A miss is null. A null key or value is refused. Capacity below 1 is'
          + ' refused.',
          'put decides before it mutates. One private method is the only way out.',
          'Main.java opens with numbered requirements, an out-of-scope line and a'
          + ' ledger of classes.',
          'Layout: Main.java, models/, services/, strategies/.',
          'audit() returns the index keys and the rule keys, coldest first.',
          'Say the cost of each method before you type it.',
          'Time: ' + g('40') + ' minutes. Then run the grader.',
        ] })
      + p('If the grader stops on an edge, read its name: it says which decision'
        + ' you took differently. If it stops in a random run, it prints the seed'
        + ' and the operation, and the same run will stop there again.')
      + `</div>` },
  ],
};

// ---------------------------------------------------------------- the unit

module.exports = {
  lede: 'You know what least-recently-used is and you have built every piece of it.'
    + ' This sitting puts the pieces down in the one shape the rest of the stack'
    + ' will be built on: an index, a rule behind a seam, and a put that decides'
    + ' before it changes anything. Then you type it from an empty folder in forty'
    + ' minutes, and a program tells you whether it is right.',
  repMinutes: 40,
  sections: [shape, decide, proof],
  card: {
    one: 'The cache owns the index and asks; the rule owns the order and is told.'
      + ' Put reads everything before it changes anything.',
    say: 'A map from key to entry for the lookup, a rule behind an interface for'
      + ' the order, and every exit through one method. Get and put are O(1).',
    carries: 'Into every later stage: the seam, decide-then-mutate, the one way'
      + ' out, and the sheet that is checked after every operation.',
    reverses: 'In the earlier build each idea had its own class and its own demo.'
      + ' From here there is one product, and each new idea has to live with all'
      + ' the ones before it.',
  },
  sources: 'How often this opening is asked, and by whom: research/DELTA.md.'
    + ' The recordings on this page are written by lab/u01/run-all.sh in'
    + ' stage-01-core.',
};
