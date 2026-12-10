'use strict';
// Unit 17: a round, taken cold. Forty-five minutes from a blank folder, behind a
// prompt that never says "cache", with a change of rule at minute thirty. No stage:
// the prompt, the oracle, the model answer and its recordings live in
// prep/rounds/u17/. The page is in two halves. The first half is the round itself and
// holds no answer: the interviewer's words, a box that answers the questions the
// learner types, the clock, the oracle and the rubric. The second half is the model
// performance, and stays blurred until the learner pastes their grader's VERDICT line.

const fs = require('fs');
const path = require('path');
const {
  c3, esc, k, n, g, p, ul, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, cold, dialogue, rubric,
} = require('../dsl');

// The round's folder, as the page system addresses it (relative to prep/code/stages).
const ROUND = '../../rounds/u17';
const A30 = ROUND + '/model/at30';
const A45 = ROUND + '/model/at45';
const WC = ROUND + '/wrong/core';
const WT = ROUND + '/wrong/twist';
const R = name => 'runs/' + name;
// What the reader sees is the path from the prep's own root, not the page system's.
const shown = html => html.split('>../../rounds/u17/').join('>prep/rounds/u17/');
const N = (value, file) => n(value, ROUND, R(file));
const RUN = (file, by, opts) => shown(run({ stage: ROUND, file: R(file), by,
  ...(opts || {}) }));
const FILE = o => shown(fileBench(o));
const SAY = (text, file) => shown(say(text,
  { from: 'measured', stage: ROUND, run: R(file) }));
const KIT = text => say(text, { from: 'kit practice' });
const part = (name, title, html) => ({ part: name, title, html });

// The numbered requirement lines are typed once, at the top of the model's Main.java.
// The page shows those lines of that file; it does not type them again.
const mainLines = (folder, from, to) => esc(fs.readFileSync(path.resolve(__dirname,
  '..', '..', 'rounds', 'u17', 'model', folder, 'Main.java'), 'utf8')
  .replace(/\r\n/g, '\n').split('\n').slice(from - 1, to)
  .map(l => l.replace(/^ \* ?/, '')).join('\n'));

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

const X = m => 30 + m * 14.6;
const seg = (from, to, label, sub, dashed) => `${box(X(from), 44, X(to) - X(from), 46,
  dashed ? 'stroke-dasharray="5 4"' : '')}
 <text x="${X(from) + 8}" y="64" font-weight="600">${label}</text>
 <text x="${X(from) + 8}" y="82" font-size="12">${sub}</text>`;
const tick = (m, text) => `${line(X(m), 90, X(m), 104)}
 <text x="${X(m)}" y="120" text-anchor="middle" ${MONO} font-size="12">${text}</text>`;

const figClock = figure({
  svg: `<svg viewBox="0 0 720 160" role="img" aria-label="The forty-five minutes of the
 round as one bar. Minutes zero to five: ask, and type what was agreed. Five to twenty
 seven: build. Twenty seven to thirty: run it and grade the first part. At thirty the
 interviewer says a second thing. Thirty to forty two: take it in. Forty two to forty
 five: grade, and close out loud.">
 ${SVG_G}
 <text x="30" y="24" font-weight="600">the clock counts down from 45:00; the marks below are minutes used</text>
 ${seg(0, 5, 'ask', 'write it')}
 ${seg(5, 27, 'build', 'something runs early; then grow it')}
 ${seg(27, 30, 'run', '', true)}
 ${seg(30, 42, 'the second thing', 'ask, then change')}
 ${seg(42, 45, 'close', '', true)}
 ${tick(0, '0')}${tick(5, '5')}${tick(27, '27')}${tick(30, '30')}${tick(42, '42')}${tick(45, '45')}
 <text x="${X(27)}" y="146" font-size="12">grade.sh core</text>
 <text x="${X(42) - 30}" y="146" font-size="12">grade.sh twist</text>
 </g></svg>`,
  caption: `A budget for the forty-five minutes, not a measurement of anybody: it is how`
    + ` this preparation splits the time. The two dashed boxes are the ones people`
    + ` skip, and they are where the grade is read.`,
});

const figDisguise = figure({
  svg: `<svg viewBox="0 0 720 282" role="img" aria-label="The words of the tab keeper
 prompt on the left, and on the right the part of the cache each one is. Open is put.
 Visit is get. Cannot keep them all is the capacity. Not looked at for longest is the
 least recently used rule. Not in memory is a miss, which returns null.">
 ${ARROW('dg')}${SVG_G}
 <text x="30" y="24" font-weight="600">what was said</text>
 <text x="400" y="24" font-weight="600">what it is, in the cache you have built</text>
 ${box(30, 38, 250, 34)}<text x="44" y="60" ${MONO}>open(url, page)</text>
 ${box(400, 38, 290, 34)}<text x="414" y="60" ${MONO}>put(key, value)</text>
 ${line(280, 55, 394, 55, 'dg')}
 ${box(30, 84, 250, 34)}<text x="44" y="106" ${MONO}>visit(url)</text>
 ${box(400, 84, 290, 34)}<text x="414" y="106"><tspan ${MONO}>get(key)</tspan>, and a use</text>
 ${line(280, 101, 394, 101, 'dg')}
 ${box(30, 130, 250, 34)}<text x="44" y="152">"cannot keep them all"</text>
 ${box(400, 130, 290, 34)}<text x="414" y="152">a capacity: something has to leave</text>
 ${line(280, 147, 394, 147, 'dg')}
 ${box(30, 176, 250, 34, 'stroke-dasharray="5 4"')}<text x="44" y="198">which one leaves (you ask)</text>
 ${box(400, 176, 290, 34)}<text x="414" y="198">the least recently used: the cold end</text>
 ${line(280, 193, 394, 193, 'dg')}
 ${box(30, 222, 250, 34, 'stroke-dasharray="5 4"')}<text x="44" y="244">a tab not in memory (you ask)</text>
 ${box(400, 222, 290, 34)}<text x="414" y="244">a miss: <tspan ${MONO}>null</tspan></text>
 ${line(280, 239, 394, 239, 'dg')}
 </g></svg>`,
  caption: `Every word of the prompt is a part you have already built. The dashed boxes`
    + ` are what the prompt left out, and they are the design: found by a key, a`
    + ` limit, and a rule for who leaves. Three signs, and it is a cache.`,
});

