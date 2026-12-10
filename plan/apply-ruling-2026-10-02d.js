// Records the learner's approval ("now start, choose the recommended", 2026-10-02) in PLAN.md.
const fs = require('fs');
const F = 'D:/LLD-trial/cache-spine/plan/PLAN.md';
let s = fs.readFileSync(F, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('anchor missing: ' + a.slice(0, 60)); s = s.replace(a, b); };
rep('The plan is now 24 units. The other seven decisions in section 13 are\nstill open.',
`The plan is now 24 units.

**APPROVED 2026-10-02 ("now start, choose the recommended").** The open decisions, as taken:
1. unit ids stay as planned; study order is u01 to u13, u21, u22, u23, u14 to u19, u24;
2. the spine order stands, threads at unit 4;
3. unit 12 (wrappers) is KEPT: the wrapper-order card and admission against weight need it;
4. **unit 20 (the multi-level brief as a round) is CUT**: unit 11 builds the levels with a rebuild
   rep, and unit 24 covers the machine-coding format. Its id stays unused;
5. dependencies are two units;
6. no rendered section before unit one; unit one is Stop 2, and the chain pauses after it;
7. no reacting interviewer;
8. the chain's four stops (cannot start, budget, handoff not advanced, usage limit) stay.

**So: 23 units, 1,523 minutes (about 25.4 hours), $276 to $345 at $12 to $15 a unit, 11.7% to 14.6%
of a Max week at $23.55 per 1%** ($414, 17.6%, if units run to $18). The machinery was set up the
same day; the plan tables are \`prep/plan/*.tsv\` (written by \`prep/setup/make-plan.js\`); where a
table and this file differ on u20, the table is right.`);
fs.writeFileSync(F, s);
console.log('recorded');
