'use strict';
// Unit 1: the core, grown from a plain map in eight steps. Nothing is shown finished
// first: each name arrives at the step whose run needed it, and the three product
// files come last, as the result.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-01-core';
const R = name => 'lab/u01/runs/' + name;
const STEP = (no, file) => `lab/u01/steps/s${no}/${file || 'Cache.java'}`;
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

// ---------------------------------------------------------------- the drawings

const figWhich = figure({
  caption: 'A cache that may hold two entries, holding two, and a third arriving. One'
    + ' of the two must leave. The map alone has no way to choose: it knows what it'
    + ' holds, not when each entry was last used.',
  svg: `<svg viewBox="0 0 760 170" role="img" aria-label="Two boxes, a and b, inside a
 frame labelled capacity two. A third box, c, arrives from the right. Question marks
 sit over a and b: which one leaves?">${ARROW('u1a')}${SVG_G}
<rect x="30" y="40" width="330" height="90" rx="8" fill="none" stroke="currentColor"
 stroke-dasharray="5 4"/>
<text x="42" y="32" font-size="12" opacity="0.75">the cache, capacity two</text>
${box(60, 62, 120, 46)}<text x="78" y="90" ${MONO}>a = 1</text>
${box(210, 62, 120, 46)}<text x="228" y="90" ${MONO}>b = 2</text>
<text x="112" y="152" font-size="13" style="fill: var(--hot)">leaves?</text>
<text x="262" y="152" font-size="13" style="fill: var(--hot)">leaves?</text>
${box(560, 62, 120, 46)}<text x="578" y="90" ${MONO}>c = 3</text>
<line x1="555" y1="85" x2="372" y2="85" stroke="currentColor" marker-end="url(#u1a)"/>
<text x="420" y="74" font-size="12" opacity="0.75">put c</text>
</g></svg>`,
});

const figShift = figure({
  caption: 'The order kept as a list of keys, coldest on the left. To record that c was'
    + ' used, the list is searched for c, c is taken out, every cell after it moves one'
    + ' place left, and c goes on at the hot end. The search and the shift together'
    + ' touch every cell.',
  svg: `<svg viewBox="0 0 820 230" role="img" aria-label="Two rows of five cells. In
 the top row the cells hold a, b, c, d, e; an arrow sweeps from a to c, labelled
 search. In the bottom row c has been removed, d and e have each moved one cell left,
 and c is at the right end.">${ARROW('u1b')}${SVG_G}
<text x="20" y="28" font-size="12" opacity="0.75">before: get c</text>
${['a', 'b', 'c', 'd', 'e'].map((key, i) => box(20 + i * 110, 40, 100, 44,
    key === 'c' ? 'stroke-width="2.5"' : '')
    + `<text x="${62 + i * 110}" y="68" ${MONO}>${key}</text>`).join('')}
<line x1="30" y1="100" x2="270" y2="100" stroke="currentColor"
 marker-end="url(#u1b)"/>
<text x="30" y="118" font-size="12" style="fill: var(--hot)">search: three cells
 read</text>
<text x="600" y="68" font-size="12" opacity="0.75">coldest on the left</text>
<text x="20" y="158" font-size="12" opacity="0.75">after</text>
${['a', 'b', 'd', 'e', 'c'].map((key, i) => box(20 + i * 110, 170, 100, 44,
    key === 'c' ? 'stroke-width="2.5"' : '')
    + `<text x="${62 + i * 110}" y="198" ${MONO}>${key}</text>`).join('')}
<text x="250" y="158" font-size="12" style="fill: var(--hot)">shift: d and e each
 move one cell left</text>
</g></svg>`,
});

const figNodes = figure({
  caption: 'The map no longer holds the value. It holds a pointer to a node, and the'
    + ' node knows its two neighbours. To move c, nothing is searched: the map hands'
    + ' over c\'s node, and its neighbours are one field away on each side.',
  svg: `<svg viewBox="0 0 860 250" role="img" aria-label="At the top, a map with three
 keys, a, b and c. Each key has an arrow down to a node. The three nodes sit in a row,
 joined to each other by a pair of arrows in both directions, labelled prev and next.
 The left end is labelled head, the hottest; the right end is labelled tail, the
 coldest.">${ARROW('u1c')}${SVG_G}
<text x="20" y="26" font-size="12" opacity="0.75">the map: key to node</text>
${['c', 'a', 'b'].map((key, i) => box(150 + i * 230, 36, 90, 36)
    + `<text x="${188 + i * 230}" y="60" ${MONO}>${key}</text>`
    + `<line x1="${195 + i * 230}" y1="74" x2="${195 + i * 230}" y2="128"
 stroke="currentColor" marker-end="url(#u1c)"/>`).join('')}
<text x="20" y="160" font-size="12" opacity="0.75">the nodes, linked</text>
${['c', 'a', 'b'].map((key, i) => box(130 + i * 230, 132, 130, 50)
    + `<text x="${148 + i * 230}" y="162" ${MONO}>${key} · value</text>`).join('')}
${[0, 1].map(i => `<line x1="${262 + i * 230}" y1="148" x2="${356 + i * 230}" y2="148"
 stroke="currentColor" marker-end="url(#u1c)"/>
<line x1="${358 + i * 230}" y1="168" x2="${264 + i * 230}" y2="168"
 stroke="currentColor" marker-end="url(#u1c)"/>
<text x="${292 + i * 230}" y="142" font-size="11" opacity="0.75">next</text>
<text x="${292 + i * 230}" y="184" font-size="11" opacity="0.75">prev</text>`).join('')}
<text x="130" y="212" font-size="12" style="fill: var(--hot)">head: the hottest</text>
<text x="590" y="212" font-size="12" style="fill: var(--cold)">tail: the coldest</text>
<text x="130" y="234" font-size="12" opacity="0.75">prev points towards the hot end,
 next towards the cold end</text>
</g></svg>`,
});