const figShape = figure({
  svg: `<svg viewBox="0 0 720 300" role="img" aria-label="Two drawings of the classes.
 At minute thirty: TabKeeper holds a Cache, and the Cache holds a map and a NodeList.
 At minute forty five: TabKeeper holds a Cache, the Cache holds a map and an
 EvictionPolicy, which is an interface. LruPolicy and LfuPolicy implement it. LruPolicy
 holds the one NodeList. LfuPolicy holds one NodeList for each count. Policies makes a
 rule from its name.">
 ${ARROW('sh')}${SVG_G}
 <text x="30" y="22" font-weight="600">minute thirty</text>
 ${box(30, 36, 120, 34)}<text x="44" y="58" ${MONO}>TabKeeper</text>
 ${line(150, 53, 204, 53, 'sh')}
 ${box(210, 36, 110, 34)}<text x="224" y="58" ${MONO}>Cache</text>
 ${line(320, 53, 374, 53, 'sh')}
 ${box(380, 36, 130, 34)}<text x="394" y="58" ${MONO}>NodeList</text>
 <text x="530" y="58" font-size="12">the order is a field of the cache</text>

 <text x="30" y="122" font-weight="600">minute forty-five</text>
 ${box(30, 136, 120, 34)}<text x="44" y="158" ${MONO}>TabKeeper</text>
 ${line(150, 153, 204, 153, 'sh')}
 ${box(210, 136, 110, 34)}<text x="224" y="158" ${MONO}>Cache</text>
 ${line(320, 153, 374, 153, 'sh')}
 ${box(380, 136, 160, 34, 'stroke-dasharray="5 4"')}<text x="394" y="158" ${MONO}>EvictionPolicy</text>
 <text x="556" y="150" font-size="12">an interface: the cache</text>
 <text x="556" y="166" font-size="12">no longer knows the order</text>
 ${box(300, 220, 130, 34)}<text x="314" y="242" ${MONO}>LruPolicy</text>
 ${box(470, 220, 130, 34)}<text x="484" y="242" ${MONO}>LfuPolicy</text>
 ${line(365, 220, 440, 174, 'sh', 'stroke-dasharray="5 4"')}
 ${line(535, 220, 480, 174, 'sh', 'stroke-dasharray="5 4"')}
 <text x="300" y="274" font-size="12">one NodeList</text>
 <text x="470" y="274" font-size="12">a NodeList for each count</text>
 ${box(30, 220, 120, 34)}<text x="44" y="242" ${MONO}>Policies</text>
 ${line(90, 220, 90, 174, null, 'stroke-dasharray="2 4"')}
 <text x="30" y="274" font-size="12">a rule from its name</text>
 ${line(150, 237, 294, 237, 'sh', 'stroke-dasharray="2 4"')}
 </g></svg>`,
  caption: `The same two boxes on the left, before and after. The list did not go away:`
    + ` it moved from the cache into a rule, and the cache now talks to the dashed box.`
    + ` Dashed arrows mean "is one"; the dotted lines mean "asks for" and "makes".`,
});

// ---------------------------------------------------------------- the asking box

// A hidden answer. It is shown when a question the learner types holds one of its keys.
const item = (keys, text) =>
  `<p class="u17-item" hidden data-keys="${esc(keys)}">${esc(text)}</p>`;

const askBox = (id, label, items, contract) =>
  `<div class="u17-ask" id="${id}"><p class="q"><span class="tag">Ask before you build</span>`
  + ` ${label}</p>`
  + `<div class="u17-log" aria-live="polite"></div>`
  + `<label class="guess">Your question <input type="text" autocomplete="off"`
  + ` aria-label="your question to the interviewer"></label>`
  + `<button type="button" class="u17-go">Ask it</button>`
  + `<button type="button" class="u17-done" disabled>I have no more questions</button>`
  + `<p class="u17-tally muted">Nothing asked yet.</p>`
  + items.join('')
  + `<div class="u17-contract" hidden><p><b>What the two of you now agree on.</b> Type`
  + ` these lines at the top of your entry file, in your own words, before any class.`
  + ` The oracle holds you to them, by number.</p><code class="u17-lines">${contract}</code>`
  + `<p class="muted">Above them, marked "you did not ask", is everything the`
  + ` interviewer would have told you. Write the count of what you did ask on paper:`
  + ` it is a line of the rubric.</p></div></div>`;

const CORE_ITEMS = [
  item('how many|limit|capacity|maximum|max |bound|fixed number|how much memory',
    'A fixed number of pages, given when the keeper is created: new TabKeeper(limit).'
    + ' A limit below one means nothing. Refuse it.'),
  item('which one|which tab|which page|which goes|who leaves|what leaves|who goes'
    + '|evict|is dropped|gets dropped|to drop|make room|thrown out|when it is full'
    + '|is full|policy',
    'When it is full and a new url is opened, drop the tab the user has not looked at'
    + ' for longest.'),
  item('not in memory|missing|absent|a miss|not found|not there|return|unknown url'
    + '|was dropped|never opened',
    'visit returns null. The browser then loads the page again and calls open.'),
  item('count as|counts as|recent|a look|looked|a use|touch|refresh the',
    'Yes. A visit is a look. An open is a look too.'),
  item('already|again|twice|same url|exists|duplicate|update|replace|overwrite',
    'An open of a url that is already kept replaces its page, counts as a look, and'
    + ' drops nobody.'),
  item('null url|null page|null key|null value|a null|invalid|bad input|blank'
    + '|validate|empty url|illegal|negative|zero',
    'A null url or a null page: refuse it with IllegalArgumentException. A refused'
    + ' call changes nothing.'),
  item('how fast|fast|complex|o(1)|constant|performance|speed|big o|how quick',
    'Both calls in constant time. A user can have thousands of tabs; neither call may'
    + ' walk them.'),
  item('thread|concurren|parallel| lock|synchron',
    'One thread today. Tell me in one sentence what you would do for more, and do not'
    + ' build it.'),
  item('test|verify|inspect|see inside|show you|demo|print|observe|debug|check it'
    + '|prove|how will you',
    'Give me count(), and urls(): a List<String> of the urls in memory, the next one'
    + ' to be dropped first. I will check you through those.'),
  item('expire|ttl|timeout|stale|bytes|size of a page|big page|disk|persist|restart'
    + '|sync|device',
    'Not today. Say it is out of scope, and write that line down.'),
];

const TWIST_ITEMS = [
  item(' tie | ties |tie break|equal|same count|same number|both have|two tabs',
    'Among tabs looked at equally often, drop the one not looked at for longest.'),
  item('new tab|start|initial|first look|begin|just opened|newcomer|brand new',
    'A tab starts at one look. Yes: the newest tab can be the next to go. Accepted.'),
  item('open count|open of|opening|reopen|update|replace|already kept',
    'An open of a kept url is a look, as before.'),
  item('come back|comes back|came back|forget|remember|history|after it left'
    + '|opened again later|dropped tab',
    'Forgotten. A tab that was dropped and comes back starts at one.'),
  item('choose|select|keep the old|old behaviour|old behavior|lru|switch|config'
    + '|which rule|default|both rules|by name',
    'Keep both. I pass a name when I create it: new TabKeeper(limit, "LFU"), or'
    + ' "LRU". The one-argument form stays exactly as it is. A name you do not know:'
    + ' refuse it.'),
  item('how fast|fast|complex|o(1)|constant|performance|speed|walk|scan',
    'Still constant time. Do not walk the tabs to find the smallest count.'),
  item('urls|list|order of',
    'urls() still lists the next to be dropped first, under either rule.'),
  item('old count| age | ages |decay|fade|forever|long ago|yesterday|never leaves',
    'A good question, and a real weakness of counting. Not today: say it, and go on.'),
];

