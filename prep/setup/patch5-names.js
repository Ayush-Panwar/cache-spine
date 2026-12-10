// setup/patch5-names.js (2026-10-03, CORRECTIONS T9): units one and two name the patterns and
// principles their code earned, each AFTER that code, with the line to say and where it would be
// wrong, and each page ends with the table. Run from prep/:  node setup/patch5-names.js
const fs = require('fs');
function patch(f, pairs) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('T9-NAMES')) { console.log(f + ': already patched'); return; }
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(f + ' anchor missing: ' + a.slice(0, 60)); s = s.replace(a, b); }
  fs.writeFileSync(f, s);
  console.log('patched ' + f);
}

// =================================================================== unit one
patch('build/lessons/u01.js', [
  // (a) after the finished Cache.java: encapsulation, single responsibility
  ["    flow(`Last, the entry file. It opens with the numbered requirements, then what is`",
   "    // T9-NAMES: named after the file that earned them.\n"
   + "    p(`The file is written, so two things it already does can be given their names.`\n"
   + "      + ` The map, the two sentinels and the four list methods are all ${k('private')}.`\n"
   + "      + ` A caller can ${k('get')} and ${k('put')}, and nothing else. That is`\n"
   + "      + ` ${t('encapsulation')}: a class keeps its state to itself and offers only the`\n"
   + "      + ` operations that keep that state true. What it bought here: the map and the`\n"
   + "      + ` list can only fall out of step inside this one file, so that is the only`\n"
   + "      + ` place to look. Where it would be wrong: handing callers the list, or a way`\n"
   + "      + ` to change it, gives that guarantee away. ${k('audit()')} is the one opening,`\n"
   + "      + ` it returns copies, and it is there for the checks.`),\n"
   + "    p(`Second, each file has one reason to change. ${k('Entry')} changes when what an`\n"
   + "      + ` entry holds changes. ${k('Cache')} changes when how the cache behaves changes.`\n"
   + "      + ` ${k('Main')} changes when the contract or the demo changes. That is the`\n"
   + "      + ` ${t('single responsibility principle')}. Be honest about its limit here:`\n"
   + "      + ` ${k('Cache')} does two jobs in one class. It stores the entries, and it`\n"
   + "      + ` decides who leaves. With one rule for who leaves, that is still one reason`\n"
   + "      + ` to change. The day a second rule is asked for, it is two.`),\n"
   + "    say(`The state is private and only get and put can change it, so the map and the`\n"
   + "      + ` list can only disagree inside this class. Each class has one reason to change`\n"
   + "      + ` today. The cache both stores and chooses the victim; if you want a second`\n"
   + "      + ` eviction rule, that choice is what I would pull out.`,\n"
   + "      { from: 'kit practice' }),\n"
   + "    flow(`Last, the entry file. It opens with the numbered requirements, then what is`"],
  // (b) the rep's closing paragraph: YAGNI
  ["      + ` seam yet, on purpose: nothing so far needed one. The next unit takes this`",
   "      + ` seam yet, on purpose: nothing so far needed one. That choice has a name:`\n"
   + "      + ` ${t('YAGNI')}, short for \"you aren't gonna need it\". Do not build for a need`\n"
   + "      + ` nobody has stated. An interface with one class behind it is a guess about`\n"
   + "      + ` the future, and it costs a file, a hop and a second place to read today.`\n"
   + "      + ` Where it would be wrong: if the requirements already say the rule must be`\n"
   + "      + ` swappable, the seam is a stated need and goes in from the start.`\n"
   + "      + ` The next unit takes this`"],
  // (c) the closing table, as the last section
  ["module.exports = {\n  lede: 'You grow a cache from a plain map",
   "// ---------------------------------------------------------------- 10. what it is called\n\n"
   + "const secNames = {\n"
   + "  id: 'names', kind: 'ground', covers: ['K01'],\n"
   + "  question: 'Which patterns and principles are in this stage, when they ask?',\n"
   + "  short: 'Patterns and principles here',\n"
   + "  nofig: 'a table of three names: each points at code already shown above',\n"
   + "  parts: [\n"
   + "    p(`An interviewer asks \"which principles does this follow\" of any design. Answer`\n"
   + "      + ` with the ones this code earned, and point at the lines. There is no design`\n"
   + "      + ` pattern in this stage yet, and saying so is part of the answer.`),\n"
   + "    table(['name', 'where in the code', 'the line to say', 'where it would be wrong'], [\n"
   + "      ['encapsulation', `${k('services/Cache.java')}: the map, the sentinels and`\n"
   + "        + ` ${k('touch')}, ${k('unlink')}, ${k('linkHot')}, ${k('coldest')} are private`,\n"
   + "        'Only get and put can change the state, so the map and the list can only '\n"
   + "        + 'disagree inside this one class.',\n"
   + "        'A getter that hands out the list or an entry\\'s links: the guarantee is gone.'],\n"
   + "      ['single responsibility', `${k('Entry')} holds data, ${k('Cache')} holds the`\n"
   + "        + ` behaviour, ${k('Main')} holds the contract and the demo`,\n"
   + "        'Each class has one reason to change today. The cache stores and also picks '\n"
   + "        + 'the victim; a second rule would split that.',\n"
   + "        'Splitting sooner: one rule in its own class, with nothing to swap it for, is '\n"
   + "        + 'a class with no reason to exist yet.'],\n"
   + "      ['YAGNI', 'no interface, no rule class, no builder in this stage',\n"
   + "        'I left the eviction rule inside the cache because one rule was asked for. '\n"
   + "        + 'Pulling it out is a move, and I would do it when a second rule is asked.',\n"
   + "        'When the requirement already says \"pluggable\": then it is needed, and '\n"
   + "        + 'leaving it out is a miss.'],\n"
   + "    ]),\n"
   + "  ],\n"
   + "};\n\n"
   + "module.exports = {\n  lede: 'You grow a cache from a plain map"],
  ["    secOracle, secRep],", "    secOracle, secRep, secNames],"],
]);

