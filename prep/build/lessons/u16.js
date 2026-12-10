'use strict';
// Unit 16: four cards on the finished cache. Two prompts that never say "cache"
// (push / pull; the first user seen once), one cache with a time to live and no
// capacity (the expiring counter), and "write the tests". No stage: the product is
// design/final, copied into prep/drills/u16/<card>/, and each card's answer, wrong
// version, grader and recordings live in that folder's lab/u16/. The first card is
// worked on the page and then rebuilt from memory; the other three are attempted cold
// first, and their landing is read after the grader's verdict.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold,
} = require('../dsl');

// A card folder, as the page system addresses it (relative to prep/code/stages).
const CARD = name => '../../drills/u16/' + name;
const PP = CARD('push-pull');
const FO = CARD('first-once');
const EX = CARD('expiring');
const TS = CARD('tests');
const FINAL = '../../../design/final';
const R = name => 'lab/u16/runs/' + name;
const GRADER = 'lab/u16/drill/grade.sh';
const RUNNER = 'lab/u16/run-all.sh';
// What the reader sees is the path from the prep's own root, not the page system's.
const shown = html => html.split('>../../drills/u16/').join('>prep/drills/u16/');
const N = (value, card, file) => n(value, card, R(file));
const RUN = (card, file, by, opts) => shown(run({ stage: card, file: R(file), by,
  ...(opts || {}) }));
const FILE = o => shown(fileBench(o));
const SAY = (text, card, file) => shown(say(text,
  { from: 'measured', stage: card, run: R(file) }));
const part = (name, title, html) => ({ part: name, title, html });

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

const figDisguise = figure({
  svg: `<svg viewBox="0 0 720 236" role="img" aria-label="The words of the push and
 pull prompt on the left, and on the right the part of the cache each one is. Push
 is put. Pull is get. Ids always increase means the order of arrival is the order of
 the ids, which is the first in first out rule. The limit, which the prompt does not
 mention, is the capacity.">
 ${ARROW('dg')}${SVG_G}
 <text x="30" y="24" font-weight="600">what the prompt says</text>
 <text x="400" y="24" font-weight="600">what it is, in the cache you have</text>
 ${box(30, 38, 250, 34)}<text x="44" y="60" ${MONO}>push(id, data)</text>
 ${box(400, 38, 290, 34)}<text x="414" y="60" ${MONO}>put(key, value)</text>
 ${line(280, 55, 394, 55, 'dg')}
 ${box(30, 84, 250, 34)}<text x="44" y="106" ${MONO}>pull(id)</text>
 ${box(400, 84, 290, 34)}<text x="414" y="106"><tspan ${MONO}>get(key)</tspan>: one map lookup</text>
 ${line(280, 101, 394, 101, 'dg')}
 ${box(30, 130, 250, 34)}<text x="44" y="152">"ids always increase"</text>
 ${box(400, 130, 290, 34)}<text x="414" y="152">arrival order is id order: rule FIFO</text>
 ${line(280, 147, 394, 147, 'dg')}
 ${box(30, 176, 250, 34, 'stroke-dasharray="5 4"')}<text x="44" y="198">a limit (not said: you ask)</text>
 ${box(400, 176, 290, 34)}<text x="414" y="198">the capacity; the cold end leaves</text>
 ${line(280, 193, 394, 193, 'dg')}
 </g></svg>`,
  caption: `Every word of the prompt is a part you have already built. The dashed box
is the one the prompt left out, and it is the one that makes this a cache.`,
});