const STYLE = `<style>
.u17-ask { border: 1px solid var(--line-strong); border-radius: 8px; padding: 0.9rem 1.1rem; max-width: var(--bench); margin: 1.4rem 0; }
.u17-ask button { margin: 0.5rem 0.6rem 0 0; }
.u17-log p { margin: 0.35rem 0; padding: 0.35rem 0.7rem; border-left: 3px solid var(--line-strong); }
.u17-log .u17-them { border-left-color: var(--hot); background: var(--hot-bg); }
.u17-log .u17-missed { border-left-style: dashed; color: var(--muted); }
.u17-lines { display: block; white-space: pre-wrap; font-family: var(--mono); font-size: 0.86rem; border: 1px dashed var(--line-strong); border-radius: 8px; padding: 0.8rem 1rem; }
.u17-twist { border-top: 2px solid var(--hot); margin-top: 1.2rem; padding-top: 0.4rem; }
.u17-lock { border: 2px solid var(--hot); border-radius: 8px; padding: 0.9rem 1.1rem; max-width: var(--bench); margin: 1.6rem 0; }
.u17-lock input { width: 100%; font-family: var(--mono); margin-top: 0.4rem; }
main:has(#u17-verdict:invalid) #model, main:has(#u17-verdict:invalid) #twist,
main:has(#u17-verdict:invalid) #lost, main:has(#u17-verdict:invalid) #names,
main:has(#u17-verdict:invalid) aside.card { filter: blur(10px); pointer-events: none; user-select: none; }
main:has(#u17-verdict:valid) .u17-shut { display: none; }
main:has(#u17-verdict:invalid) .u17-open { display: none; }
</style>`;

// The box that answers. No comparison signs in it: every loop is a forEach.
const SCRIPT = `<script>(function () {
  var all = function (root, sel) {
    return Array.prototype.slice.call(root.querySelectorAll(sel));
  };
  var norm = function (s) {
    return ' ' + String(s).toLowerCase().replace(/[^a-z0-9()]+/g, ' ') + ' ';
  };
  all(document, '.u17-ask').forEach(function (box) {
    var input = box.querySelector('input');
    var go = box.querySelector('.u17-go');
    var done = box.querySelector('.u17-done');
    var log = box.querySelector('.u17-log');
    var tally = box.querySelector('.u17-tally');
    var items = all(box, '.u17-item');
    var asked = 0;
    var say = function (who, text) {
      var line = document.createElement('p');
      line.className = 'u17-' + who;
      line.textContent = text;
      log.appendChild(line);
    };
    var holds = function (it, q) {
      return it.getAttribute('data-keys').split('|').some(function (key) {
        return q.indexOf(key) !== -1;
      });
    };
    var ask = function () {
      if (!/\\S+\\s+\\S+\\s+\\S+/.test(input.value)) {
        tally.textContent = 'Write the question as you would say it: a whole sentence.';
        return;
      }
      var q = norm(input.value);
      say('you', 'you: ' + input.value);
      var fresh = items.filter(function (it) {
        return !it.getAttribute('data-open') ? holds(it, q) : false;
      });
      var old = items.filter(function (it) {
        return it.getAttribute('data-open') ? holds(it, q) : false;
      });
      fresh.forEach(function (it) {
        it.setAttribute('data-open', '1');
        asked += 1;
        say('them', 'them: ' + it.textContent);
      });
      if (!fresh.length) {
        say('them', old.length ? 'them: You have my answer to that, above.'
          : 'them: That one is yours to decide. Say what you choose, and go on.');
      }
      tally.textContent = asked + ' of ' + items.length + ' things learned by asking.';
      done.disabled = false;
      input.value = '';
      input.focus();
    };
    go.addEventListener('click', ask);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); ask(); }
    });
    done.addEventListener('click', function () {
      items.forEach(function (it) {
        if (!it.getAttribute('data-open')) say('missed', 'you did not ask: ' + it.textContent);
      });
      tally.textContent = 'You asked for ' + asked + ' of ' + items.length
        + '. Write that number down.';
      box.querySelector('.u17-contract').hidden = false;
      input.disabled = true; go.disabled = true; done.disabled = true;
    });
  });
  all(document, '.u17-twist-open').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.getElementById('u17-twist').hidden = false;
      btn.disabled = true;
    });
  });
})();</script>`;