const figRing = figure({
  caption: 'One extra node, the sentinel, sits between the two ends and closes the list'
    + ' into a ring. It holds no entry. Its next is the hottest node and its prev is'
    + ' the coldest. When the list is empty both point back at the sentinel itself, so'
    + ' a neighbour is never null.',
  svg: `<svg viewBox="0 0 860 250" role="img" aria-label="On the left, a ring of three
 nodes: the sentinel, labelled head, then c, then a, and back to the sentinel. The
 arrow from the sentinel to c is labelled head.next, the hottest; the arrow from the
 sentinel back to a is labelled head.prev, the coldest. On the right, the empty list:
 the sentinel alone, with an arrow that leaves it and returns to it.">${ARROW('u1d')}
${SVG_G}
<text x="20" y="26" font-size="12" opacity="0.75">two entries</text>
${box(40, 96, 120, 50, 'stroke-dasharray="5 4"')}
<text x="58" y="118" ${MONO}>head</text>
<text x="58" y="136" font-size="11" opacity="0.75">the sentinel</text>
${box(240, 96, 100, 50)}<text x="282" y="126" ${MONO}>c</text>
${box(420, 96, 100, 50)}<text x="462" y="126" ${MONO}>a</text>
<line x1="162" y1="121" x2="236" y2="121" stroke="currentColor"
 marker-end="url(#u1d)" marker-start="url(#u1d)"/>
<line x1="342" y1="121" x2="416" y2="121" stroke="currentColor"
 marker-end="url(#u1d)" marker-start="url(#u1d)"/>
<path d="M 470 148 C 470 215, 100 215, 100 150" fill="none" stroke="currentColor"
 marker-end="url(#u1d)" marker-start="url(#u1d)"/>
<text x="170" y="112" font-size="11" style="fill: var(--hot)">head.next</text>
<text x="246" y="84" font-size="12" style="fill: var(--hot)">the hottest</text>
<text x="426" y="84" font-size="12" style="fill: var(--cold)">the coldest</text>
<text x="230" y="226" font-size="11" style="fill: var(--cold)">head.prev</text>
<text x="640" y="26" font-size="12" opacity="0.75">empty</text>
${box(660, 96, 120, 50, 'stroke-dasharray="5 4"')}
<text x="678" y="118" ${MONO}>head</text>
<text x="678" y="136" font-size="11" opacity="0.75">the sentinel</text>
<path d="M 690 96 C 690 40, 750 40, 750 92" fill="none" stroke="currentColor"
 marker-end="url(#u1d)"/>
<text x="640" y="176" font-size="11" opacity="0.75">head.next and head.prev</text>
<text x="640" y="192" font-size="11" opacity="0.75">are both head</text>
</g></svg>`,
});