// =================================================================== unit two
patch('build/lessons/u02.js', [
  // (a) the seam: Strategy and dependency inversion, after the extraction ran unchanged
  ["    say(`I moved the list out of the cache behind an interface with four methods:`",
   "    // T9-NAMES: named after the extraction that earned them.\n"
   + "    p(`What you just built has a name. A family of rules that can stand in for one`\n"
   + "      + ` another, each in its own class behind one interface, and an owner that holds`\n"
   + "      + ` one of them and calls it without knowing which: that is the`\n"
   + "      + ` ${t('Strategy pattern')}. The interface is ${k('EvictionPolicy')}, the first`\n"
   + "      + ` strategy is ${k('LruPolicy')}, and the owner is ${k('Cache')}. What it bought`\n"
   + "      + ` is the run above: the old demo and the old tests, not edited, against the new`\n"
   + "      + ` shape. Where it would be wrong: with one rule and no second in sight, which`\n"
   + "      + ` is why stage one did not have it; and when the variants differ only by a`\n"
   + "      + ` number, where a parameter does the job and a class per value is noise.`),\n"
   + "    p(`The move also turned a dependency around. In stage one ${k('Cache')} knew every`\n"
   + "      + ` detail of the list. Now its field is typed as the interface, and the list is`\n"
   + "      + ` a detail inside ${k('LruPolicy')}, which also depends on that interface. The`\n"
   + "      + ` code that makes the decisions depends on an abstraction, and so does the`\n"
   + "      + ` detail. That is ${t('dependency inversion')}. Its limit here, said plainly:`\n"
   + "      + ` the one-argument constructor still names ${k('LruPolicy')}, as the default.`\n"
   + "      + ` That is the single concrete rule ${k('Cache')} knows.`),\n"
   + "    say(`I moved the list out of the cache behind an interface with four methods:`"],
  // (b) FIFO as one file: open/closed, by the count
  ["    check({\n      q: `FIFO never removes a key from the middle of its queue. Which call, not in`",
   "    p(`Count what this rule touched. Files added: one. Files of the step before that`\n"
   + "      + ` were edited: none. The flag version of the same rule, at the top of this`\n"
   + "      + ` page, changed ${k('Cache.java')} in ${n(6, S, R('s1-cost.txt'))} places. A`\n"
   + "      + ` class you can extend with new behaviour without editing it is open for`\n"
   + "      + ` extension and closed for modification: the ${t('open/closed principle')}.`\n"
   + "      + ` Where it would be wrong to claim it: it holds only along the axis the seam`\n"
   + "      + ` was cut for. A new kind of rule is a new file. A new kind of EVENT, such as`\n"
   + "      + ` a key removed by hand, will open ${k('Cache')} and the interface again.`),\n"
   + "    check({\n      q: `FIFO never removes a key from the middle of its queue. Which call, not in`"],
  // (c) a rule by name: the factory, and the honest open/closed count
  ["    p(`So the full cost of one more rule is now known: one new file, and one line in`\n      + ` each of these two methods.",
   "    p(`This class has a name too. One place that knows which class a word means, and`\n"
   + "      + ` hands back the interface, is a ${t('factory')}; this small form, a static`\n"
   + "      + ` method, is often called a simple factory or a static factory method. It is`\n"
   + "      + ` not the larger Abstract Factory pattern, and it is worth saying which one you`\n"
   + "      + ` mean. What it bought: a caller needs a name and the interface, never a rule's`\n"
   + "      + ` class. Where it would be wrong: when the caller already holds the class, a`\n"
   + "      + ` plain ${k('new')} is clearer; and when rules must be added without`\n"
   + "      + ` recompiling this file, a registry that rules add themselves to replaces the`\n"
   + "      + ` ${k('switch')}.`),\n"
   + "    p(`It also makes the open/closed count honest. ${k('Cache')} is closed to a new`\n"
   + "      + ` rule. ${k('Policies')} is not: it is the one file a new rule edits.`),\n"
   + "    p(`So the full cost of one more rule is now known: one new file, and one line in`\n      + ` each of these two methods."],
  // (d) the closing table, as the last section
  ["module.exports = {\n  lede: 'You take the working cache",
   "// ---------------------------------------------------------------- 13. what it is called\n\n"
   + "const secNames = {\n"
   + "  id: 'names', kind: 'ground', covers: ['K02'],\n"
   + "  question: 'Which patterns and principles are in this stage, when they ask?',\n"
   + "  short: 'Patterns and principles here',\n"
   + "  nofig: 'a table of five names: each points at code already shown above',\n"
   + "  parts: [\n"
   + "    p(`\"Which patterns did you use, and why\" has a short answer now. Give the name,`\n"
   + "      + ` point at the file, and say what it bought in this stage. Name only what the`\n"
   + "      + ` code has.`),\n"
   + "    table(['name', 'where in the code', 'the line to say', 'where it would be wrong'], [\n"
   + "      ['Strategy', `${k('strategies/EvictionPolicy')} and its four rules; ${k('Cache')}`\n"
   + "        + ` holds one in a field`,\n"
   + "        'The eviction rule is a strategy behind an interface. The cache tells it what '\n"
   + "        + 'happened and asks it for a victim, and does not know which rule it holds.',\n"
   + "        'One rule and no second in sight; or variants that differ only by a number.'],\n"
   + "      ['factory (a static factory method)', `${k('Policies.byName')}`,\n"
   + "        'One place turns a name into a rule, so callers depend on the name and the '\n"
   + "        + 'interface, not on a class.',\n"
   + "        'When the caller already has the class; or when rules must be added without '\n"
   + "        + 'recompiling: then a registry.'],\n"
   + "      ['open/closed', `a new rule is one new file; ${k('Cache.java')} is not opened;`\n"
   + "        + ` ${k('Policies')} gains a line in each method`,\n"
   + "        'A new rule is a new class. The cache is closed to it. The factory is the one '\n"
   + "        + 'file that changes.',\n"
   + "        'Claiming it for every change: a new kind of event still edits the interface '\n"
   + "        + 'and the cache.'],\n"
   + "      ['dependency inversion', `the field in ${k('Cache')} is typed`\n"
   + "        + ` ${k('EvictionPolicy')}; each rule implements it`,\n"
   + "        'The cache depends on the interface, and so does each rule. The default '\n"
   + "        + 'constructor is the one place that still names a concrete rule.',\n"
   + "        'An interface for a class with no second implementation and no test double: '\n"
   + "        + 'that is ceremony.'],\n"
   + "      ['single responsibility', `${k('Cache')} stores; a rule chooses who leaves`,\n"
   + "        'Stage one\\'s cache did both jobs. Now storing and choosing change for '\n"
   + "        + 'different reasons, in different files.',\n"
   + "        'Splitting further than the reasons to change: a class per method is not '\n"
   + "        + 'cleaner.'],\n"
   + "    ]),\n"
   + "  ],\n"
   + "};\n\n"
   + "module.exports = {\n  lede: 'You take the working cache"],
  ["    secOthers, secFiles, secOracle, secRep],", "    secOthers, secFiles, secOracle, secRep, secNames],"],
]);