module.exports = {
  repMinutes: 45,

  lede: `One round, taken cold. Forty-five minutes, a blank folder, and an interviewer`
    + ` who says four sentences and then waits. At minute thirty they change one thing.`
    + ` The top half of this page is the round and holds no answer. The bottom half is`
    + ` how the round goes when it goes well, and it stays blurred until your own`
    + ` grader has printed its verdict.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'setup', kind: 'practice', covers: ['K20'],
      short: 'Before the clock starts',
      question: 'What is on the desk before the clock starts?',
      parts: [
        STYLE,
        p(`This unit teaches nothing new. You built the core in unit one and gave it`
          + ` a second rule in unit two. Here you do both again, with nothing on the`
          + ` page to copy from, against a clock, for a person who does not use the`
          + ` words you learned them in.`),
        p(`How a round is run, beat by beat, is taught once, in the earlier`
          + ` preparation: ${c3('u10', 'perform', 'the round performed from end to end')},`
          + ` ${c3('u47', 'room', 'the rules of the room for a cold round')}, and`
          + ` ${c3('u44', 'stuck', 'what to do when you are stuck')}. None of it is`
          + ` repeated here. If it is not fresh, read those three first, then come back`
          + ` and start the clock.`),
        figClock,
        table(['on the desk', 'what it is'], [
          [k('prep/rounds/u17/attempt/'),
            `Your folder. It is empty. Everything you write goes here. The one name`
              + ` that is fixed is ${k('TabKeeper.java')}, with no package line; the`
              + ` rest of the design is yours.`],
          [k('bash prep/rounds/u17/grade.sh core'),
            `Run it when the first part works, at about minute thirty. It checks each`
              + ` numbered requirement line and names every one that does not hold.`],
          [k('bash prep/rounds/u17/grade.sh twist'),
            `Run it at the end. It runs the first part's checks again, then the new`
              + ` ones.`],
          ['paper and a pen',
            `For two numbers: how many things you learned by asking, and your score`
              + ` on the spoken rubric.`],
          ['your voice',
            `Say everything aloud. The oracle grades the code; the rubric grades what`
              + ` you said, and half of this round is said.`],
        ]),
        p(`Three rules, so that the round is worth taking.`),
        ul([
          `Do not open ${k('prep/rounds/u17/model')} or ${k('prep/rounds/u17/wrong')}`
            + ` before you have a verdict. They are the answer.`,
          `Do not scroll past the box that asks for your verdict. What is below it is`
            + ` blurred for the same reason.`,
          `When the clock reaches zero, stop typing. Grade what you have. A round that`
            + ` ends unfinished is graded unfinished; that is the information you came`
            + ` for.`,
        ]),
        KIT(`"I will ask before I build, write down what we agree, get something`
          + ` small running early, and say the cost of each method before I type it."`),
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'round', kind: 'practice', covers: ['K01', 'K02', 'K20'],
      short: 'The round',
      question: 'The interviewer speaks, and then it is your turn.',
      nofig: 'a drawing here would give the design away before the attempt',
      parts: [
        p(`The interviewer says this, and then stops talking:`),
        `<blockquote><p>"We are building the part of a phone browser that decides which`
          + ` tabs stay in memory. A loaded page is expensive to keep, so the browser`
          + ` cannot keep them all. I want a class, ${k('TabKeeper')}. The browser calls`
          + ` ${k('open(url, page)')} when a page has loaded, and ${k('visit(url)')}`
          + ` when the user switches to a tab. You have forty-five minutes, and I want`
          + ` code that runs."</p></blockquote>`,
        p(`Start the clock now. Then ask. Type each question the way you would say it;`
          + ` the interviewer answers what you ask and nothing else. A question they`
          + ` have no answer to is yours to decide. When you have no more, say so: the`
          + ` agreed lines appear, and you build to them.`),
        cold({
          minutes: 45, stage: ROUND, grader: 'grade.sh',
          prompt: `From a blank folder, ${k('prep/rounds/u17/attempt')}: ask, write`
            + ` down what was agreed, and build ${k('TabKeeper')} so that it runs. The`
            + ` grader is run from ${k('prep/rounds/u17')}, with the word ${k('core')}`
            + ` at minute thirty and the word ${k('twist')} at the end.`,
          print: [
            '"We are building the part of a phone browser that decides which tabs'
              + ' stay in memory. A loaded page is expensive to keep, so the browser'
              + ' cannot keep them all."',
            '"I want a class, TabKeeper. The browser calls open(url, page) when a'
              + ' page has loaded, and visit(url) when the user switches to a tab."',
            '"You have forty-five minutes, and I want code that runs."',
            'Everything else you ask for.',
          ],
        }),
        askBox('u17-ask-core', `Ask the interviewer. One question at a time.`,
          CORE_ITEMS, mainLines('at30', 4, 18)),
        p(`Build. When it runs, grade the first part:`
          + ` ${k('bash prep/rounds/u17/grade.sh core')}. Whatever it prints, when the`
          + ` clock shows ${k('15:00')} left, press the button below. Not before: an`
          + ` interviewer does not tell you the second half early either.`),
        `<p><button type="button" class="u17-twist-open">Fifteen minutes are left:`
          + ` hear the second thing</button></p>`
          + `<div id="u17-twist" class="u17-twist" hidden>`
          + `<blockquote><p>"Good. Now a change. Users complain. Someone has their`
          + ` mail open all day and goes back to it fifty times. Then they open three`
          + ` articles in a row, and the mail tab is the one we drop. Change it: drop`
          + ` the tab that is looked at <em>least often</em>. You have until the end`
          + ` of the round."</p></blockquote>`
          + p(`Ask first, again. Then say aloud what you are about to change and what`
            + ` will not change, and only then type.`)
          + askBox('u17-ask-twist', `Ask about the change.`, TWIST_ITEMS,
            mainLines('at45', 16, 24))
          + p(`At the end: ${k('bash prep/rounds/u17/grade.sh twist')}. If your core`
            + ` passed earlier, the grader first prints your change as a diff: how`
            + ` many files are new, and how many lines you added to files that already`
            + ` worked. Keep that number. You will compare it below.`)
          + `</div>`,
        SCRIPT,
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'grade', kind: 'practice', covers: ['K20'],
      short: 'The oracle and the rubric',
      question: 'The clock is at zero. How is the round graded?',
      nofig: 'the grading is two lists; the pictures are with the model performance',
      parts: [
        p(`Two graders, because a round is two things. The oracle reads the code. It`
          + ` calls ${k('TabKeeper')} and nothing else, so it cannot see how you built`
          + ` it; it has one or more checks for each numbered line, and the number in`
          + ` front of a check is the line it holds you to. The rubric reads what you`
          + ` said. Nobody but you was listening, so you mark it, and you mark it`
          + ` honestly or not at all.`),
        table(['the part', 'the command', 'what it runs'], [
          ['the first thirty minutes', k('bash prep/rounds/u17/grade.sh core'),
            `The first six lines: ten checks. Eight are small and named. One runs`
              + ` ${N('200,000', 'grade-core-model.txt')} calls and must not take`
              + ` long, which is how it holds you to the line about speed without`
              + ` reading your code. The last replays`
              + ` ${N('20,000', 'grade-core-model.txt')} seeded calls against a model`
              + ` and compares after every one.`],
          ['after the change', k('bash prep/rounds/u17/grade.sh twist'),
            `The same ten checks twice, through the old constructor and through the`
              + ` name "LRU", then nine checks for the two new lines. A change that breaks`
              + ` what worked is caught by the first twenty.`],
        ]),
        part('rubric', 'What only you heard', [
          p(`Tick what you did. Not what you meant to do.`),
          rubric([
            `Before any code, I said in one sentence what this is.`,
            `I learned at least six of the ten things in the first box by asking.`,
            `I typed the numbered lines and an out-of-scope line before my first`
              + ` class.`,
            `I said the cost of ${k('visit')} and of ${k('open')} before I wrote`
              + ` each.`,
            `Something of mine compiled and ran before half of the first thirty`
              + ` minutes was gone.`,
            `At minute thirty the first grader passed, or I said aloud which line did`
              + ` not hold yet.`,
            `At the change I asked before I typed: ties, where a count starts, how`
              + ` the rule is chosen.`,
            `I said what I was about to change and what would stay as it was.`,
            `I ran the first part's checks again after the change.`,
            `I closed by reading my numbered lines against a run, and I named one`
              + ` weakness before I was asked.`,
          ]),
          p(`How a cold round is marked, and why these lines, is in`
            + ` ${c3('u47', 'graded', 'the grading of a cold round')}; what goes wrong`
            + ` in the room is in ${c3('u44', 'reasons',
              'what candidates are rejected for')}.`),
          say(`"It runs, and here is the run against each numbered line. What I would`
            + ` do next, and the one thing I know is weak, are these."`,
            { from: 'kit practice' }),
        ].join('\n')),
        `<div class="u17-lock"><p><span class="tag">After the attempt</span> Paste the`
          + ` last line your grader printed, the one that starts with VERDICT. The rest`
          + ` of this page is the model performance, and it clears when you do.</p>`
          + `<input type="text" id="u17-verdict" required autocomplete="off"`
          + ` pattern=".*VERDICT: (PASS|FAIL).*" aria-label="your grader's verdict line">`
          + `<p class="u17-shut muted">Blurred below: the round as it goes when it goes`
          + ` well, the code at minute thirty and at the end, two answers the oracle`
          + ` refuses, and the names an interviewer asks for.</p>`
          + `<p class="u17-open muted">Open. Read it against what you did.</p></div>`,
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'model', kind: 'result', covers: ['K01', 'K20'],
      short: 'After: the first thirty minutes',
      question: 'How do the first thirty minutes go when they go well?',
      parts: [
        p(`Read this against your own attempt, not instead of it. The clock marks are`
          + ` a budget, not a measurement of anyone: they say where the time should`
          + ` be going, so that you can see where yours went.`),
        part('see', 'Minute zero: see what it is', [
          p(`The prompt never says "cache". It says three things, and each one is a`
            + ` part you have built.`),
          figDisguise,
          shown(say(`"Before I design anything: this looks like a cache to me. A page is`
            + ` found by its url, you cannot keep them all, so there is a limit, and`
            + ` something decides which one leaves. Let me check that with a few`
            + ` questions."`, { from: 'sourced', source: 'research/DELTA.md' })),
          p(`That the core is asked for under another name, and then changed to`
            + ` "least frequently used" part of the way through, is in the evidence:`
            + ` the Flipkart and Amazon rows named at the foot of this page. The`
            + ` browser story is this preparation's own; no row uses it.`),
        ].join('\n')),
        part('ask', 'Minutes zero to five: ask, then write', [
          dialogue([
            { who: 'you', text: `"How many pages does it keep? Is that`
              + ` fixed when it is created?"` },
            { who: 'them', text: `"A fixed number, given when it is created."` },
            { who: 'you', text: `"When it is full and a new page is opened,`
              + ` which one goes?"` },
            { who: 'them', text: `"The one the user has not looked at for longest."` },
            { who: 'you', text: `"So a visit counts as a look. Does an`
              + ` open of a url that is already kept count too, and does it drop`
              + ` anybody?"` },
            { who: 'them', text: `"It counts. It replaces the page. Nobody leaves."` },
            { who: 'you', text: `"A visit to a tab that is not in memory:`
              + ` null, or an exception?"` },
            { who: 'them', text: `"Null. The browser loads it again."` },
            { who: 'you', text: `"How fast, and how many tabs? And is this`
              + ` called from one thread?"` },
            { who: 'them', text: `"Constant time, thousands of tabs. One thread`
              + ` today."` },
            { who: 'you', text: `"Bad input: a limit of zero, a null url.`
              + ` I will refuse them and change nothing. And how will you check me:`
              + ` do you want to see what is kept?"` },
            { who: 'them', text: `"Refuse them. Give me a count, and the urls in the`
              + ` order they would be dropped."` },
            { beat: 'minutes three to five: the numbered lines are typed, as a comment'
              + ' at the top of the entry file, before any class exists' },
          ]),
          p(`Six turns, about three minutes. Then two minutes of typing that`
            + ` produce no code at all: the numbered lines, the out-of-scope line, and`
            + ` the names of the classes to come. They are the top of`
            + ` ${k('Main.java')}, shown whole further down. Everything after this is`
            + ` checked against those lines, by you at the end and by the oracle.`),
          check({
            q: `Which of the ten answers in the first box did this candidate never`
              + ` ask for, and does it matter?`,
            a: `Expiry, bytes and more than one device: they never asked what is out`
              + ` of scope, they wrote the line themselves. That is fine. The line is`
              + ` what matters, because it is what stops the interviewer's next`
              + ` question from being a surprise.` }),
        ].join('\n')),
        part('build', 'Minutes five to twenty-seven: the files, in the order they are typed', [
          p(`Three files you know, and one small new one. They are the core of unit`
            + ` one as it stands there; if any line of them did not come, that step of`
            + ` <a href="u01.html#list">unit one</a> is the one to do again. Say the`
            + ` cost before each method: "one map lookup and four pointer writes,`
            + ` constant time".`),
          FILE({ stage: A30, file: 'models/Node.java', notes: [
            { lines: '7-11', text: `Typed first because everything else holds one.`
              + ` The key is kept in the node on purpose: when a node is chosen to`
              + ` leave, the cache needs its key to take it out of the map.` },
          ] }),
          flow(`A node alone has no order. The order is the next file: a list the`
            + ` cache can take a node out of without searching for it.`),
          FILE({ stage: A30, file: 'models/NodeList.java', notes: [
            { lines: '11-16', text: `One sentinel that points at itself. With it, no`
              + ` method below has a case for an empty list. Say that sentence; it is`
              + ` why the next two methods are four lines each.` },
            { lines: '18-30', text: `The two moves every cache is made of. Both are`
              + ` pointer writes on a node you already hold: constant time.` },
            { lines: '38-45', text: `The cold end, and a step towards the hot end.`
              + ` ${k('coldFirst')} below is built from these two, and is what`
              + ` ${k('urls()')} will read.` },
          ] }),
          flow(`Now the two structures meet: a map to find a node in one step, and`
            + ` the list to know which node is coldest.`),
          FILE({ stage: A30, file: 'services/Cache.java', notes: [
            { lines: '15-17', text: `The whole design in two fields. The map answers`
              + ` "where is it"; the list answers "who leaves".` },
            { lines: '28-35', text: `A hit moves the node to the hot end. A miss is`
              + ` ${k('null')}: requirement line 1.` },
            { lines: '50-67', text: `The order of these lines is line 3 of the`
              + ` contract. Look the key up FIRST. Evict only when the key is new and`
              + ` the cache is full. The answer the oracle refuses most often gets`
              + ` this order wrong; it is below.` },
          ] }),
          flow(`The cache says ${k('put')} and ${k('get')}. The interviewer said`
            + ` ${k('open')} and ${k('visit')}. The last file is their words on top of`
            + ` your cache.`),
          FILE({ stage: A30, file: 'TabKeeper.java', notes: [
            { lines: '9-14', text: `It HAS a cache; it is not one. So the only`
              + ` methods a caller sees are the ones the interviewer named.` },
            { lines: '16-33', text: `Each method is one call. Nothing is decided`
              + ` here, which is the point: every decision is in the cache, where the`
              + ` next change will land.` },
          ] }),
          flow(`Last, the entry file. Its top was typed at minute three; its body is`
            + ` typed now, and it is not a demo. It is an audit: one printed line for`
            + ` each numbered requirement, saying whether it holds.`),
          FILE({ stage: A30, file: 'Main.java', notes: [
            { lines: '4-15', text: `Typed before any class. Each line is one answer`
              + ` from the interviewer.` },
            { lines: '17-18', text: `What was said and will not be built. The thread`
              + ` answer is here as one sentence.` },
            { lines: '20-26', text: `The ledger: every class and its job. It is what`
              + ` you read from when you are asked "walk me through the design".` },
            { lines: '32-67', text: `Each call to ${k('show')} names a requirement`
              + ` line by its number. Line 4 cannot be shown by a demo, and the`
              + ` program says so instead of pretending.` },
          ] }),
        ].join('\n')),
        part('run30', 'Minutes twenty-seven to thirty: run it, grade it', [
          predict({
            id: 'u17-p1', keys: 'seven|7',
            q: `The audit prints one line for each ${k('show')}. Count them in the file`
              + ` above before you look: how many lines will say ok?`,
            a: `Seven, and one more line that admits requirement four is not something a`
              + ` demo can show.` }),
          RUN('main-at30.txt', 'model/at30/Main.java'),
          p(`Then the oracle, on this folder.`),
          RUN('grade-core-model.txt', 'grader/GradeCore.java'),
          SAY(`"It runs. The audit shows each numbered line holding, and the oracle`
            + ` agrees: ${N('10', 'grade-core-model.txt')} of`
            + ` ${N('10', 'grade-core-model.txt')}. Both calls are constant time: one`
            + ` map lookup and a few pointer writes."`, 'grade-core-model.txt'),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'twist', kind: 'result', covers: ['K02', 'K20'],
      short: 'After: the change at minute thirty',
      question: 'Minute thirty: "drop the one looked at least often". What changes?',
      parts: [
        p(`First see the complaint. The same eight calls, the same limit of ${g(3)},`
          + ` under the rule you built and under the rule that was asked for. Step`
          + ` through one, then switch to the other.`),
        shown(stepper({
          id: 'u17-st',
          caption: `The mail tab is looked at three times, then three other tabs are`
            + ` opened. Switch between the two rules with the buttons above the boxes.`,
          tracks: [
            { label: 'least recently used', stage: ROUND, rec: R('trace-lru.json'),
              by: 'lab/Trace.java' },
            { label: 'least often used', stage: ROUND, rec: R('trace-lfu.json'),
              by: 'lab/Trace.java' },
          ],
          predicts: {
            5: { about: 'open blog', q: `it is full. Which tab is dropped under each rule? Type both,`
              + ` least-recently-used first.`,
              keys: 'mail news|mail, news|mail and news|mail then news',
              a: `Least recently used drops mail: it was looked at three times, but`
                + ` all three were before news and shop were opened. Least often used`
                + ` drops news: one look, and the oldest of the tabs with one.` },
            7: { about: 'open wiki', q: `full again. Which tab is dropped under each rule? Type both,`
              + ` least-recently-used first.`,
              keys: 'news shop|news, shop|news and shop|news then shop',
              a: `Least recently used drops news. Least often used drops shop: shop`
                + ` and blog both have one look, and shop is the older.` },
          },
        })),
        RUN('trace.txt', 'lab/Trace.java'),
        part('ask30', 'Minutes thirty to thirty-two: ask, then say the plan', [
          dialogue([
            { who: 'you', text: `"Two tabs looked at equally often: which`
              + ` goes? And where does a new tab's count start?"` },
            { who: 'them', text: `"The one not looked at for longest. It starts at`
              + ` one."` },
            { who: 'you', text: `"Do you want the old behaviour gone, or`
              + ` both?"` },
            { who: 'them', text: `"Both. I will pass a name when I create it."` },
            { who: 'you', text: `"Then here is what I will do. The cache`
              + ` knows two things today: where a page is, and which page leaves. Only`
              + ` the second is changing. I will take it out of the cache, behind an`
              + ` interface. The rule I have becomes the first class behind it; I run`
              + ` my checks again to prove nothing moved; then the new rule is one`
              + ` more class. The map, the limit, ${k('open')} and ${k('visit')} do not`
              + ` change."` },
          ]),
          p(`That last turn is the round. An interviewer who hears it knows the`
            + ` answer before a line is typed, and knows what to look at in the diff.`
            + ` Unit two derived this step by step from a working cache; if the plan`
            + ` did not come, <a href="u02.html">unit two</a> is the one to do again.`),
        ].join('\n')),
        part('seam', 'Minutes thirty-two to thirty-six: move the order out, and prove nothing moved', [
          figShape,
          FILE({ stage: A45, file: 'strategies/EvictionPolicy.java', notes: [
            { lines: '11-22', text: `Four methods, each one something the cache`
              + ` already did to its list: add, move, unlink, read cold first. The`
              + ` rule is handed the NODE, so it can keep its order in the node's own`
              + ` links and never search.` },
          ] }),
          flow(`The rule you had is the first class behind it. Nothing in it is new:`
            + ` it is the list, moved.`),
          FILE({ stage: A45, file: 'strategies/LruPolicy.java', notes: [
            { lines: '10-27', text: `The field that was in ${k('Cache')}, and one`
              + ` line for each method of the interface.` },
          ] }),
          flow(`Now the cache, with every changed line marked. Read what is NOT`
            + ` marked: the map, the null check, the order of ${k('put')}.`),
          FILE({ stage: A45, file: 'services/Cache.java', notes: [
            { lines: '19-31', text: `The list field is gone; a rule is in its place.`
              + ` The old constructor still works and still means least recently`
              + ` used, so line 8 of the contract costs one line.` },
            { lines: '35-41', text: `One call changed: the cache tells the rule a`
              + ` node was used. It no longer knows what the rule does about it.` },
            { lines: '57-75', text: `Four calls changed and the shape did not. The`
              + ` victim is whatever the rule lists first.` },
          ] }),
          p(`Stop here and run the first grader again, before the new rule exists.`
            + ` If it passes, the cut was clean, and you can say so. If the clock`
            + ` runs out in the next ten minutes, this is what you hand over: a cache`
            + ` with a seam, the old rule passing, and a plan for the new one.`),
        ].join('\n')),
        part('lfu', 'Minutes thirty-six to forty-two: the new rule, as one file', [
          p(`Least often used needs a count on each node, and a way to reach the`
            + ` lowest count without walking. One list for each count does it: a used`
            + ` node moves from its count's list to the next one.`),
          FILE({ stage: A45, file: 'models/Node.java', notes: [
            { lines: '13-13', text: `The one new field. It is on the node because the`
              + ` rule is handed nodes; no second map from key to count.` },
          ] }),
          flow(`The list gains one thing too, for the same rule: it has to be able`
            + ` to say that it is empty.`),
          FILE({ stage: A45, file: 'models/NodeList.java', notes: [
            { lines: '12-12', text: `A size, kept by the two moves, so that`
              + ` ${k('isEmpty')} is one comparison. The rule below asks it after`
              + ` every move.` },
          ] }),
          flow(`With a count on the node and a list that knows when it is empty,`
            + ` the rule itself can be written.`),
          FILE({ stage: A45, file: 'strategies/LfuPolicy.java', notes: [
            { lines: '18-19', text: `A list for each count, and the lowest count that`
              + ` has one. Say: "insert, use and remove are constant time; I never`
              + ` sort on the way in."` },
            { lines: '21-31', text: `A new node starts at one, so one is now the`
              + ` lowest count. A used node leaves its list and joins the next.` },
            { lines: '48-54', text: `When the lowest list empties, the lowest count`
              + ` moves up by one. That is exact after a use, and a guess after a`
              + ` removal; the method below checks the guess.` },
            { lines: '62-87', text: `The longest method, and the one to cut if the`
              + ` clock is short. The cache needs only the FIRST node, which is the`
              + ` cold end of the lowest list. The rest of the walk exists for`
              + ` ${k('urls()')}.` },
          ] }),
          flow(`Two small files join it to the interviewer's words: a rule from its`
            + ` name, and the second constructor.`),
          FILE({ stage: A45, file: 'strategies/Policies.java', notes: [
            { lines: '11-18', text: `The one place that knows which names exist. A`
              + ` name nobody knows is refused here: the last sentence of line 8.` },
          ] }),
          flow(`The keeper is the only caller of that method. It passes the name`
            + ` straight through.`),
          FILE({ stage: A45, file: 'TabKeeper.java', notes: [
            { lines: '13-20', text: `The old constructor now calls the new one with`
              + ` the old rule's name. Every other line of this file is as it was.` },
          ] }),
          shown(pointedAt(A45, [
            { file: 'Main.java', why: `the entry file: two more numbered lines, the`
              + ` ledger lines of the four new classes, three more lines of audit.`
              + ` Its run is below.` },
          ])),
        ].join('\n')),
        part('run45', 'Minutes forty-two to forty-five: grade it, and close', [
          RUN('main-at45.txt', 'model/at45/Main.java'),
          p(`The audit again, with three more lines for the two new requirements.`
            + ` Then the oracle: the first part twice, and the new checks.`),
          RUN('grade-twist-model.txt', 'grader/GradeTwist.java'),
          p(`Now the receipt. What did the change cost, as a diff of the folder at`
            + ` minute thirty against the folder at the end?`),
          predict({
            id: 'u17-p2', keys: 'cache|one|1',
            q: `A third rule is asked for next week. With this design, how many files`
              + ` that already work have to change, and which?`,
            a: `One line, in ${k('Policies')}: the new name. The new rule itself is a`
              + ` new file. ${k('Cache')} is not opened again.` }),
          RUN('twist-cost.txt', 'record.js'),
          p(`The first half of that recording is this answer. The second half is`
            + ` another answer to the same change, which you will meet in the next`
            + ` section.`),
          table(['what the diff says', 'the number', 'what to say about it'], [
            ['new files', N('4', 'twist-cost.txt'),
              'The interface, the old rule moved behind it, the new rule, the names.'],
            [`lines added to ${k('Cache.java')}`, N('15', 'twist-cost.txt'),
              'Paid once, to cut the seam. The next rule adds none.'],
            ['lines of the new rule', N('88', 'twist-cost.txt'),
              `All in one new file. Honest: that is a lot to type in six minutes,`
                + ` and ${k('coldFirst')} is a third of it.`],
          ]),
          SAY(`"The change was ${N('4', 'twist-cost.txt')} new files, and`
            + ` ${N('15', 'twist-cost.txt')} lines in the cache to cut the seam. The`
            + ` first part's checks pass again, twice, and the new ones pass:`
            + ` ${N('29', 'grade-twist-model.txt')} of`
            + ` ${N('29', 'grade-twist-model.txt')}. The weakness I know about: a`
            + ` count never fades, so a tab that was popular this morning can sit`
            + ` there all day."`, 'grade-twist-model.txt'),
          p(`If your clock ran out inside the new rule, you are in good company, and`
            + ` there is a right way to end: say which numbered lines hold, which do`
            + ` not, and what the next five minutes would have been. That is`
            + ` rehearsed in ${c3('u44', 'stuck', 'being stuck, and saying so')}.`),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'lost', kind: 'result', covers: ['K01', 'K02', 'K20'],
      short: 'After: two answers the oracle refuses',
      question: 'Which answers do people really write, that the oracle refuses?',
      nofig: 'each answer is shown as a marked diff beside the run that refuses it',
      parts: [
        p(`Two answers, each one a thing a careful person writes under a clock. Each`
          + ` is a whole folder that compiles, and the oracle was run on both. If your`
          + ` own verdict was a FAIL, look for your code in one of them.`),
        part('w1', 'The first thirty minutes: "full? make room, then store"', [
          p(`It reads well aloud, which is why it gets typed: if the cache is full,`
            + ` drop the coldest; then store the page.`),
          shown(diffBench({
            broken: { stage: WC, file: 'services/Cache.java', from: 50, to: 67,
              label: 'refused', word: 'refused' },
            fixed: { stage: A30, file: 'services/Cache.java', from: 50, to: 67,
              label: 'the model', word: 'the model' },
          })),
          predict({
            id: 'u17-p3', keys: 'already|kept|held|update|again|same url|existing',
            q: `One test line moved. Which call now drops a tab it should not?`,
            a: `An open of a url that is already kept, when the keeper is full. It`
              + ` needs no room, and room is made anyway: some other tab leaves for`
              + ` nothing. Line 3 of the contract says "drops nobody".` }),
          RUN('grade-core-wrong.txt', 'grader/GradeCore.java'),
          SAY(`"I look the key up before I decide to evict. An update needs no room,`
            + ` so it must not cost anybody their place. The oracle catches the other`
            + ` order on line 3: ${N('8', 'grade-core-wrong.txt')} of`
            + ` ${N('10', 'grade-core-wrong.txt')}."`, 'grade-core-wrong.txt'),
        ].join('\n')),
        part('w2', 'The change: a flag inside the cache', [
          p(`Twelve minutes left, and the fastest thing to type is a count on the`
            + ` node, a true-or-false in the cache, and a walk to find the smallest`
            + ` count. Here it is, whole, with every line it added marked.`),
          FILE({ stage: WT, file: 'services/Cache.java', notes: [
            { lines: '16-30', text: `The rule is now a true-or-false inside the`
              + ` cache. A third rule makes it a number, and every method below gets`
              + ` another branch.` },
            { lines: '57-77', text: `${k('put')} was opened and edited, and so was`
              + ` ${k('get')} above it. These are the lines that passed the first`
              + ` grader; each edit is a chance to break them.` },
            { lines: '79-86', text: `The walk. It picks the right tab: fewest uses,`
              + ` and the coldest among equals. It also visits every tab, on every`
              + ` eviction.` },
          ] }),
          predict({
            id: 'u17-p4', keys: 'slow|walk|scan|time|o(n)|urls|order|every',
            q: `This answer drops the right tab every time. Name one numbered line it`
              + ` still breaks.`,
            a: `Line 4: an open into a full keeper walks every tab. And line 6:`
              + ` ${k('urls()')} still lists them least recent first, which is no`
              + ` longer the order they leave in. And line 8: an unknown name is`
              + ` quietly taken to mean the old rule.` }),
          RUN('grade-twist-wrong.txt', 'grader/GradeTwist.java', { from: 23 }),
          p(`It is not far off: ${N('25', 'grade-twist-wrong.txt')} of`
            + ` ${N('29', 'grade-twist-wrong.txt')}, and every tab it drops is the`
            + ` right one. Compare the two receipts. The flag added`
            + ` ${N('19', 'twist-cost.txt')} lines to ${k('Cache.java')} against the`
            + ` seam's ${N('15', 'twist-cost.txt')}, in the receipt you read in the`
            + ` section before this one. So it was not even less typing in the file`
            + ` that matters; and the seam's lines are paid once.`),
          SAY(`"I could have put a flag in the cache; it is about the same number of`
            + ` lines there, ${N('19', 'twist-cost.txt')} against`
            + ` ${N('15', 'twist-cost.txt')}. But the flag walks every tab to find a`
            + ` victim, and the next rule opens the cache again. Behind an interface`
            + ` the next rule is one new file."`, 'twist-cost.txt'),
        ].join('\n')),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'names', kind: 'result', covers: ['K02', 'K20'],
      short: 'After: the names for what you built',
      question: '"Which patterns did you use, and why?"',
      nofig: 'a table of names; the drawing of the classes is with the change above',
      parts: [
        p(`The interviewer's last question in a round like this is usually this one.`
          + ` Each name below is in the code above; none is named that the code does`
          + ` not have. Say the role first, then the name.`),
        table(['its interview name', 'where it is in the code', 'the line to say',
          'what it bought here', 'where it would be wrong'], [
          ['Adapter',
            `${k('TabKeeper')}: ${k('open')} is ${k('put')}, ${k('visit')} is`
              + ` ${k('get')}`,
            '"A thin class in your words over a cache in mine. It holds one; it is'
              + ' not one."',
            `The change at minute thirty touched it in one place: the second`
              + ` constructor.`,
            'When the two sides really differ. Then the thin class starts to hold'
              + ' logic, and it is a second design, hidden.'],
          ['Strategy',
            `${k('EvictionPolicy')}, with ${k('LruPolicy')} and ${k('LfuPolicy')}`
              + ` behind it`,
            '"Which page leaves is the one thing that varies, so it is the one'
              + ' thing behind an interface."',
            `The new rule is one new file; the receipt above has the count.`,
            'Before a second rule exists. At minute five there was one rule, and an'
              + ' interface for it would have been guessing.'],
          ['Factory (a simple one)',
            k('Policies.byName'),
            '"One place knows which names exist. A new rule is a class and one'
              + ' line there."',
            `An unknown name is refused in one place, for every caller.`,
            'With two callers and two rules it is nearly nothing. Do not grow it'
              + ' into a registry nobody asked for.'],
          ['Open / closed',
            `${k('Cache')} after the seam`,
            '"Open to a new rule, closed to edits for one. The diff is my proof,'
              + ' not the adjective."',
            `A third rule changes no line of ${k('Cache')}.`,
            'Claimed for every axis. This cache is closed against new RULES only;'
              + ' expiry would open it again.'],
          ['Dependency inversion',
            `${k('Cache')} holds an ${k('EvictionPolicy')}, never an`
              + ` ${k('LfuPolicy')}`,
            '"The cache depends on what a rule can be told, not on any one rule."',
            `The first part's checks ran unchanged through the name "LRU".`,
            'An interface with one class behind it and no test that needs a'
              + ' second.'],
          ['Encapsulation',
            `${k('Node')} never leaves ${k('Cache')}; ${k('urls()')} hands out a`
              + ` new list`,
            '"A caller sees urls and pages. Nobody outside can unlink a node."',
            `The oracle called the constructors and four methods, and that was`
              + ` enough.`,
            'Hiding what a test honestly needs. That is why there is a'
              + ` ${k('urls()')} at all: you asked how you would be checked.`],
          ['You are not going to need it',
            `the folder at minute thirty: no interface, no ${k('strategies')}`,
            '"I built one rule plainly. When you asked for a second, I cut the'
              + ' seam where the change was."',
            `The first thirty minutes were three known files and a thin one.`,
            'When the interviewer says at minute zero that rules will vary. Then'
              + ' the seam is a requirement, not a guess.'],
        ]),
        defend({
          lead: ` Close the page's lower half in your head and defend these aloud, as`
            + ` if asked across a table:`,
          items: [
            `Why did you not write the interface at minute five?`,
            `Why is the count on the node, and not in a second map?`,
            `Why does ${k('TabKeeper')} hold a cache instead of extending one?`,
            `Your new rule keeps a count for ever. When is that wrong, and what`
              + ` would you change?`,
            `What breaks first if two threads call ${k('visit')} at once?`,
          ],
        }),
        check({
          q: `You have the verdicts and the rubric score. What decides whether to`
            + ` take this round again?`,
          a: `Take it again, on another day and with the lower half shut, if the`
            + ` first grader had not passed by minute thirty, or if you typed at the`
            + ` change before you spoke. Those two are the round. A missed tie-break`
            + ` in the new rule is a detail; fix it and move on.` }),
      ],
    },
  ],

  card: {
    one: 'A prompt in other words is still found-by-a-key, a limit, and a rule for who'
      + ' leaves. Build the one rule plainly. When the rule changes, say what moves'
      + ' and what stays, cut the seam, prove the old rule still passes, then add the'
      + ' new rule as one file.',
    say: '"Only the choice of who leaves is changing, so I will take that out of the'
      + ' cache behind an interface, run my checks again, and add the new rule as one'
      + ' class. The map, the limit, open and visit do not change."',
    carries: 'Everything from units one and two, unchanged: the node, the list around'
      + ' one sentinel, the order of put, the four methods of the rule.',
    reverses: 'Until now the page went first and you followed. Here you went first,'
      + ' and the page only answered what you asked.',
  },

  sources: `What is asked: research/DELTA.md (the core, then "twisted to" least`
    + ` frequently used: Flipkart 2023-02, Amazon 2022-03; a class "most similar to an`
    + ` LRU cache": Amazon 2022-03). The browser story and the clock budget are this`
    + ` preparation's own. Every recording is made by prep/rounds/u17/lab/u17/run-all.sh; the`
    + ` model answer is design/stages/stage-01-core and stage-02-rules under the`
    + ` interviewer's names.`,
};