const figTwo = figure({
  caption: 'Two classes, one job each. The cache holds the map and says what happens.'
    + ' The list holds the sentinel and knows how the pointers move. Five calls cross'
    + ' the line between them, and the sentinel never does.',
  svg: `<svg viewBox="0 0 860 240" role="img" aria-label="Two boxes. On the left,
 Cache, holding capacity, the map and a list. On the right, NodeList, holding the
 sentinel head, which is private. Five arrows run from Cache to NodeList, labelled
 addFirst, unlink, moveToFront, last and coldFirst.">${ARROW('u1e')}${SVG_G}
${box(30, 30, 270, 180)}
<text x="46" y="56" ${MONO} font-weight="600">Cache</text>
<text x="46" y="82" font-size="12" opacity="0.75">capacity</text>
<text x="46" y="102" font-size="12" opacity="0.75">map: key to node</text>
<text x="46" y="122" font-size="12" opacity="0.75">list</text>
<text x="46" y="160" font-size="12">look up, move to the front,</text>
<text x="46" y="178" font-size="12">evict the last</text>
${box(560, 30, 270, 180)}
<text x="576" y="56" ${MONO} font-weight="600">NodeList</text>
<text x="576" y="82" font-size="12" opacity="0.75">head, the sentinel: private</text>
<text x="576" y="160" font-size="12">which four links to write,</text>
<text x="576" y="178" font-size="12">and where the ring closes</text>
${['addFirst(node)', 'unlink(node)', 'moveToFront(node)', 'last()', 'coldFirst()']
    .map((call, i) => `<line x1="304" y1="${52 + i * 34}" x2="556" y2="${52 + i * 34}"
 stroke="currentColor" marker-end="url(#u1e)"/>
<text x="360" y="${46 + i * 34}" ${MONO} font-size="12"
 style="fill: var(--hot)">${call}</text>`).join('')}
</g></svg>`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 40,
  lede: `You start with an empty file and a ${k('HashMap')}. Eight small steps later
you hold the cache an interviewer means when they say "implement an LRU cache": three
files, ${k('get')} and ${k('put')} in constant time. Every step is a program that was
run, and every name in the finished code arrives at the step that needed it. The
finished files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'plain', kind: 'mechanism', covers: ['K01', 'S4', 'V6.01'],
      short: 'A map, then a limit',
      question: 'What is the least that could work?',
      parts: [
        p(`A ${t('cache')} keeps answers you have already worked out, so the next`
          + ` request for the same thing is a lookup and not the work again. It lives`
          + ` in memory, so it cannot keep everything: it has a ${t('capacity')},`
          + ` the most entries it may hold. That holds the`
          + ` whole problem in two sentences, and the earlier prep spends a section on it:`
          + ` ${c3('u01', 'what', 'what a cache is, and what it is for')}. Here you`
          + ` build it, starting from the smallest thing that runs.`),

        { part: 'step1', title: 'Step 1: a map with two methods in front of it',
          html:
          p(`A lookup by key is what a ${k('HashMap')} does. So the first version is`
            + ` a map, a ${k('get')} and a ${k('put')}, and ${k('size')} so a run can`
            + ` show how much it holds.`)
          + fileBench({ stage: S, file: STEP(1), notes: [
            { lines: '10-12', text: `A key that was never put: the map answers`
              + ` ${k('null')}, and so does the cache. A key that is found is a`
              + ` ${t('hit')}; one that is not is a ${t('miss')}. Nothing was decided here; it is what the map does.`
              + ` Whether it is the right answer comes back at step 7.` },
            { lines: '14-16', text: `Nothing limits this. Every key ever put stays.` },
          ] })
          + predict({ id: 'p-s1',
            q: `The program below puts ${k('a')} and ${k('b')}, then asks for`
              + ` ${k('z')}, which was never put. Then it puts a million different`
              + ` keys into a second cache. What does ${k('get z')} print, and what is`
              + ` the second cache's size at the end?`,
            keys: 'null',
            a: `${k('null')}, and a million. It answers correctly and it never`
              + ` forgets, which for a thing that lives in memory is the defect.` })
          + stepRun(1)
          + p(`It works. It also grows for as long as the program runs. A cache`
            + ` needs a limit.`) },

        { part: 'step2', title: 'Step 2: a capacity, so something must leave',
          html:
          p(`Give it the capacity, as a count of entries. After a put, if there is one too many, take one`
            + ` out. Which one? The map has no opinion, so this version asks the map`
            + ` for any key at all.`)
          + figWhich
          + predict({ id: 'p-s2a',
            q: `You hold only a ${k('HashMap')}. After a put there is one entry`
              + ` too many. What is the least code that takes one out, and what`
              + ` does it know about the entry it picks?`,
            keys: 'iterator|any|first|nothing',
            a: `Ask the map for its keys and remove the first one it offers. It`
              + ` knows nothing about that entry: not when it arrived, not when`
              + ` it was last read.` })
          + fileBench({ stage: S, file: STEP(2), notes: [
            { lines: '8-13', text: `The limit arrives as a constructor argument and`
              + ` a field. Nothing checks it yet: a capacity of zero is accepted.`
              + ` Step 7 runs that.` },
            { lines: '20-24', text: `One too many, so one leaves:`
              + ` ${t('eviction', 'evicted')}. ${k('keySet().iterator().next()')}`
              + ` is whichever key the map happens to hand over first.` },
          ] })
          + predict({ id: 'p-s2',
            q: `Capacity ${g(2)}. Put ${k('a')}, put ${k('b')}, read ${k('a')}, put`
              + ` ${k('c')}. Which key would you WANT to leave, and can you tell from`
              + ` the code which one does?`,
            keys: 'b',
            a: `You want ${k('b')} to leave: ${k('a')} was read a moment ago, so it`
              + ` is the one most likely to be asked for again. From the code you`
              + ` cannot tell who leaves. It depends on the order the map keeps its`
              + ` keys in, which is not the order of use.` })
          + stepRun(2)
          + p(`The size held. The entry that left was ${k('a')}, the one that had`
            + ` just been read: the worst choice available.`)
          + check({
            q: `What would the cache have to remember about its entries to throw`
              + ` out the right one?`,
            a: `When each was last used. It does not need the times themselves,`
              + ` only the entries in order of last use: then the one to evict is`
              + ` always at one end. That rule is called`
              + ` ${t('least recently used')}, LRU for short, and "used" has to`
              + ` mean both read and written.` })
          + say(`A cache is a map with a limit. The limit forces a rule for who`
            + ` leaves, and least recently used needs one more thing than the map`
            + ` has: the entries in order of use.`, { from: 'kit practice' })
          + p(`This bare question, with no further clause, is a way the round often`
            + ` opens.`)
          + say(`Two hundred and two of the newer question-bank rows ask for a bare`
            + ` "implement a cache" or "implement an LRU" and nothing else.`,
          { from: 'sourced', source: 'research/DELTA.md' }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'order', kind: 'mechanism', covers: ['V1.01', 'S8'],
      short: 'The order of use',
      question: 'Where does the order of use live, and what does a read cost?',
      parts: [
        { part: 'step3', title: 'Step 3: the order as a list of keys',
          html:
          p(`The simplest place to keep an order is a list. Keep the keys in an`
            + ` ${k('ArrayList')}, coldest first. A new key goes on the end. A key`
            + ` that is used is taken out of its place and put on the end again. The`
            + ` one to evict is at index zero.`)
          + fileBench({ stage: S, file: STEP(3), notes: [
            { lines: '12-13', text: `${k('order')} is new. ${k('work')} is there`
              + ` only so the run can count; it is not part of the cache.` },
            { lines: '19-23', text: `A read that finds its key is a use.` },
            { lines: '26-29', text: `A put of a key already there is a use too. A`
              + ` new key simply joins at the hot end.` },
            { lines: '30-33', text: `The right victim at last: index zero is the`
              + ` key used longest ago.` },
            { lines: '37-47', text: `The price. To move a key the list is searched`
              + ` from the front, one cell at a time. Then ${k('remove(i)')} closes`
              + ` the gap by moving every later cell one place left. Found at cell`
              + ` ${k('i')}, the search read ${k('i + 1')} cells and the shift moved`
              + ` the rest.` },
            { lines: '54-56', text: `${k('keys()')} arrives because there is now an`
              + ` order to show: coldest first.` },
          ] })
          + predict({ id: 'p-s3a',
            q: `Capacity two. Put ${k('a')}, put ${k('b')}, read ${k('a')}, put`
              + ` ${k('c')}. Write down what ${k('keys()')} holds after the read,`
              + ` and after the last put.`,
            keys: 'b, a|b a|ba',
            a: `After the read: ${k('[b, a]')}, because ${k('a')} moved to the`
              + ` hot end. After the put: ${k('[a, c]')}; ${k('b')} was at index`
              + ` zero and left.` })
          + figShift
          + predict({ id: 'p-s3',
            q: `The cache holds a hundred thousand keys. You read one of them. How`
              + ` many cells of the list are touched, search and shift together:`
              + ` about one, about half the list, or the whole list?`,
            keys: 'whole|all|100',
            a: `The whole list, every time. If the key is at cell ${k('i')}, the`
              + ` search reads the cells up to it and the shift moves all the cells`
              + ` after it. The two always add up to the length of the list.` })
          + stepRun(3)
          + p(`The right entry leaves now: ${k('b')}, not ${k('a')}. But one read`
            + ` touches ${n('1,000', S, R('s3.txt'))} cells in a list of a thousand`
            + ` and ${n('100,000', S, R('s3.txt'))} in a list of a hundred`
            + ` thousand. The cost of a read grows with the size of the cache. That`
            + ` is ${k('O(n)')}, and requirement four of the finished cache says`
            + ` ${k('O(1)')}: the same cost at any size.`)
          + say(`With the order in an array list, a get is a search plus a shift:`
            + ` it touched ${n('100,000', S, R('s3.txt'))} cells per read at a hundred thousand entries. That is`
            + ` linear, and a cache is read far too often for that.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },

        { part: 'step4', title: 'Step 4: no search, and no shift',
          html:
          p(`Two things cost time in step 3: FINDING the key in the list, and`
            + ` CLOSING the gap it leaves. Both go away if each entry is a small`
            + ` object of its own, a ${t('node')}, that knows the node on each side`
            + ` of it.`)
          + steps([
            `Finding: the map already finds things by key in constant time. So let`
              + ` the map's value be the node itself. No search.`,
            `Closing the gap: nothing has to shift if the entries are not in an`
              + ` array. Taking a node out means telling its two neighbours about`
              + ` each other. For that the node must know BOTH neighbours, so it`
              + ` gets two fields, ${k('prev')} and ${k('next')}. That is a`
              + ` ${t('doubly linked list')}.`,
          ])
          + figNodes
          + fileBench({ stage: S, file: STEP(4, 'Node.java'), notes: [
            { lines: '5-8', text: `The key is here as well as in the map, because`
              + ` an eviction starts from the list's cold end and must then tell`
              + ` the map which key to forget. The fields are public: this class is`
              + ` a plain record that the cache and the list both write.` },
          ] })
          + flow(`With the node typed, the cache is rewritten around it. Two small`
            + ` methods appear, each because a line of ${k('get')} or ${k('put')}`
            + ` needs it.`)
          + fileBench({ stage: S, file: STEP(4), notes: [
            { lines: '11-14', text: `The map's value is now the node. ${k('head')}`
              + ` is the hottest node and ${k('tail')} the coldest; both are`
              + ` ${k('null')} while the cache is empty.` },
            { lines: '22-26', text: `A hit: take the node out of its place, put it`
              + ` at the hot end. No loop anywhere.` },
            { lines: '41-45', text: `The victim is ${k('tail')}. Its key tells the`
              + ` map what to remove.` },
            { lines: '48-54', text: `${k('addFirst')} arrives because a used or new`
              + ` entry goes to the hot end. The ${k('else')} is the empty list:`
              + ` the first node is also the last.` },
            { lines: '57-64', text: `${k('unlink')} arrives because a known node`
              + ` must leave its place: its neighbours are joined to each other.`
              + ` Each ${k('else')} is a node at an end, with no neighbour on that`
              + ` side. The last two lines clear the node's own links, so a node`
              + ` that has left the list cannot be mistaken for one still in it.` },
          ] })
          + predict({ id: 'p-s4',
            q: `A get now runs ${k('unlink')} and then ${k('addFirst')}. Each`
              + ` writes four links. How many links does one get write when the`
              + ` cache holds a thousand entries, and how many at a hundred`
              + ` thousand?`,
            keys: '8|eight|same',
            a: `Eight, and eight. Nothing in either method depends on how many`
              + ` nodes there are.` })
          + stepRun(4)
          + p(`The same entries leave as in step 3, and a read costs`
            + ` ${n('8', S, R('s4.txt'))} link writes at every size. The middle`
            + ` block, capacity ${g(1)}, is there for the ${k('else')} branches:`
            + ` every put empties the list and fills it again, and the read at the`
            + ` end unlinks a node that has no neighbour on either side. Between`
            + ` them all three branches run.`)
          + check({
            q: `Why two links per node? A singly linked list, with only`
              + ` ${k('next')}, is less to type.`,
            a: `To take a node out you must rewrite the link of the node BEFORE`
              + ` it. With only ${k('next')} you cannot reach that node from the`
              + ` one you hold; you would walk from the head to find it, and the`
              + ` read is linear again. ${k('prev')} is what makes ${k('unlink')}`
              + ` constant time. The other shapes people reach for, and how each`
              + ` fails, are in`
              + ` ${c3('u03', 'shapes', 'the shapes that look right and are not')}.` })
          + say(`A hash map from key to node, and the nodes in a doubly linked`
            + ` list in order of use. A get is one lookup and ${n('8', S, R('s4.txt'))} link writes at any`
            + ` size, so it is constant time; the map finds the node and the two`
            + ` links let it leave its place without a search.`,
          { from: 'measured', stage: S, run: R('s4.txt') })
          + p(`For the same idea told at more length, with the cost of each part:`
            + ` ${c3('u01', 'recency', 'what least recently used costs to do in constant time')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'sentinel', kind: 'mechanism', covers: ['K01'],
      short: 'One sentinel',
      question: 'Why does the list get a node that holds nothing?',
      parts: [
        { part: 'step5', title: 'Step 5: the pair gets a name, and the special cases go',
          html:
          p(`Two things in step 4 are worth fixing before going on.`)
          + p(`First, ${k('get')} and ${k('put')} both say "unlink it, then add it`
            + ` first". The same two lines twice is one idea without a name. The`
            + ` name is ${k('moveToFront')}.`)
          + p(`Second, the three ${k('else')} branches. Each exists because an end`
            + ` of the list can be ${k('null')}: an empty list, or a node with no`
            + ` neighbour on one side. They are the lines people get wrong at a`
            + ` whiteboard, and the capacity-one run of step 4 was needed just to`
            + ` reach them.`)
          + run({ stage: S, file: R('branches.txt'),
            by: 'lab/u01/drivers/Count.java' })
          + p(`The fix is one extra node that is always there: a`
            + ` ${t('sentinel')}. It holds no entry. It sits between the hot end`
            + ` and the cold end, so the list is a ring.`)
          + figRing
          + predict({ id: 'p-s5a',
            q: `The list is empty: only the sentinel, ${k('head')}. What are`
              + ` ${k('head.next')} and ${k('head.prev')}?`,
            keys: 'head|itself|sentinel',
            a: `Both are ${k('head')} itself. That is what the two lines in the`
              + ` constructor set up, and it is the whole trick: there is never a`
              + ` ${k('null')} neighbour to test for.` })
          + p(`Walk ${k('addFirst(a)')} on that empty ring, one line at a time.`)
          + steps([
            `${k('node.next = head.next')}: ${k('head.next')} is ${k('head')}, so`
              + ` ${k('a.next')} is ${k('head')}.`,
            `${k('node.prev = head')}: ${k('a.prev')} is ${k('head')}.`,
            `${k('head.next.prev = node')}: ${k('head.next')} is still`
              + ` ${k('head')}, so this sets ${k('head.prev')} to ${k('a')}. The`
              + ` coldest node is ${k('a')}.`,
            `${k('head.next = node')}: the hottest node is ${k('a')}.`,
          ])
          + p(`Four plain assignments, and ${k('a')} is both the hottest and the`
            + ` coldest. No line asked whether the list was empty.`)
          + predict({ id: 'p-s5b',
            q: `Now ${k('unlink(a)')}, with ${k('a')} the only entry. Its two`
              + ` neighbours are both ${k('head')}. After`
              + ` ${k('node.prev.next = node.next')} and`
              + ` ${k('node.next.prev = node.prev')}, what do ${k('head.next')} and`
              + ` ${k('head.prev')} hold?`,
            keys: 'head|itself|sentinel',
            a: `${k('head')} and ${k('head')}: the empty ring again, with no branch`
              + ` taken to get there.` })
          + diffBench({
            broken: { stage: S, file: STEP(4), from: 48, to: 65,
              label: 'step 4: two ends that may be null' },
            fixed: { stage: S, file: STEP(5), from: 47, to: 64,
              label: 'step 5: one sentinel' } })
          + p(`The counting lines went too; they were for step 4's run. Here is the`
            + ` whole of step 5.`)
          + fileBench({ stage: S, file: STEP(5), notes: [
            { lines: '13-19', text: `The sentinel, with no key and no value, and`
              + ` the two lines that close the ring on itself. ${k('tail')} is`
              + ` gone: the coldest node is ${k('head.prev')}.` },
            { lines: '23-25', text: `${k('moveToFront')} where the pair was.` },
            { lines: '40-44', text: `The victim is ${k('head.prev')}.` },
            { lines: '61-64', text: `The pair, named.` },
            { lines: '73-73', text: `The walk from cold to hot stops at the`
              + ` sentinel, not at ${k('null')}.` },
          ] })
          + predict({ id: 'p-s5c',
            q: `Step 5 is run on the same operations as step 4, at capacity two and`
              + ` at capacity one. What should be different in what it prints?`,
            keys: 'nothing|same|no',
            a: `Nothing. The sentinel changes how the pointers are written, not`
              + ` what the cache answers.` })
          + stepRun(5)
          + check({
            q: `What does the sentinel cost, and who has to know about it?`,
            a: `One node per list, however many entries there are. And every`
              + ` piece of code that walks the list has to know that the node it`
              + ` reaches at the end is not an entry: the loop in ${k('keys()')}`
              + ` stops at ${k('head')}. That second cost is what the next step`
              + ` deals with. More on the choice, and on two sentinels against`
              + ` one: ${c3('u03', 'sentinels', 'sentinels, and what they remove')}.` })
          + say(`One sentinel node closes the list into a ring, so no neighbour is`
            + ` ever null. The ${n('3', S, R('branches.txt'))} special cases for an empty end became ${n('0', S, R('branches.txt'))}, and`
            + ` unlink and addFirst are four assignments each.`,
          { from: 'measured', stage: S, run: R('branches.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'list', kind: 'mechanism', covers: ['K01'],
      short: 'The list as a class',
      question: 'Why does the list become a class of its own?',
      parts: [
        { part: 'step6', title: 'Step 6: the pointer work gets a name',
          html:
          p(`Read step 5's ${k('Cache')} again and count what it is about. Half of`
            + ` it is the cache: look the key up, move it to the front, evict the`
            + ` last. The other half is how a ring of nodes is rewired. A program`
            + ` counted the second half:`)
          + run({ stage: S, file: R('pointers.txt'),
            by: 'lab/u01/drivers/Count.java', from: 1, to: 2 })
          + p(`So move the ring out: the sentinel, ${k('addFirst')},`
            + ` ${k('unlink')} and ${k('moveToFront')} go into a class called`
            + ` ${k('NodeList')}, and the sentinel becomes its private field. Do`
            + ` only that, change ${k('Cache')} to say ${k('list.')} in front of`
            + ` the three calls, and compile.`)
          + fileBench({ stage: S, file: STEP('6need'), notes: [
            { lines: '44-44', text: `The eviction still reaches for the sentinel`
              + ` to find the coldest node.` },
            { lines: '57-60', text: `So does the walk: it starts at the sentinel's`
              + ` ${k('prev')} and stops when it is back at the sentinel.` },
          ] })
          + predict({ id: 'p-s6a',
            q: `${k('head')} is now a private field of ${k('NodeList')}. What`
              + ` will the compiler say about this file, and in how many places?`,
            keys: 'private|access|three|3',
            a: `That ${k('head')} has private access in ${k('NodeList')}, three`
              + ` times: once in the eviction and twice in the walk.` })
          + run({ stage: S, file: R('need-s6.txt'), by: STEP('6need') })
          + p(`Making ${k('head')} public would compile. It would also hand every`
            + ` caller a node that is not an entry, and leave each of them to`
            + ` remember that. The compiler has listed exactly what the cache`
            + ` wants from the list, and it is two questions:`)
          + ul([
            `"Which node is the coldest?" for the eviction. That is`
              + ` ${k('last()')}. On an empty list it answers ${k('null')}, never`
              + ` the sentinel.`,
            `"Give me every node, coldest first" for ${k('keys()')}. That is`
              + ` ${k('coldFirst()')}. It starts at ${k('last()')} and steps to`
              + ` the next hotter node until there is none, so the step gets a`
              + ` name too: ${k('hotter(node)')}, which answers ${k('null')} after`
              + ` the hottest.`,
          ])
          + predict({ id: 'p-s6b',
            q: `The list holds ${k('c')} (hottest) and ${k('a')} (coldest). In`
              + ` what order does ${k('coldFirst()')} hand them over, and what does`
              + ` ${k('hotter(c)')} return?`,
            keys: 'a|null',
            a: `${k('a')}, then ${k('c')}. ${k('hotter(c)')} is ${k('null')}:`
              + ` ${k('c.prev')} is the sentinel, and the sentinel is never handed`
              + ` out.` })
          + fileBench({ stage: S, file: STEP(6, 'NodeList.java'), notes: [
            { lines: '11-17', text: `The sentinel and the ring, moved here from`
              + ` step 5's constructor. ${k('private')}: nothing outside this`
              + ` class can reach it.` },
            { lines: '19-36', text: `The three methods of step 5, unchanged but`
              + ` for ${k('public')}.` },
            { lines: '38-41', text: `${k('last()')}: the victim. The test against`
              + ` ${k('head')} is the one place the empty list is noticed, and it`
              + ` is noticed here, once, for every caller.` },
            { lines: '43-46', text: `${k('hotter()')}: one step towards the hot`
              + ` end. ${k('prev')} points that way.` },
            { lines: '48-63', text: `${k('coldFirst()')}: something a`
              + ` ${k('for')} loop can walk. The cursor starts at the coldest and`
              + ` moves with ${k('hotter')}; it is ${k('null')} when the walk is`
              + ` over. There is no counter in this class: nothing in this stage`
              + ` asks the list how long it is.` },
          ] })
          + flow(`With those three in place, the cache has no pointer left in it.`)
          + fileBench({ stage: S, file: STEP(6), notes: [
            { lines: '13-13', text: `The list is a field. The constructor no`
              + ` longer builds a ring.` },
            { lines: '21-24', text: `A hit, as you would say it: move it to the`
              + ` front, return its value.` },
            { lines: '38-42', text: `The eviction, as you would say it: the last`
              + ` one leaves the list and the map.` },
            { lines: '50-54', text: `${k('keys()')} asks for the nodes coldest`
              + ` first and keeps their keys.` },
          ] })
          + figTwo
          + predict({ id: 'p-s6c',
            q: `${k('Cache.size()')} returns ${k('map.size()')}. Why does`
              + ` ${k('NodeList')} not need a counter of its own in this step?`,
            keys: 'map|nothing|nobody|no one',
            a: `Because nothing asks the list how many nodes it has. The map`
              + ` holds one key per node, so the map already knows. A counter here`
              + ` would be a second number to keep in step with the first, for no`
              + ` caller.` })
          + stepRun(6)
          + p(`The answers are step 5's. And the count that started this step now`
            + ` reads:`)
          + run({ stage: S, file: R('pointers.txt'),
            by: 'lab/u01/drivers/Count.java', from: 3, to: 4,
            caption: 'the rest of the count above' })
          + check({
            q: `An interviewer says: "Why a class for the list? I would have kept`
              + ` head and the three methods inside the cache." What do you`
              + ` answer?`,
            a: `That the cache then reads as two things at once. With the list`
              + ` as a class, ${k('get')} and ${k('put')} read as the algorithm,`
              + ` the sentinel is private so no caller can mistake it for an`
              + ` entry, and the empty list is handled in one place. It costs one`
              + ` small file. It is also the piece that is typed once and reused:`
              + ` any other order that needs "take this node out, put it at the`
              + ` front" can use the same class.` })
          + say(`The cache says what happens: look up, move to the front, evict`
            + ` the last. The list says how the pointers move. Neither needs the`
            + ` other's insides, and the sentinel never leaves the list.`,
          { from: 'kit practice' }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'put', kind: 'mechanism', covers: ['S4', 'S7', 'V6.01'],
      short: 'Refusals, and the order of put',
      question: 'What does the cache refuse, and in what order does put work?',
      parts: [
        { part: 'step7', title: 'Step 7: three inputs that should never get in',
          html:
          p(`Step 6 accepts anything. Run it on a capacity of zero, a capacity of`
            + ` minus one, a null value and a null key, and look at what it says.`)
          + predict({ id: 'p-s7',
            q: `Step 6 with capacity zero: ${k('put a=1')}, then ${k('get a')}.`
              + ` Does it throw, return ${k('1')}, or return ${k('null')}?`,
            keys: 'null',
            a: `${k('null')}, and no complaint. The put inserts, sees one entry`
              + ` against a capacity of zero, and evicts what it just inserted.` })
          + stepRun(7, { from: 1, to: 5 })
          + table(['the input', 'what step 6 did', 'why that is wrong'], [
            [`capacity zero, capacity minus one`,
              `stored nothing, said nothing`,
              `a cache that silently keeps nothing looks like a cache that is`
              + ` always missing. The mistake is in whoever built it, and they`
              + ` should hear about it at once.`],
            [`a null value`,
              `stored it: the size is one and ${k('get')} answers ${k('null')}`,
              `a hit that looks exactly like a miss. ${k('null')} from`
              + ` ${k('get')} must mean one thing: not here.`],
            [`a null key`,
              `stored it, and ${k('get')} found it`,
              `nothing broke. A ${k('HashMap')} takes a null key. It is refused`
              + ` anyway, by decision: no entry is ever filed under "no key".`],
          ])
          + p(`The fix is to refuse each at the door, before anything is stored,`
            + ` with an exception that says what was wrong.`)
          + fileBench({ stage: S, file: STEP(7), notes: [
            { lines: '16-21', text: `New: a capacity below one never becomes a`
              + ` cache. ${k('IllegalArgumentException')} is Java's own way to`
              + ` say "the caller passed something that can never be right".` },
            { lines: '33-35', text: `New: the first lines of ${k('put')}, before`
              + ` the map or the list is touched. A refused put changes`
              + ` nothing.` },
          ] })
          + flow(`The rest of the file is step 6. The same four inputs again:`)
          + stepRun(7, { from: 7, to: 13, caption: 'the second half of the same run' })
          + decisions({
            title: 'What this code has decided so far',
            rows: [
              [`What does a miss return?`, `${k('null')}. It is not an error and`
                + ` not an exception.`, `step 1's run, ${k('get z')}`],
              [`Can a value be null?`, `No. So ${k('null')} from ${k('get')}`
                + ` always means a miss.`, `step 7's run, ${k('put a=null')}`],
              [`What is the smallest capacity?`, `One. Zero and below are`
                + ` refused when the cache is built.`, `step 7's run`],
              [`Does a read count as a use?`, `Yes.`, `step 3's run: ${k('a')}`
                + ` was read, so ${k('b')} left`],
              [`Does writing a key that is already there count as a use?`,
                `Yes, and it replaces the value.`, `the stepper below,`
                + ` ${k('put a=10')}`],
            ],
            where: `How these are asked for in a room, and in what order, is`
              + ` rehearsed with the whole round, not here. For the full list of`
              + ` edges an interviewer names:`
              + ` ${c3('u02', 'edges', 'the edges that decide the round')}.`,
          }) },

        { part: 'step8', title: 'Step 8: put makes room first, then writes',
          html:
          p(`One thing is left from step 2 that nobody has questioned: put`
            + ` inserts, and THEN checks whether there is one too many. For a`
            + ` moment in the middle of every such put, the cache holds more than`
            + ` its capacity. The other order is to look first:`)
          + steps([
            `Look the key up.`,
            `If the key is new and the cache is full, evict the coldest.`,
            `Then update the entry if it was there, or insert it if it was not.`,
          ])
          + diffBench({
            broken: { stage: S, file: STEP(7), from: 36, to: 50,
              label: 'step 7: insert, then evict' },
            fixed: { stage: S, file: STEP(8), from: 36, to: 50,
              label: 'step 8: evict, then insert' } })
          + p(`The test changed with the order. Step 7 asked "more than the`
            + ` capacity?" after the insert. Step 8 asks "new key, and already`
            + ` full?" before it. An update never evicts, in either.`)
          + predict({ id: 'p-s8',
            q: `Capacity two, both orders run on the same ten thousand random`
              + ` operations. Will a caller ever see a different answer or a`
              + ` different ${k('keys()')}? And what is the most entries each one`
              + ` holds at any moment inside a put?`,
            keys: '3|three',
            a: `A caller sees no difference at all. Inside a put, step 7 reaches`
              + ` three and step 8 never goes past two.` })
          + stepRun(8)
          + p(`So why change it, if no caller can tell? Because of what the order`
            + ` means. In step 8 nothing is changed until it is known that the put`
            + ` goes ahead and what it will cost. Today a put always goes ahead.`
            + ` Unit six adds puts that can be refused, when an entry has a weight`
            + ` and may not fit at all, and a cache that has already inserted is`
            + ` then left over its limit with a refusal in its hand. The order`
            + ` chosen now is the one that survives that. The run above measured`
            + ` the peak with a key that asks the cache its size whenever the map`
            + ` hashes it; it is named beside the recording.`)
          + p(`Now watch the finished order work. Every frame below was recorded`
            + ` from the cache itself.`)
          + stepper({
            id: 'st-core',
            caption: 'Capacity two, seven operations.',
            tracks: [{ label: 'the finished cache', stage: S, rec: R('trace.json'),
              by: 'lab/u01/drivers/Trace.java' }],
            predicts: {
              2: { about: 'get a', keys: 'a|front|left|hot',
                q: 'After this read, which key is the hottest, and which one would'
                  + ' leave next?',
                a: 'a is the hottest; it was just read. b is now the coldest and'
                  + ' would leave next.' },
              3: { about: 'put c=3', keys: 'b',
                q: 'The cache is full and c is new. Which key leaves, and does it'
                  + ' leave before or after c goes in?',
                a: 'b leaves, and it leaves first: the eviction comes before the'
                  + ' insert.' },
              4: { about: 'get b', keys: 'null|miss|nothing',
                q: 'What does this return, and does the order of the list change?',
                a: 'null: b was evicted. A miss moves nothing.' },
              5: { about: 'put a=10', keys: 'no|nothing|none',
                q: 'The cache is full. Does this put evict anything? Where is a'
                  + ' afterwards?',
                a: 'Nothing leaves: a is already there, so this is an update. Its'
                  + ' value is replaced and it moves to the hot end.' },
              6: { about: 'put d=4', keys: 'c',
                q: 'Full again, and d is new. Which key leaves this time?',
                a: 'c. The update made a the hottest, which left c the coldest.' },
            },
          })
          + check({
            q: `The full test in step 8 is ${k('map.size() == capacity')}, not`
              + ` ${k('>=')}. Why is ${k('==')} enough?`,
            a: `Because the size can never be above the capacity: every put that`
              + ` would add an entry to a full cache makes room first, and the`
              + ` constructor refused a capacity below one. That "never above" is`
              + ` the second of the two rules that the section on testing checks.` })
          + say(`Put looks the key up. If the key is new and the cache is full it`
            + ` evicts the coldest, and only then updates or inserts, so nothing`
            + ` is changed before it is known the put goes ahead. Inside a put it`
            + ` never holds more than its capacity: at capacity two it peaked at`
            + ` ${n('2', S, R('s8.txt'))}, where insert-then-evict reached`
            + ` ${n('3', S, R('s8.txt'))}.`,
          { from: 'measured', stage: S, run: R('s8.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'result', kind: 'result', covers: ['K01', 'S6', 'S8'],
      short: 'The three files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they hold are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 8 is the product. Split by role into the folders a reviewer`
          + ` expects, it is three files, typed in this order: the node, the list,`
          + ` the cache. Then the entry file. Each is shown whole. Nothing in them`
          + ` is new; every line came out of a step above.`),
        defend({
          lead: ` Six things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the map's value is a node and not the value itself.`,
            `Why each node has two links and not one.`,
            `Why the list has a sentinel.`,
            `Why the list is a class of its own with a private sentinel.`,
            `Why a null value is refused.`,
            `Why put evicts before it inserts.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '8-11', text: `Step 4's node. One object per entry: the key, the`
            + ` value and two links. That, plus the map's own entry for the key, is`
            + ` what an entry costs in memory. This is read off the fields; no run`
            + ` measured bytes.` },
        ] }),
        flow(`The node has no behaviour. The list is next, because the cache`
          + ` cannot be typed without it.`),
        fileBench({ stage: S, file: 'models/NodeList.java', notes: [
          { lines: '10-16', text: `Step 5's sentinel and ring.` },
          { lines: '18-35', text: `Say it before typing it: "these three are`
            + ` constant time, four link writes each, no loop". Step 4 and step 5.` },
          { lines: '37-45', text: `Step 6: the two questions the cache asks,`
            + ` neither of which hands out the sentinel.` },
          { lines: '47-62', text: `Step 6: the walk. Linear, and only`
            + ` ${k('keys()')} and the test hook use it.` },
        ] }),
        flow(`With the list typed, the cache is short. Say each method's cost`
          + ` before you write it.`),
        table(['method', 'say this first', 'because'], [
          [k('get'), `constant time`, `one map lookup, one ${k('moveToFront')}`],
          [k('put'), `constant time`, `one map lookup, at most one eviction, one`
            + ` insert or update; each is a fixed number of link writes`],
          [k('size'), `constant time`, `the map's own count`],
          [k('keys'), `linear, and not on the hot path`, `it walks every node; a`
            + ` caller asks for it to look, not on every request`],
        ]),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '17-19', text: `The capacity (step 2), the map to nodes (step`
            + ` 4), the list (step 6). The steps declared the capacity`
            + ` ${k('final')}; this file does not, and nothing in this stage`
            + ` changes it.` },
          { lines: '21-26', text: `Step 7's refusal.` },
          { lines: '30-37', text: `Step 4's read, in step 6's words.` },
          { lines: '44-48', text: `Step 3 gave ${k('keys()')} its meaning, step 6`
            + ` its body.` },
          { lines: '52-55', text: `Step 7's refusal, before anything is touched.` },
          { lines: '56-61', text: `Step 8: make room first.` },
          { lines: '62-69', text: `Step 8: then update, or insert.` },
          { lines: '72-82', text: `Not from any step above: a test hook, typed`
            + ` last, and skipped in a room unless you are asked how you would`
            + ` test it. The next section is about it.` },
        ] }),
        flow(`Last, the entry file: what was asked for, as a numbered list, what`
          + ` was left out, one line per class, and a short demonstration.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '6-13', text: `The five requirements, numbered, so the`
            + ` demonstration can be read against them.` },
          { lines: '18-24', text: `The ledger: each class, the stage that added`
            + ` it, its job in a few words.` },
          { lines: '30-32', text: `The demonstration starts as the stepper above`
            + ` does: capacity two, then ${k('a')} and ${k('b')}.` },
        ] }),
        flow(`Run, it prints one line per operation, and the two refusals last.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'sheet', kind: 'result', covers: ['S1', 'S7'],
      short: 'How you would test it',
      nofig: 'the section is two runs and the files that made them; the state it'
        + ' talks about is the one the stepper above already draws',
      question: 'How do you know it is right?',
      parts: [
        p(`"How would you test it?" is asked of every design. The answer here has`
          + ` two parts: rules that must hold after every operation, and a second,`
          + ` much simpler cache to compare answers with. The simpler one is Java's own`
          + ` ${t('LinkedHashMap')}, a hash map that also remembers an order; a`
          + ` program that checks one thing against a trusted other is an`
          + ` ${t('oracle')}.`),
        { part: 'invariants', title: 'Two rules that must always hold',
          html:
          p(`An ${t('invariant')} is something that is true of the inside after`
            + ` every operation, whatever the operations were. This cache has two`
            + ` so far, and later units add to the same sheet.`)
          + table(['', 'the rule', 'what breaks it'], [
            [k('I1'), `the map and the list hold the same keys, each once`,
              `telling one of them about a change and not the other`],
            [k('I2'), `never more entries than the capacity`,
              `an insert with no room made for it`],
          ])
          + p(`To check them, something must see the inside. That is`
            + ` ${k('audit()')}: it copies the map's keys and the list's keys into`
            + ` a plain object. It is a test hook. It is the last thing typed, and`
            + ` in a timed round it is not typed at all unless testing comes up.`)
          + fileBench({ stage: S, file: 'models/Audit.java', notes: [
            { lines: '10-14', text: `A copy, so the sheet can read it without`
              + ` touching the cache.` },
          ] })
          + flow(`The sheet reads one of those copies and lists every rule it`
            + ` finds broken.`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '22-27', text: `${k('I1')}: the same number of keys, and the`
              + ` same keys.` },
            { lines: '29-32', text: `${k('I2')}.` },
          ] }) },

        { part: 'wrong', title: 'A wrong version, and what the sheet says about it',
          html:
          p(`Here is a mistake that is easy to make at speed: the eviction takes`
            + ` the victim out of the list and forgets to tell the map. One line`
            + ` is missing.`)
          + diffBench({
            broken: { stage: S, file: 'lab/u01/wrong/Cache.java', from: 56, to: 69,
              label: 'wrong: the map is never told' },
            fixed: { stage: S, file: 'services/Cache.java', from: 56, to: 70,
              label: 'the finished put' } })
          + predict({ id: 'p-wrong',
            q: `Capacity two, the wrong version: put ${k('a')}, put ${k('b')}, put`
              + ` ${k('c')}. What does ${k('size()')} say, which rules are broken,`
              + ` and what happens on ${k('get a')}?`,
            keys: '3|three|I1|both',
            a: `The size is three: the map still holds ${k('a')}. Both rules are`
              + ` broken. And ${k('get a')} finds ${k('a')}'s node in the map and`
              + ` tries to move it to the front, but that node left the list and`
              + ` its links were cleared, so it throws.` })
          + run({ stage: S, file: R('wrong.txt'),
            by: 'lab/u01/drivers/WrongRun.java' })
          + check({
            q: `The wrong version threw on ${k('get a')}. Which two lines, typed`
              + ` back in step 4, turned a silent wrong answer into an exception?`,
            a: `${k('node.prev = null')} and ${k('node.next = null')} at the end`
              + ` of ${k('unlink')}. Without them the removed node would still point`
              + ` at its old neighbours, and moving it "to the front" would quietly`
              + ` splice it back into the list.` }) },

        { part: 'oracle', title: 'A model too simple to be wrong',
          html:
          p(`The sheet says the inside is consistent. It does not say the answers`
            + ` are right. For that, run the same random operations on something`
            + ` that is known to be right and compare. Java has one:`
            + ` ${k('LinkedHashMap')} in access order, with`
            + ` ${k('removeEldestEntry')}, is a least recently used cache in five`
            + ` lines. (As an answer in a round it has traps of its own:`
            + ` ${c3('u04', 'library', 'the five-line answer')}.)`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '22-25', text: `Fixed seeds, so every run is the same run.` },
            { lines: '65-75', text: `The model: a ${k('LinkedHashMap')} that`
              + ` drops its eldest entry when it is over the capacity.` },
            { lines: '76-97', text: `Each operation goes to both. A get must give`
              + ` the same answer, and after every operation the two must hold the`
              + ` same keys in the same order. Then the sheet is read.` },
            { lines: '104-131', text: `A second run with every concern the stage`
              + ` has switched on. In this stage that is the same cache again; it`
              + ` grows as the units add concerns.` },
          ] })
          + flow(`Six seeds, three thousand operations each, on both runs:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + p(`What this does not show: that ${k('get')} and ${k('put')} are`
            + ` constant time (it compares answers, not cost; step 3 and step 4`
            + ` counted the cost), and anything about two threads at once, which`
            + ` is a later unit. For the named edges and the tests an interviewer`
            + ` expects to hear:`
            + ` ${c3('u02', 'testing', 'how you would test it')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'names', kind: 'result', covers: ['K01'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this code use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage. There is no interface for the eviction rule yet,`
          + ` because there is one rule; the next unit takes that out of the`
          + ` working cache.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Sentinel node`,
            `${k('NodeList.head')}, and the two lines of its constructor`,
            `"A dummy node closes the list into a ring, so insert and remove have`
            + ` no empty-list case."`,
            `the special cases went from ${n('3', S, R('branches.txt'))} to`
            + ` ${n('0', S, R('branches.txt'))}`,
            `a structure with a great many tiny lists, where one extra node each`
            + ` adds up`],
          [`Encapsulation`,
            `${k('NodeList')}: ${k('head')} is private; callers get`
            + ` ${k('last()')} and ${k('coldFirst()')}`,
            `"The list hides how it is linked. The cache cannot reach the`
            + ` sentinel, so it cannot mistake it for an entry."`,
            `${n('12', S, R('pointers.txt'))} lines of pointer work left`
            + ` ${k('Cache')}; the compiler named the three places that had`
            + ` reached in`,
            `a throwaway single-file answer where the list has exactly one caller`
            + ` and five minutes are left`],
          [`Iterator`,
            `${k('NodeList.coldFirst()')}`,
            `"The list hands out its nodes in order without showing how it walks`
            + ` them."`,
            `${k('keys()')} and ${k('audit()')} are a ${k('for')} loop each`,
            `on a hot path: it allocates an object per walk`],
          [`Single responsibility`,
            `${k('Cache')} against ${k('NodeList')}`,
            `"The cache decides what happens; the list knows how the pointers`
            + ` move. Each has one reason to change."`,
            `a change of pointer layout touches one file`,
            `splitting further than the reasons to change: a class per method`
            + ` helps nobody`],
          [`Fail fast`,
            `the two ${k('throw')} lines: the constructor and the top of`
            + ` ${k('put')}`,
            `"Bad input is refused at the door, before anything is stored."`,
            `step 7's run: four inputs refused, nothing stored`,
            `input from outside that is expected to be bad now and then; that`
            + ` wants a result, not an exception`],
        ]),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'rebuild', kind: 'practice', covers: ['K01'],
      short: 'Rebuild it cold',
      nofig: 'a drill: the reader produces the code, so nothing is drawn for them',
      question: 'Can you build it from an empty folder in forty minutes?',
      parts: [
        ladder([
          { name: 'Read', text: ' the eight steps above, each with its run.' },
          { name: 'Fill in', text: ' put, with its six deciding lines blank.' },
          { name: 'Cold', text: ' the whole core from an empty folder, on a clock.' },
        ]),
        p(`First the method that carries the unit. Six lines are blank. Type them`
          + ` from memory.`),
        completion({ stage: S, file: 'services/Cache.java', from: 52, to: 70,
          blank: [57, 58, 59, 60, 64, 68],
          hint: 'Make room first: test, victim, list, map. Then one line in each arm.' }),
        p(`Then the whole thing. The path is the one you just read, and following`
          + ` it is the point: each step compiles and runs before the next begins,`
          + ` so you are never more than a few lines from something that works.`),
        steps([
          `A map, ${k('get')}, ${k('put')}, ${k('size')}. Run it.`,
          `A capacity. Say aloud: "something must leave, and I need the order of`
            + ` use to pick it."`,
          `Say aloud why a list of keys is linear per read. Do not type it.`,
          `${k('Node')} with ${k('prev')} and ${k('next')}; the map points at`
            + ` nodes.`,
          `${k('NodeList')}: the sentinel, ${k('addFirst')}, ${k('unlink')},`
            + ` ${k('moveToFront')}.`,
          `${k('last()')}, ${k('hotter()')}, ${k('coldFirst()')}; then`
            + ` ${k('Cache')} with ${k('get')}, ${k('size')}, ${k('keys')}.`,
          `The refusals: capacity below one, null key, null value.`,
          `${k('put')}: evict if new and full, then update or insert.`,
        ]),
        cold({
          minutes: 40, stage: S, grader: 'lab/u01/drill/grade.sh',
          prompt: `From an empty folder, ${k('prep/drills/u01')}, write`
            + ` ${k('models/Node.java')}, ${k('models/NodeList.java')} and`
            + ` ${k('services/Cache.java')}. Say the cost of ${k('get')} and`
            + ` ${k('put')} aloud before you type each. No notes, no page.`,
          print: [
            'An in-memory cache, Cache&lt;K, V&gt;, in package services.',
            'new Cache(capacity): a capacity below one is refused.',
            'get(key) returns the value, or null when the key is not there.',
            'put(key, value) stores it. A null key or a null value is refused.',
            'It holds at most capacity entries. A put of a new key into a full'
              + ' cache first evicts the least recently used entry.',
            'A get, and a put of a key already there, both count as a use.',
            'size() is the number of entries. keys() is the keys, coldest first.',
            'get and put are constant time.',
          ],
        }),
        p(`Run the grader from the stage folder,`
          + ` ${k('prep/code/stages/stage-01-core')}. It reads your folder through`
          + ` the constructor, ${k('get')}, ${k('put')}, ${k('size')} and`
          + ` ${k('keys')} only, so how you built the inside is yours. Its last`
          + ` check is the comparison with the ${k('LinkedHashMap')} model. This is`
          + ` what it prints for the finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u01/drill/grade.sh' }),
        p(`It cannot see whether your ${k('get')} is constant time; a rebuild with`
          + ` the order in an array list would pass it. That part you check`
          + ` yourself: there is no loop in ${k('get')} or ${k('put')}.`),
      ],
    },
  ],

  card: {
    one: 'A hash map from key to node, and the nodes in a doubly linked list around'
      + ' one sentinel, kept in order of use.',
    say: '"Get is a lookup and a move to the front. Put looks the key up; if it is new'
      + ' and the cache is full it evicts the coldest; then it updates or inserts.'
      + ' Both are constant time."',
    carries: 'The node, the list and the order of put are never reshaped. Every'
      + ' later unit adds to these three files.',
    reverses: 'Nothing yet: this is the first unit. The next one takes the choice of'
      + ' victim out of the cache.',
  },
};