const figExpiry = figure({
  svg: `<svg viewBox="0 0 720 226" role="img" aria-label="A time line with three keys.
 Key a was hit once and its time ran out before now; it is drawn dashed because it is
 still in the map. Key b was hit twice, and the second hit started its time again, so
 it is live now. Key c was hit once, recently, and is live. A vertical line marks
 now.">
 ${ARROW('ex')}${SVG_G}
 ${line(60, 186, 690, 186, 'ex')}
 <text x="60" y="206">tick 0</text><text x="290" y="206">tick 10</text>
 <text x="530" y="206">tick 20</text>
 ${line(60, 182, 60, 190)}${line(300, 182, 300, 190)}${line(540, 182, 540, 190)}
 <text x="20" y="54" ${MONO}>a</text>
 ${line(60, 50, 300, 50, null, 'stroke-dasharray="5 4" stroke-width="3"')}
 <text x="72" y="40">hit once; its time ran out at tick 10</text>
 <text x="20" y="104" ${MONO}>b</text>
 ${line(108, 100, 252, 100, null, 'stroke-width="1"')}
 ${line(252, 100, 492, 100, null, 'stroke-width="3"')}
 <text x="120" y="90">hit</text><text x="262" y="90">hit again: its time starts again</text>
 <text x="20" y="154" ${MONO}>c</text>
 ${line(348, 150, 588, 150, null, 'stroke-width="3"')}
 <text x="470" y="140">hit once, live</text>
 ${line(396, 22, 396, 186, null, 'stroke-dasharray="2 4"')}
 <text x="404" y="30">now</text>
 <text x="404" y="62">a: expired, and still in the map</text>
 </g></svg>`,
  caption: `A drawing of the idea, not a measurement. Two keys are live at "now". The
map still holds three, because nothing has looked at the dashed one since its time ran
out. The run below counts exactly that gap.`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 60,

  lede: `Four prompts, a quarter of an hour each, on the cache you finished. Two of
them never say the word cache. One is a cache with a time to live and no limit on
its size. The last one is "write the tests". For each you write a small class, a
grader runs it, and only then do you read how it lands on the code you already
have.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'disguise', kind: 'mechanism', covers: ['K19'],
      short: 'A cache under another name',
      question: 'The prompt never says "cache". How do you see one?',
      parts: [
        p(`An interviewer does not always say "design a cache". Sometimes the prompt`
          + ` is a small story with two method names, and the cache is underneath.`
          + ` If you see it, the round is short: you already have the structure, and`
          + ` every follow-up is something you have built. If you do not, you design`
          + ` from nothing, under a clock. The earlier preparation built`
          + ` ${c3('u45', 'disguise', 'two other disguised openings')}; this unit`
          + ` adds three more, and lands each one on the finished cache.`),
        p(`Start with one. The interviewer says, and nothing more:`),
        `<blockquote><p>"Write ${k('push(id, data)')} and ${k('pull(id)')}. Ids`
          + ` always increase."</p></blockquote>`,
        predict({
          id: 'u16-p1', keys: 'limit|capacity|full|how many|size|memory|bound',
          q: `The prompt leaves out the one thing that decides the whole design.`
            + ` What is it?`,
          a: `A limit. Nothing can hold every id ever pushed, so there is a number`
            + ` it keeps, and at that number something has to leave. "Which one`
            + ` leaves" is the design. The prompt hides it; you have to ask.` }),
        decisions({
          title: 'What the prompt hides, and what this answer decides',
          rows: [
            ['How many does it keep?', 'A capacity, given when it is created.',
              'the fourth check of the grader'],
            ['When it is full, which id leaves?',
              'The smallest id held. A pull does not protect an id.',
              'the third and eighth checks'],
            ['Does a pull take the data out?', 'No. It can be pulled again.',
              'the fifth check'],
            ['An id that never went in, or has left?', `${k('null')}.`,
              'the second check'],
            ['An id that does not go up?',
              'Refused with an exception, and nothing changes.',
              'the sixth and seventh checks'],
            ['Is it called from more than one thread?', 'Yes.',
              `${k('synchronized')} on ${k('push')}; the cache locks itself`],
          ],
          where: `How these are asked for in the room is rehearsed with the other`
            + ` disguised openings, in`
            + ` ${c3('u45', 'gauntlet', 'the follow-up gauntlet')}. Here they are`
            + ` fixed, so that a grader can hold you to them.`,
        }),
        part('grow', 'From a map to the thing you already have', [
          p(`Grow it the way you grew the cache. The simplest thing that runs is a`
            + ` map from id to data. It answers ${k('pull')} in one step. Give it`
            + ` a limit of ${g(3)} and push four ids: it holds four, because a map`
            + ` has no idea which one should go.`),
          p(`So add the decision: when it is full, find the smallest id and remove`
            + ` it. That is correct. It also looks at every id it holds, on every`
            + ` push.`),
          predict({
            id: 'u16-p2', keys: 'first|oldest|arriv|earliest|order|queue|fifo',
            q: `Ids only go up. So which id is the smallest one held, said in`
              + ` terms of WHEN it arrived? And what does that let you drop?`,
            a: `The smallest id is the one that arrived first. So "smallest id" and`
              + ` "oldest arrival" are the same entry, and you never need to search`
              + ` or sort: keep the entries in the order they arrived and take from`
              + ` the old end. A map, plus the entries in a list in arrival order,`
              + ` with one end that leaves when full. You built that in unit one,`
              + ` and unit two gave it the rule "first in, first out" by name.` }),
          RUN(PP, 'grow.txt', 'lab/u16/drivers/Grow.java'),
          p(`Read the three steps against each other. The search looked at`
            + ` ${N('90,000', PP, 'grow.txt')} ids over a thousand pushes: a`
            + ` hundred for every push once it was full. The cache looked at`
            + ` ${N('0', PP, 'grow.txt')}, kept the same ${N('100', PP, 'grow.txt')}`
            + ` ids, and told a listener about each of the`
            + ` ${N('900', PP, 'grow.txt')} it dropped, smallest first. That last`
            + ` line is free: it is the removal listener of unit five, and nobody`
            + ` asked for it yet.`),
          figDisguise,
        ].join('\n')),
        part('signs', 'Three signs that it is a cache', [
          p(`Now the general test, after the case. A prompt is a cache underneath`
            + ` when it shows these three things, whatever names it uses.`),
          table(['the sign', 'push / pull', 'first user seen once',
            'the expiring counter'], [
            ['Something is found by a key, in one step.', 'pull(id)',
              'has this user visited?', 'this key\'s count'],
            ['The entries are kept in an order, and one can be taken out of the'
              + ' middle or off an end.', 'order of arrival',
              'order of first visit', 'order of deadlines'],
            ['Something makes an entry leave.', 'a limit',
              'a second visit', 'a deadline'],
          ]),
          p(`The third row is where the disguises differ, and it tells you which`
            + ` part of the cache does the work: the capacity and the rule; a plain`
            + ` ${k('remove(key)')} that you call yourself; or the time to live.`
            + ` When you see the three signs, say "this is a cache", name what`
            + ` makes an entry leave, and write a small class that gives the cache`
            + ` the interviewer's names.`),
        ].join('\n')),
        part('answer', 'The answer: one small class, and no change to the cache', [
          p(`Here is the whole answer. The notes say what each part is for.`),
          FILE({
            stage: PP, file: 'lab/u16/reference/PushPull.java',
            notes: [
              { lines: '10-11', text: `One cache, and the last id seen. There is`
                + ` no list here and no "oldest" pointer: the order is the`
                + ` cache's job.` },
              { lines: '13-16', text: `The one decision. ${k('"FIFO"')} is looked`
                + ` up by ${k('Policies.byName')}; under that rule a read moves`
                + ` nothing, so the cold end is always the first arrival, which is`
                + ` the smallest id.` },
              { lines: '18-25', text: `The check and the put are two steps, so`
                + ` they share one ${k('synchronized')}: two threads cannot both`
                + ` pass the check with the same id. The put comes before`
                + ` ${k('last = id')}: if the cache refuses (null data), the last`
                + ` id has not moved.` },
              { lines: '27-30', text: `A pull is a ${k('get')}. It needs no lock`
                + ` of its own; the cache has one inside.` },
            ],
          }),
          p(`A class like this has a name. An ${t('adapter')} gives an existing`
            + ` class the method names a caller wants, and adds no behaviour of`
            + ` its own beyond the translation. ${k('PushPull')} is one: it`
            + ` <em>has</em> a cache (composition; it does not extend it), and it`
            + ` chooses the eviction rule by name, which is the Strategy seam of`
            + ` unit two doing what it was built for. It would be the wrong choice`
            + ` if the prompt needed behaviour the cache does not have; then the`
            + ` change belongs in the cache, at a seam, as the next card shows.`),
          p(`How much of the cache changed for this card? The folder is a copy of`
            + ` the final solution; this compares the two.`),
          RUN(PP, 'diff.txt', '../record.js'),
        ].join('\n')),
        part('reflex', 'The answer most people give: "it is an LRU cache"', [
          p(`The reflex is half right. It is a cache. But the cache you reach for`
            + ` by habit moves an entry to the hot end when it is read, and this`
            + ` prompt said the smallest id leaves. The wrong version differs in`
            + ` the constructor and nowhere else.`),
          shown(diffBench({
            broken: { stage: PP, file: 'lab/u16/wrong/PushPull.java',
              label: 'the reflex', word: 'the reflex' },
            fixed: { stage: PP, file: 'lab/u16/reference/PushPull.java',
              label: 'the answer', word: 'the answer' },
          })),
          predict({
            id: 'u16-p3', keys: '20|twenty|b|second',
            q: `Capacity ${g(3)}; ids ${g(10)}, ${g(20)}, ${g(30)} are pushed.`
              + ` Id ${g(10)} is pulled twice, then ${g(40)} is pushed. Under the`
              + ` reflex version, which id leaves? Under the answer?`,
            a: `The reflex version drops ${g(20)}: the pulls made ${g(10)} the`
              + ` most recently used, so ${g(20)} became the coldest. The answer`
              + ` drops ${g(10)}, the smallest id, as the prompt said.` }),
          RUN(PP, 'grade-wrong.txt', RUNNER),
          p(`Seven checks pass, which is why this version survives a quick demo.`
            + ` The two that fail are the two where an id is pulled and a later`
            + ` push needs room.`),
          check({
            q: `The interviewer now says: "actually, a pull SHOULD keep an id`
              + ` alive." What do you change, and what does that cost?`,
            a: `One word: ${k('.policy("LRU")')}, or leave the rule out, since it`
              + ` is the default. The reflex version becomes the right one.`
              + ` Nothing else moves, because which entry is coldest was never`
              + ` this class's business. That is the sentence to say: "the rule`
              + ` is a constructor argument; tell me which one you want."` }),
          check({
            q: `What would make this NOT a cache with the first-in-first-out`
              + ` rule?`,
            a: `Two things. If a pull took the data out, and pulls came in id`
              + ` order, it would be a plain queue: ${k('ArrayDeque')}, no map.`
              + ` And if ids could arrive out of order, "smallest id" would no`
              + ` longer be "first arrival"; you would need the entries sorted by`
              + ` id (a ${k('TreeMap')}), and each push would cost ${k('O(log n)')}`
              + ` instead of ${k('O(1)')}. "Ids always increase" is the sentence that`
              + ` buys the ${k('O(1)')}, so say that you are relying on it.` }),
          SAY(`"This is a cache under other names: push is put, pull is get, and`
            + ` because ids only go up, the smallest id is the first arrival, so`
            + ` the rule is first in, first out. A search for the smallest id`
            + ` looked at ${N('90,000', PP, 'grow.txt')} ids over a thousand`
            + ` pushes; the list looks at none."`, PP, 'grow.txt'),
        ].join('\n')),
        part('rep1', 'Your turn: the same class, from memory', [
          p(`First with five lines blanked. Then on the clock, with the page`
            + ` scrolled away.`),
          shown(completion({ stage: PP, file: 'lab/u16/reference/PushPull.java',
            from: 9, to: 35, blank: [15, 20, 23, 24, 29],
            hint: 'Each blank is one line of the file above.' })),
          p(`Now cold. Work in ${k('prep/drills/u16/push-pull')}: the cache is`
            + ` there, whole. Write ${k('attempt/PushPull.java')}, with no package`
            + ` line.`),
          cold({
            minutes: 15, stage: PP, grader: GRADER,
            prompt: `From the folder ${k('prep/drills/u16/push-pull')}: write`
              + ` ${k('attempt/PushPull.java')}. Say aloud, before you type, the`
              + ` three signs and which rule you will name.`,
            print: [
              'new PushPull(int capacity)',
              'push(long id, String data): ids only go up. An id that is not'
                + ' larger than the last one pushed: IllegalArgumentException,'
                + ' and nothing changes.',
              'pull(long id): the data, or null if the id was never pushed or'
                + ' has been dropped. A pull takes nothing out.',
              'When it is full, the smallest id leaves, however often it was'
                + ' pulled.',
              'size(): how many ids are held.',
              'It is used from more than one thread.',
            ],
          }),
          p(`This is what the grader prints for the answer above:`),
          RUN(PP, 'grade-reference.txt', GRADER),
          shown(defend({
            lead: ` Four decisions so far. Defend each one aloud, as if asked`
              + ` "why?":`,
            items: [
              'Why a cache, and not a sorted map?',
              'Why first in, first out, and not least recently used?',
              `Why is ${k('push')} synchronized when the cache already has a`
                + ` lock?`,
              'Why a class around the cache, and not a subclass of it?',
            ],
          })),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'firstonce', kind: 'mechanism', covers: ['K19'],
      short: 'The first user seen once',
      question: 'Record a visit. Who is the first user that has come exactly once?',
      parts: [
        `<blockquote><p>"Users visit a site. Write ${k('visit(user)')}, and`
          + ` ${k('firstOnce()')}: the first user who has visited exactly`
          + ` once."</p></blockquote>`,
        predict({
          id: 'u16-p4', keys: 'second|again|visit|remove|leave|came back|repeat',
          q: `Look for the three signs. Found by a key: yes, "has this user`
            + ` visited?". Kept in an order: yes, the order of first visits. So`
            + ` what makes an entry LEAVE here? It is not a limit.`,
          a: `A second visit. The entry leaves because you take it out by its`
            + ` key, from wherever it is in the order. So this is a cache with no`
            + ` capacity at all, used for the two things it does in ${k('O(1)')}: find`
            + ` an entry by key, and unlink it from the middle of a list.` }),
        decisions({
          title: 'What the prompt hides, and what this answer decides',
          rows: [
            ['A user visits a third time. Are they "once" again?',
              'No. A user who came back is out for good.',
              'the fifth and seventh checks of the grader'],
            ['Nobody qualifies. What is returned?', `${k('null')}.`,
              'the first and sixth checks'],
            ['"First" by what?', 'By the time of the first visit.',
              'the second, third and fourth checks'],
            ['How many users?', 'No limit is given: it grows with the users.',
              'said aloud as the weak point; see below'],
            ['Is it called from more than one thread?', 'Yes.',
              `${k('synchronized')} on every method`],
          ],
          where: `The grader also replays twenty thousand seeded visits against`
            + ` a plain count of every user's visits; the two must agree.`,
        }),
        p(`Stop here and take it cold. Work in`
          + ` ${k('prep/drills/u16/first-once')}. The cache in that folder has one`
          + ` method the final cache does not: ${k('eldest()')}, the key that`
          + ` would be evicted first, or ${k('null')}. Why it is there is below;`
          + ` read on only after the grader has printed its verdict.`),
        cold({
          minutes: 15, stage: FO, grader: GRADER,
          prompt: `From the folder ${k('prep/drills/u16/first-once')}: write`
            + ` ${k('attempt/FirstOnce.java')}, with no package line. Say aloud`
            + ` what makes an entry leave, before you type.`,
          print: [
            'new FirstOnce()',
            'visit(String user): record one visit.',
            'firstOnce(): the user with exactly one visit whose visit was'
              + ' earliest, or null if there is none.',
            'waiting(): every user with exactly one visit, the earliest first,'
              + ' as a List<String>.',
            'A user who has visited twice never counts as "once" again.',
            'It is used from more than one thread.',
            'You may use Cache.eldest(): the key that would be evicted first.',
          ],
        }),
        part('after2', 'After your attempt: nine visits, one at a time', [
          p(`Step through nine visits to the reference answer. The boxes are the`
            + ` users who have come once, earliest on the left; underneath are`
            + ` the ones who came back.`),
          shown(stepper({
            id: 'st-firstonce',
            caption: 'Nine visits; who is first, and who has left the list.',
            tracks: [
              { label: 'the reference answer', stage: FO, rec: R('trace.json'),
                by: 'lab/u16/drivers/Trace.java' },
            ],
            predicts: {
              3: { about: 'visit bob', keys: 'ann|cy|middle|ann, cy',
                q: 'bob is in the middle of the list and visits again. What is'
                  + ' the list after this, and who is first?',
                a: 'ann, then cy; ann is still first. bob was unlinked from the'
                  + ' middle: the map found his node in one step and the list'
                  + ' closed over the gap.' },
              4: { about: 'visit ann', keys: 'cy',
                q: 'ann is first, and she visits again. Who is first now?',
                a: 'cy. The front of the list left, and the next one is the'
                  + ' front. Nothing was searched.' },
              6: { about: 'visit bob', keys: 'no|not|nothing|stays|out',
                q: 'bob visits a third time. He is not in the list any more.'
                  + ' Does he join at the back, as a new user would?',
                a: 'No. He is among the users who came back, so the visit'
                  + ' changes nothing. Without that set he would look new: that'
                  + ' is the wrong version below.' },
            },
          })),
          RUN(FO, 'trace.txt', 'lab/u16/drivers/Trace.java'),
        ].join('\n')),
        part('eldest', 'Why the cache gained one method', [
          p(`${k('firstOnce()')} needs the cold end of the order. The final`
            + ` cache can already tell you: ${k('keys()')} returns every key,`
            + ` coldest first, so ${k('keys().get(0)')} is the answer.`),
          predict({
            id: 'u16-p5', keys: 'all|every|100|hundred|n|whole',
            q: `A hundred thousand users have each come once. How many nodes`
              + ` does ${k('keys().get(0)')} walk to answer with one name?`,
            a: `All of them. It builds the whole list and then throws away`
              + ` everything but the first element.` }),
          RUN(FO, 'need.txt', 'lab/u16/drivers/Need.java'),
          p(`So the need is real: ${N('100,000', FO, 'need.txt')} nodes walked`
            + ` for one name. The piece that fixes it is small. The rule already`
            + ` offers its nodes coldest first, one at a time; ${k('eldest()')}`
            + ` takes the first and stops.`),
          shown(diffBench({
            broken: { stage: FINAL, file: 'services/Cache.java', from: 181, to: 191,
              label: 'the final cache', word: 'the final cache' },
            fixed: { stage: FO, file: 'services/Cache.java', from: 181, to: 205,
              label: 'this card', word: 'this card' },
          })),
          p(`That is the whole change to the product, counted against the final`
            + ` solution:`),
          RUN(FO, 'diff.txt', '../record.js'),
          p(`This is the Iterator pattern earning its place: ${k('coldFirst()')}`
            + ` hands out the order one node at a time without showing the list,`
            + ` so a caller that wants one node pays for one. It would be the`
            + ` wrong tool if the caller needed the count or the last element;`
            + ` an iterator can only be walked from its start. One honest`
            + ` limit: under the CLOCK rule, ${k('coldFirst()')} changes the`
            + ` rule's own marks as it walks, so ${k('eldest()')} there is not a`
            + ` pure question. Under the rule used here it is.`),
        ].join('\n')),
        part('answer2', 'The answer, and the version that forgets', [
          FILE({
            stage: FO, file: 'lab/u16/reference/FirstOnce.java',
            notes: [
              { lines: '13-15', text: `No capacity is set, so nothing is ever`
                + ` evicted: the only way out is ${k('remove')}. The value is`
                + ` unused; the cache is here for its map and its list.` },
              { lines: '17-24', text: `Three cases, in this order. Already came`
                + ` back: nothing. In the list: ${k('remove')} returns the value,`
                + ` which is how we know it was there, and the user is recorded`
                + ` as having come back. Otherwise new: joins at the hot end.` },
              { lines: '26-29', text: `The cold end is the earliest first`
                + ` visit, because under first in, first out nothing ever moves`
                + ` an entry.` },
              { lines: '31-34', text: `The whole list, for a caller who wants`
                + ` it. This one is ${k('O(n)')} and says so by returning a list.` },
            ],
          }),
          p(`The plausible wrong version has no set of users who came back. It`
            + ` reads well: "a second visit takes you out". It is right for two`
            + ` visits and wrong for three.`),
          shown(diffBench({
            broken: { stage: FO, file: 'lab/u16/wrong/FirstOnce.java',
              label: 'forgets who came back', word: 'the wrong version' },
            fixed: { stage: FO, file: 'lab/u16/reference/FirstOnce.java',
              label: 'the answer', word: 'the answer' },
          })),
          predict({
            id: 'u16-p6', keys: 'ann|back|again|new|first',
            q: `ann, bob and cy visit. Then ann, then cy, then ann again. What`
              + ` does the wrong version say ${k('waiting()')} is?`,
            a: `bob, then ann. Her third visit found her in neither place, so`
              + ` she joined as new. The right answer is bob alone.` }),
          RUN(FO, 'grade-wrong.txt', RUNNER),
          check({
            q: `The cache has its own lock. Why is every method of`
              + ` ${k('FirstOnce')} also ${k('synchronized')}?`,
            a: `Because ${k('visit')} reads the set, then changes the cache,`
              + ` then changes the set: three steps that must look like one.`
              + ` The cache's lock covers each call, not the gap between two`
              + ` calls. Two threads recording the same user's second and third`
              + ` visit could otherwise both find her in the list. It is the`
              + ` check-then-act of unit four, one level up.` }),
          check({
            q: `Where is this design weak? Name it before the interviewer`
              + ` does.`,
            a: `The set of users who came back only grows. With no limit given,`
              + ` that is the honest cost of "never once again". If memory were`
              + ` bounded you would have to give something up: forget old`
              + ` returners after a time to live (and accept that a very late`
              + ` third visit looks new), which is the next card's structure.` }),
          SAY(`"The once-only users are a cache with no capacity: the map finds`
            + ` a user, the list keeps first-visit order, and a second visit is a`
            + ` remove. The first of them is the cold end. Asking for it through`
            + ` the full key list walked ${N('100,000', FO, 'need.txt')} nodes;`
            + ` asking the rule for its first node walks`
            + ` ${N('1', FO, 'need.txt')}."`, FO, 'need.txt'),
          p(`What the grader prints for the answer:`),
          RUN(FO, 'grade-reference.txt', GRADER),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'expiring', kind: 'mechanism', covers: ['K19'],
      short: 'Expiry with no capacity',
      question: 'No limit on size, and every entry expires. How many are live now?',
      parts: [
        `<blockquote><p>"Count the hits for each key. A key that has not been hit`
          + ` for ten minutes stops counting. How many keys are active right`
          + ` now?"</p></blockquote>`,
        predict({
          id: 'u16-p7', keys: 'time|deadline|expire|ttl|ten minutes|clock',
          q: `The three signs again. Found by a key: this key's count. What`
            + ` makes an entry leave? And what is missing that every earlier`
            + ` cache in this prep had?`,
          a: `A deadline makes it leave: the time to live of unit three. What`
            + ` is missing is the capacity. Nothing is ever evicted for room;`
            + ` entries leave only because their time ran out. The cache was`
            + ` built so that "no capacity" is the default, and the time to`
            + ` live works without it.` }),
        decisions({
          title: 'What the prompt hides, and what this answer decides',
          rows: [
            ['Does a hit start the key\'s time again?',
              'Yes: the time counts from the last hit.',
              'the sixth check of the grader'],
            ['Does ASKING for a count start it again?', 'No.',
              'the seventh check'],
            ['An expired key\'s count?',
              'Zero. Its next hit starts again at one.', 'the fifth check'],
            ['Are the expired thrown away, or only hidden?',
              'Hidden from every answer at once; thrown away when counted.',
              'the fourth and ninth checks'],
            ['Whose clock? Does time only go forward?',
              `A ${k('Clock')} handed in; the grader moves it by hand, and`
                + ` only forward.`, 'every check: nothing waits'],
            ['How many keys?', 'No limit.', 'the eighth check'],
          ],
          where: `The mechanics of a deadline are in`
            + ` ${c3('u19', 'expiry', 'an entry that expires')}; here you only`
            + ` configure them.`,
        }),
        p(`Take it cold. Work in ${k('prep/drills/u16/expiring')}. Read on after`
          + ` the verdict.`),
        cold({
          minutes: 15, stage: EX, grader: GRADER,
          prompt: `From the folder ${k('prep/drills/u16/expiring')}: write`
            + ` ${k('attempt/ExpiringCounter.java')}, with no package line. Say`
            + ` aloud which two options of ${k('CacheBuilder')} you will set, and`
            + ` which one you will leave alone.`,
          print: [
            'new ExpiringCounter<K>(long ttl, Clock clock)',
            'hit(K key): count one more for the key and return the new count.'
              + ' The key stays live for ttl ticks from this hit.',
            'hits(K key): the key\'s count, or 0 if it has expired. Asking does'
              + ' not keep the key alive.',
            'live(): how many keys are live now.',
            'There is no limit on the number of keys.',
            'It is used from more than one thread.',
          ],
        }),
        part('after3', 'After your attempt: what size() says about the dead', [
          p(`The trap in this card is one line. With no capacity and a time to`
            + ` live, the obvious ${k('live()')} is ${k('cache.size()')}.`),
          figExpiry,
          predict({
            id: 'u16-p8', keys: '40|forty|all|still',
            q: `Forty keys are put, each live for ${g(10)} ticks. The clock`
              + ` moves ${g(10)} ticks. Nobody has called anything since. What`
              + ` does ${k('size()')} say?`,
            a: `Forty. An entry does not leave when its time runs out; it`
              + ` leaves when something looks. That is lazy expiry: cheap,`
              + ` because no thread watches the clock, and the price is that`
              + ` the map holds the dead until then.` }),
          RUN(EX, 'dead.txt', 'lab/u16/drivers/Dead.java'),
          p(`Three different things clear the dead, and the run shows each.`),
          table(['what clears them', 'how many', 'who pays', 'in the run'], [
            ['a read of that key', 'that one',
              `the reader, ${k('O(1)')}`,
              `${N('40', EX, 'dead.txt')} became ${N('39', EX, 'dead.txt')}`],
            ['any write', `at most ${N('16', EX, 'dead.txt')}`,
              'the writer, a bounded amount',
              `${N('39', EX, 'dead.txt')} became ${N('24', EX, 'dead.txt')},`
                + ` with the new key`],
            [`${k('sweep')}`, 'all that are due',
              `whoever calls it, ${k('O(log n)')} for each one cleared`,
              `${N('23', EX, 'dead.txt')} cleared; the true count,`
                + ` ${N('1', EX, 'dead.txt')}`],
          ]),
          p(`So ${k('size()')} is "how many the map holds", which is the live`
            + ` count only straight after a sweep. The piece that fixes`
            + ` ${k('live()')} is one call you already have: sweep, then size.`
            + ` The depth on the three ways out is in`
            + ` ${c3('u21', 'removal', 'the sweeper and the heap')}.`),
        ].join('\n')),
        part('answer3', 'The answer: two options set, one left alone', [
          FILE({
            stage: EX, file: 'lab/u16/reference/ExpiringCounter.java',
            notes: [
              { lines: '13-16', text: `A time to live and a clock. No`
                + ` ${k('capacity(...)')}: the default is "no limit", and`
                + ` nothing is ever evicted. Expire-after-write means every`
                + ` write starts the time again.` },
              { lines: '18-21', text: `A counter is ${k('compute')}: read the`
                + ` count, add one, store it only if nobody else wrote in`
                + ` between, else try again. Two threads hitting one key cannot`
                + ` lose a hit. The store is a write, so the key's time starts`
                + ` again.` },
              { lines: '23-27', text: `${k('peek')}, not ${k('get')}: a`
                + ` question must not count as a use. An expired key is found`
                + ` dead here and reads as zero.` },
              { lines: '29-33', text: `Clear everything that is due, then`
                + ` count. Two calls, so the answer is true for a moment between`
                + ` them; a hit on another thread can land just after. Say so.` },
            ],
          }),
          p(`The wrong version differs in ${k('live()')} alone.`),
          shown(diffBench({
            broken: { stage: EX, file: 'lab/u16/wrong/ExpiringCounter.java',
              label: 'counts the map', word: 'the wrong version' },
            fixed: { stage: EX, file: 'lab/u16/reference/ExpiringCounter.java',
              label: 'the answer', word: 'the answer' },
          })),
          predict({
            id: 'u16-p9', keys: '9985|9,985|sixteen|16|almost|nearly',
            q: `Ten thousand keys expire. Then one new key is hit. The right`
              + ` answer to ${k('live()')} is one. What does the wrong version`
              + ` say? (A write clears at most sixteen of the dead.)`,
            a: `Ten thousand, less the sixteen that the hit's own write`
              + ` cleared, plus the new key. With a handful of keys the write`
              + ` clears them all and the wrong version looks right, which is`
              + ` why it passes seven of the nine checks.` }),
          RUN(EX, 'grade-wrong.txt', RUNNER),
          p(`The grader's last check reads ${N('9985', EX, 'grade-wrong.txt')}`
            + ` where one key was live.`),
        ].join('\n')),
        part('window', 'One push further: the time must count from the FIRST hit', [
          p(`Be ready for the follow-up that changes one word (this is this`
            + ` preparation's own push past the first answer, not a counted`
            + ` interview question): the count must end ten ticks`
            + ` after the key's first hit, however many hits follow. Under the`
            + ` answer above, every hit starts the time again, so a key hit`
            + ` often never expires.`),
          check({
            q: `Which seam takes this change, and how many files of the cache`
              + ` change?`,
            a: `The expiry rule of unit three, ${k('ExpiryPolicy')}. Its`
              + ` ${k('afterUpdate')} is asked for the new deadline on every`
              + ` write; a rule that returns the deadline it was given keeps the`
              + ` first one. One new class of three short methods, handed to`
              + ` ${k('CacheBuilder.expiry(...)')}. No file of the cache`
              + ` changes.` }),
          RUN(EX, 'window.txt', 'lab/u16/drivers/Window.java'),
          p(`Same three hits. When a write starts the time again the third hit`
            + ` counts ${N('3', EX, 'window.txt')}; when the first deadline`
            + ` stands, the key has expired by then and the third hit is a new`
            + ` first: ${N('1', EX, 'window.txt')}. The rule class is inside the`
            + ` driver, ${k('lab/u16/drivers/Window.java')}.`),
          check({
            q: `Nobody calls ${k('live()')} for a day, and hits keep arriving`
              + ` for new keys only. Does the map grow without bound?`,
            a: `No, but only because every hit is a write, and a write clears`
              + ` up to sixteen of the dead. If hits stopped, the dead would`
              + ` stay until the next call. To bound that without a caller,`
              + ` ${k('CacheBuilder.sweepEvery(millis)')} starts the sweeper`
              + ` thread of unit four. The trade is a thread against a bound on`
              + ` memory; say which one the interviewer's numbers need.` }),
          SAY(`"No capacity and a time to live is still my cache: a counter is`
            + ` compute, and the live count is sweep, then size. Size alone`
            + ` counts the dead: in one run it said`
            + ` ${N('40', EX, 'dead.txt')} with nothing live, and`
            + ` ${N('24', EX, 'dead.txt')} with one."`, EX, 'dead.txt'),
          p(`What the grader prints for the answer:`),
          RUN(EX, 'grade-reference.txt', GRADER),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'tests', kind: 'mechanism', covers: ['S1', 'K19'],
      short: 'Write the tests',
      nofig: 'the picture is the table the run prints: seven mistakes down the side,'
        + ' three layers of tests across, yes or no in each cell',
      question: '"Now write the unit tests for it." Which tests, and in what order?',
      parts: [
        p(`This one is asked of every design, and it is graded on what your tests`
          + ` would have caught, not on how many there are. You have carried an`
          + ` answer since unit one: the invariant sheet and the random-operation`
          + ` oracle in every stage. The spoken version is in`
          + ` ${c3('u02', 'testing', 'how you would test it')}, and the five`
          + ` edges it starts from are in`
          + ` ${c3('u02', 'edges', 'the edges that decide the round')}. Here you`
          + ` write the file.`),
        `<blockquote><p>"Write the unit tests for your cache. No test library;`
          + ` a ${k('main')} is fine."</p></blockquote>`,
        predict({
          id: 'u16-p10', keys: 'update|read|remove|null|expire|capacity|full|miss',
          q: `Before any code: name six edges of a least-recently-used cache.`
            + ` An edge is one rule a wrong cache would break.`,
          a: `A miss returns null. Full: the least recently used leaves, and the`
            + ` size never passes the capacity. A read is a use. An update is a`
            + ` use, and evicts nobody. A removed entry gives its room back. A`
            + ` null key is refused and nothing changes. An entry is live one`
            + ` tick before its deadline and gone at it. A capacity of one.` }),
        decisions({
          title: 'What the prompt hides, and what this answer decides',
          rows: [
            ['With a test library?', `No: a ${k('check')} that counts, and an`
              + ` exit code. Zero means every check passed.`,
              'the grader reads the exit code and nothing else'],
            ['How is time tested without waiting?',
              `The clock is handed in; the test moves a ${k('ManualClock')}.`,
              'the last two edge checks'],
            ['How do you know the expected answers are right?',
              'A model that cannot be wrong, run beside the cache.',
              'the replay and the random layer'],
            ['Threads?', 'Not in this file. Said aloud, with where it is done.',
              'see the last question of this section'],
          ],
          where: `The grader runs your tests once on the cache, where they must`
            + ` pass, and once on each of seven broken caches, where they must`
            + ` fail. Each broken cache is the real one with one plausible`
            + ` mistake.`,
        }),
        p(`Take it cold. Work in ${k('prep/drills/u16/tests')}. The grader`
          + ` compiles eight caches, so it takes about half a minute. Read on`
          + ` after the verdict.`),
        cold({
          minutes: 15, stage: TS, grader: GRADER,
          prompt: `From the folder ${k('prep/drills/u16/tests')}: write`
            + ` ${k('attempt/CacheTests.java')}, with no package line. Say the`
            + ` edges aloud first; then write one check for each.`,
          print: [
            'One file, CacheTests.java, with a main. Exit code 0 when every'
              + ' check passed; 1 when any failed.',
            'Test services.Cache: new Cache<>(capacity) is least recently'
              + ' used; put, get, peek, remove, size, keys().',
            'For time: new CacheBuilder<K, V>().capacity(n).clock(clock)'
              + '.build(), put(key, value, ttl), and models.ManualClock'
              + ' with advance(ticks).',
            'You may use lab.oracle.Invariants.check(cache.audit()): the list'
              + ' of broken invariants, empty when none is.',
            'Your tests must pass on the cache as it is, and fail on each of'
              + ' seven caches with one mistake in them.',
          ],
        }),
        part('after4', 'After your attempt: three layers, and what each one catches', [
          p(`The reference tests have three layers. They are different kinds of`
            + ` test, and they catch different mistakes.`),
          table(['the layer', 'what it is', 'what it knows', 'what it costs to'
            + ' write'], [
            ['edges', 'One short test for each rule, named for the rule.',
              'Only the mistakes you thought of.',
              'A few lines each. Start here: it is what the interviewer reads.'],
            ['a replay against a model',
              `A fixed script of operations run on the cache and on a`
                + ` ${k('LinkedHashMap')} in access order; they must agree`
                + ` after every step.`,
              'Nothing about any mistake. It knows what the right answer is.',
              'The model is eight lines. The script is one array.'],
            ['random operations',
              'Twenty thousand seeded operations against the same model, with'
                + ' the invariant sheet read after each.',
              'The same, over sequences nobody would think to write.',
              'Ten more lines, once the replay exists.'],
          ]),
          predict({
            id: 'u16-p11', keys: 'time|expire|clock|deadline|ttl',
            q: `One of the seven mistakes gets past BOTH the replay and the`
              + ` random layer. The model is a ${k('LinkedHashMap')}. What kind`
              + ` of mistake can it not see?`,
            a: `One about time. The model has no clock, so a cache that returns`
              + ` an expired entry agrees with it on every operation those`
              + ` layers run. Only the edge that moves the clock catches it. A`
              + ` model checks exactly what the model models.` }),
          RUN(TS, 'layers.txt', RUNNER),
          p(`The edges catch ${N('7', TS, 'layers.txt')} of seven, because they`
            + ` were written knowing the rules. The replay and the random layer`
            + ` each catch ${N('6', TS, 'layers.txt')} without naming a single`
            + ` rule. That is the argument for writing both: the edges are only`
            + ` as good as your list, and the model does not need a list.`),
        ].join('\n')),
        part('answer4', 'The reference tests', [
          FILE({
            stage: TS, file: 'lab/u16/reference/CacheTests.java',
            notes: [
              { lines: '21-29', text: `The whole "framework": count, and print`
                + ` the first few failures.` },
              { lines: '31-39', text: `The exit code is the result. A test run`
                + ` that prints FAIL and exits zero is a passing run to every`
                + ` script that calls it.` },
              { lines: '43-52', text: `A miss; who leaves when full; the size.`
                + ` Three checks, one cache.` },
              { lines: '54-60', text: `A read is a use. ${k('peek')} is used to`
                + ` look, so the looking does not change the order under test.` },
              { lines: '62-70', text: `An update: evicts nobody, replaces the`
                + ` value, and counts as a use. Two broken caches die here.` },
              { lines: '72-79', text: `Remove gives the room back. A cache that`
                + ` forgets to can only be seen by the put AFTER the remove.` },
              { lines: '81-88', text: `A refusal changes nothing: decide, then`
                + ` mutate, from unit six.` },
              { lines: '96-104', text: `Time, with no waiting. One tick before`
                + ` the deadline and at it: both sides of the boundary.` },
              { lines: '109-116', text: `The model. The library's own map kept`
                + ` in access order and cut to the capacity is a least-recently`
                + `-used cache nobody doubts. It has no lock, no time and no`
                + ` listener, and it does not need them: a model only has to be`
                + ` right.` },
              { lines: '118-122', text: `One script, chosen to pass through an`
                + ` update, misses, four evictions, and a remove of a key that`
                + ` is not there. It never removes a key that IS there; the`
                + ` random layer does.` },
              { lines: '126-135', text: `A fixed seed, so a failure can be run`
                + ` again. Eight keys and a capacity of four: small, so every`
                + ` operation collides with an earlier one.` },
              { lines: '137-165', text: `After every operation: the same`
                + ` answer, the same keys in the same order, and (in the random`
                + ` layer) no broken invariant.` },
            ],
          }),
          p(`This is one of the seven broken caches, beside the real one. A`
            + ` single line is gone from the one way out: a removed entry keeps`
            + ` its weight.`),
          shown(diffBench({
            broken: { stage: TS, file: 'lab/u16/mutants/m5/services/Cache.java',
              from: 474, to: 485, label: 'broken cache m5', word: 'broken' },
            fixed: { stage: TS, file: 'services/Cache.java', from: 474, to: 486,
              label: 'the cache', word: 'the cache' },
          })),
          p(`And these are the tests most people write first. Every one of them`
            + ` is true.`),
          FILE({
            stage: TS, file: 'lab/u16/wrong/CacheTests.java',
            notes: [
              { lines: '20-25', text: `Put, get, update: the value comes back.`
                + ` Nothing here is full yet.` },
              { lines: '27-32', text: `One eviction, with no read and no update`
                + ` before it. So "oldest" and "least recently used" are the`
                + ` same entry, and a cache that ignores reads passes.` },
              { lines: '34-35', text: `Remove, and no put after it: the room`
                + ` that was not given back is never asked for.` },
            ],
          }),
          predict({
            id: 'u16-p12', keys: 'two|2|few|most',
            q: `These eight checks pass on the real cache. Of the seven broken`
              + ` caches, how many do you think they catch?`,
            a: `Two: the cache that holds one too many, and the one that drops`
              + ` the newest. Five get past, each a rule no check here`
              + ` exercises.` }),
          RUN(TS, 'grade-wrong.txt', RUNNER),
          p(`The technique the grader uses has a name, mutation testing: break`
            + ` the code on purpose, one small mistake at a time, and see`
            + ` whether the tests notice. A test suite that passes on a broken`
            + ` cache has a hole of exactly that shape. Here it caught`
            + ` ${N('2', TS, 'grade-wrong.txt')} of seven.`),
          check({
            q: `What do these tests NOT prove, even with all three layers`
              + ` green?`,
            a: `Anything about threads: every operation here runs on one`
              + ` thread. A lost update or a deadlock needs a forced schedule,`
              + ` which is what the lab of unit four does. They also say nothing`
              + ` about the`
              + ` loader, the store or dependencies; and the model has no`
              + ` clock, so time is covered by two edge checks only. Say the`
              + ` gap; do not let green mean more than it does.` }),
          check({
            q: `Why is the clock handed to the cache, and what would the time`
              + ` test look like if it were not?`,
            a: `Because the cache depends on a ${k('Clock')} interface, not on`
              + ` the system's time. The test passes in a clock it moves by`
              + ` hand, so "one tick before" and "at the deadline" are exact`
              + ` and instant. Without it the test would sleep and hope: slow,`
              + ` and wrong on a busy machine. That is dependency inversion,`
              + ` and this test is what it bought.` }),
          SAY(`"I test in three layers: the named edges first, then one replay`
            + ` against a model, then seeded random operations with the`
            + ` invariants checked after each. On seven deliberately broken`
            + ` caches the edges caught ${N('7', TS, 'layers.txt')} and the`
            + ` model caught ${N('6', TS, 'layers.txt')} without being told a`
            + ` single rule; the one it missed was about time, which the model`
            + ` does not have."`, TS, 'layers.txt'),
          p(`What the grader prints for the reference tests:`),
          RUN(TS, 'grade-reference.txt', GRADER),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'names', kind: 'result', covers: ['K19', 'S1'],
      short: 'Patterns and principles here',
      nofig: 'two tables of names against code already shown above',
      question: 'Which patterns and principles did these four cards use?',
      parts: [
        p(`First what each card cost the product, counted against the final`
          + ` solution. This is "extensible" as a number.`),
        table(['card', 'product files identical to the final solution',
          'lines added to the product', 'what was written instead'], [
          ['push / pull', `${N('70', PP, 'diff.txt')} of seventy`,
            `${N('0', PP, 'diff.txt')}`, 'one class around the cache'],
          ['first user seen once', `${N('69', FO, 'diff.txt')} of seventy`,
            `${N('14', FO, 'diff.txt')}, one method`,
            'one class around the cache'],
          ['the expiring counter', `${N('70', EX, 'diff.txt')} of seventy`,
            `${N('0', EX, 'diff.txt')}`, 'one class around the cache'],
          ['write the tests', `${N('70', TS, 'diff.txt')} of seventy`,
            `${N('0', TS, 'diff.txt')}`, 'one test file'],
        ]),
        table(['name', 'where in the code', 'the line to say',
          'where it would be wrong'], [
          ['Adapter',
            `${k('PushPull')}, ${k('FirstOnce')}, ${k('ExpiringCounter')}`,
            '"The interviewer\'s names on the outside, my cache on the inside,'
              + ' and no behaviour in between."',
            'When the prompt needs something the cache cannot do. Then change'
              + ' the cache at a seam; do not hide logic in the wrapper.'],
          ['Strategy, chosen through a factory',
            `${k('.policy("FIFO")')} in ${k('PushPull')} and ${k('FirstOnce')}`,
            '"Which entry is coldest is a constructor argument. A pull that'
              + ' should count as a use is one word."',
            'A rule that needs to know the caller\'s data, such as ids out of'
              + ' order: that is a different structure, not a different rule.'],
          ['Iterator',
            `${k('Cache.eldest()')} over ${k('coldFirst()')}`,
            '"The rule hands out its order one node at a time, so asking for'
              + ' the first costs one."',
            'When you need the size or the far end: an iterator only starts at'
              + ' the front.'],
          ['Neutral default (null object)',
            `no ${k('capacity(...)')} in ${k('FirstOnce')} and`
              + ` ${k('ExpiringCounter')}; no time to live in ${k('PushPull')}`,
            '"Every option has a default that does nothing, so a cache with no'
              + ' limit is the same code with one option left out."',
            'A default that silently does something, such as a capacity nobody'
              + ' chose.'],
          ['Composition over inheritance',
            'all three classes hold a cache; none extends it',
            '"A subclass would publish put and get next to push and pull. I'
              + ' want only the two names I was asked for."',
            'Rarely, here. Inheritance fits when every method of the parent'
              + ' should stay public.'],
          ['Open / closed',
            `the recorded diffs above; the expiry rule in`
              + ` ${k('lab/u16/drivers/Window.java')}`,
            '"Three of the four cards changed no file of the cache; the fourth'
              + ' added one method."',
            'Claimed without a diff. It is a count or it is an adjective.'],
          ['Dependency inversion',
            `${k('Clock')} handed to the cache; ${k('ManualClock')} in the`
              + ` tests and the grader`,
            '"The time tests are exact and instant because the cache never'
              + ' reads the system clock itself."',
            'An interface with one implementation and no test that needs a'
              + ' second.'],
          ['Model-based test, and mutation testing',
            `${k('CacheTests.run')} against a ${k('LinkedHashMap')}; the seven`
              + ` broken caches in ${k('lab/u16/mutants')}`,
            '"I check against a model that cannot be wrong, and I check the'
              + ' tests by breaking the code."',
            'A model as complicated as the thing it checks proves nothing.'],
        ]),
        check({
          q: `One sentence each: what makes an entry leave in the three`
            + ` structures of this unit, and which part of the cache does it?`,
          a: `Push / pull: a limit; the capacity and the first-in-first-out`
            + ` rule. First user seen once: a second visit; a plain`
            + ` ${k('remove(key)')}, with no capacity at all. The expiring`
            + ` counter: a deadline; the time to live, with no capacity at`
            + ` all.` }),
      ],
    },
  ],

  card: {
    one: 'A prompt is a cache underneath when something is found by a key, kept in'
      + ' an order, and made to leave. What makes it leave tells you which part of'
      + ' the cache to configure: the capacity and a rule, a remove you call'
      + ' yourself, or a time to live with no capacity.',
    say: '"This is my cache under other names. Push is put, pull is get, and since'
      + ' ids only go up the rule is first in, first out. For the count of live'
      + ' keys I sweep, then take the size. And I test it in three layers: named'
      + ' edges, a replay against a model, and random operations with the'
      + ' invariants checked."',
    carries: 'Every concern of the stack is still on under the new names: the'
      + ' lock, the one way out, the listener, the injected clock. The seams take'
      + ' the follow-ups: a rule by name, an expiry rule as one class.',
    reverses: 'Until now a new requirement changed the cache. Here the cache stays'
      + ' closed and a small class outside it carries the interviewer\'s words;'
      + ' and for the first time there is no capacity, so nothing is ever'
      + ' evicted.',
  },

  sources: `What is asked: research/DELTA.md (the push / pull, first-seen-once,`
    + ` expiring-counter and write-the-tests rows). Where each lands:`
    + ` design/DESIGN.md, section 5. Every recording is made by`
    + ` prep/drills/u16/&lt;card&gt;/lab/u16/run-all.sh, and the diffs by`
    + ` prep/drills/u16/record.js.`,
};
