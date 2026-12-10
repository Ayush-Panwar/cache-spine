// Applies the ruling "no verify and no blocking process" (START-HERE section 3, 2026-10-02) to
// plan/PLAN.md. All-or-nothing: throws before writing if an anchor is missing.
const fs = require('fs');
const F = 'D:/LLD-trial/cache-spine/plan/PLAN.md';
let s = fs.readFileSync(F, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('anchor missing: ' + a.slice(0, 60)); s = s.replace(a, b); };

const from = s.indexOf('## 12. Machinery');
const to = s.indexOf('## 13. Cost, size');
if (from < 0 || to < from) throw new Error('section 12 not found');

const sec12 = `## 12. Machinery

Two rulings shape this section. (1) Copy from \`cache3/prep\` and change; the skill's "build tooling
fresh" is set aside for this prep by the learner's instruction. (2) **No verify and no blocking
process** (\`START-HERE-NEW-PROBLEM.md\` section 3, 2026-10-02): no \`verify.sh\`, no planted-defect
or evasion trials, no gate that stops a unit, no waiting on other processes, no chain post-check
that halts the run. The skill's "How you know" (gates that fail, each proved on a planted defect) is
set aside by that ruling.

**What a unit's session does, and nothing more.**

1. Compiles and runs its own stage ONCE: \`bash prep/stage.sh stage-NN-name\` (seconds). It compiles
   the stage, runs \`Main\`, every entry file and the oracle, writes each output as the stage's
   recording, and records the diff against the previous stage. Where an EARLIER entry file prints
   something different on this stage than its earlier recording, it prints a warning line; it does
   not stop.
2. Builds and looks at its page: \`bash prep/unit.sh uNN\` (about 1.5 s; the page checks print
   WARNINGS and always exit 0), then \`bash prep/look.sh\` for the browser pass at 1280 / 1440 / 1920.
3. Writes its section in \`prep/REPORT.md\`, with a "Wrong or unsure" list: every warning it saw,
   every run that surprised it, anything it could not finish. That list is the only place a defect
   is raised. Nothing is re-run until green; nothing is handed on as a witness.

| copy as is | \`build/build.js\`, \`dsl.js\`, \`client.js\`, \`sheet.js\`, \`src.js\`, \`terms.js\`, \`units.js\`; \`build/gates/htmlparse.js\`, \`termscan.js\`, \`run.js\`; \`build/out/look.html\`; \`overview.js\`, \`chain-tail.js\`, \`code/record-diff.js\`, \`REVIEW-PROMPT.md\` |
|---|---|
| copy and change | \`build/gates/gates.js\`, \`ui-gates.js\`, \`unit.sh\`, \`look.sh\`, \`build/out/serve.js\`, \`start.sh\`, \`chain.js\` (below) |
| NOT copied | \`verify.sh\`; \`build/gates/selftest.js\` and \`evasions.js\` (the planted-defect and evasion trials); \`build/gates/stage-gates.js\`, \`memo.js\`, \`diagnose.js\` (they exist only for verify) |
| write new | \`prep/stage.sh\` (step 1 above), \`BRIEF.md\`, \`FLOOR.md\` (the \`cache3\` floor, with this plan's lines), \`CORRECTIONS.md\`, \`STATUS.md\`, \`NEXT-SESSION.md\`, \`prep/REPORT.md\`, \`prep/plan/units.tsv\` and the other plan tables, \`prep/build/lessons/\` |

Changes:

1. **Page checks become warnings.** \`gates.js\` and \`ui-gates.js\` keep their checks (a quoted run
   equals its file, no two code blocks touching, nothing loaded from the network, explanations
   beside code, the stated minutes match the page, \`cache3\` links resolve), but each one only
   prints \`WARN <check>: <what>\`; \`unit.sh\` and \`look.sh\` always exit 0. The \`sitting\` check
   keeps no limit. A unit is never failed by a check.
2. **\`chain.js\`.**
   - \`TRANSCRIPTS\` and the skip in \`otherBuildsActive\` become \`D--LLD-trial-cache-spine\`.
   - Default model \`claude-opus-5-5\` with \`--effort medium\`; \`--per-pct\` default 23.55.
   - The post-check that ran \`verify.sh --quick\` is REMOVED, with \`--full-every\`.
   - Every remaining post-check (the report has the unit's section, the page file exists, the
     look output exists, claude's exit code, \`is_error\`) is WARN-ONLY: the chain writes the
     warning into \`prep/chain/LOG.md\` and the unit's \`.json\`, and goes on to the next unit.
   - The wait for leftover check processes (\`gateProcs\`, the free-memory wait and the
     other-builds wait in the preflight) is REMOVED. The chain never waits on another process.
   - Its ADDENDUM to each session says: compile and run the stage once, look at the page, report
     what is wrong; do not run any verify; do not wait for or stop any other process.
   - Unit naming: \`uid\` pads to two digits and \`word()\` reaches seventy-nine, so 24 units fit;
     shown by \`--dry-run\` before the first real run.
   - **What still stops the chain, because none of them is a post-check on a unit's work:** claude
     cannot be started; the run's money budget or the per-unit cap ($25) is reached; the handoff
     was not advanced (the next prompt names a unit whose report section already exists, so going
     on would build the same unit twice); claude reports a usage or rate limit. If the learner
     wants any of these four to be warn-only as well, say so; the last two would then loop.
3. **The tower checks, as output of the one run, not gates.** \`stage.sh\` prints three things as
   plain lines for the session to read and report: \`Main\`'s core demo against stage 1's
   recording; each earlier entry file against its recording; the oracle's VERDICT line. The oracle
   and the sheet stay (they are the product's own test, section 6). The stage's wrong versions
   (for example store-then-weigh in unit 6) stay too: they are teaching runs shown on the page,
   run once by \`stage.sh\`, not trials of a checker.
4. **\`start.sh\`.** The corpus block points at \`research/DELTA.md\` and \`delta-rows.tsv\`; it
   prints the tower rule, the unit's rows, and the \`cache3\` unit to link for depth, with its
   section ids, so the link helper can be filled without opening the page. Its "what is already
   enforced" block, its self-test counts and its "run the full verify once" advice are removed;
   in their place: the three steps above.
5. **Reading \`cache3\`.** A unit's session may read the \`cache3\` page and stage it links to. The
   spine's code is written fresh; nothing is copied from a \`cache3\` stage.
6. **Every \`cache3\` reference on a page is a link that opens the \`cache3\` page** (ruling
   2026-10-02).
   - **The form.** A relative link from \`cache-spine/prep/uNN.html\` to
     \`../../cache3/prep/uMM.html#section-id\` (the section ids already exist on the \`cache3\` pages,
     for example \`u35.html#tiers\`). A reference to \`cache3\` code links the file under
     \`../../cache3/prep/code/stages/...\`. No absolute URL, no port and no drive letter is ever
     written into a page.
   - **How the two sites are served, so the link works.** Both preps sit under \`D:/LLD-trial\`, so
     the relative link resolves in both ways a page is opened: (a) from disk, by opening
     \`D:/LLD-trial/cache-spine/prep/index.html\`; (b) from ONE loopback viewer whose root is the
     PARENT folder. The spine's copy of \`serve.js\` changes two lines: its root becomes
     \`D:/LLD-trial\` and its port 8732 (\`cache3\`'s own viewer keeps 8731 and its own root, so the
     two never collide). The spine is then at \`http://127.0.0.1:8732/cache-spine/prep/u01.html\` and
     the same server answers \`/cache3/prep/u35.html\`. \`.java\` is added to its text types so a
     code link opens as text. Loopback only, nothing published. \`look.sh\` starts this viewer
     itself and does not wait for or stop anyone else's.
   - **Written one way only.** A lesson names a \`cache3\` unit through one DSL helper,
     \`c3('u35', 'tiers', 'the two-tier cache')\`, which emits the link.
   - **The page check \`cache3Links\`** (a warning, like the others): (1) every link into
     \`cache3\` resolves to a file that exists on disk; (2) its \`#fragment\` is an id present in
     that file; (3) every visible mention of a \`cache3\` unit or stage sits inside such a link;
     (4) no link is absolute. \`look.sh\` also fetches each distinct link through the viewer and
     warns unless it gets a 200 and the target element.
   - **What it cannot promise.** If \`cache3\` is moved or its pages are rebuilt with other ids,
     the check warns on the next page build and names each broken link; it repairs nothing.

**What the no-verify ruling costs, said once.** No check is proved able to fail, and none can stop
a unit. A page whose quoted output no longer matches its file, a later stage that changed an
earlier demo, or a broken link will ship with one warning line in a report. The check is now the
learner reading each unit's "Wrong or unsure" list (the chain's log gathers them in one table).

**One thing this deviates from in the skill, for the learner to accept or refuse.** The skill's
Stop 1 brings one rendered section. This session was told to build nothing, so there is none. The
look is the one already approved in \`cache3\`, carried by copying its page system. The first
rendered page is unit 1, at Stop 2, where the look can still be changed at the cost of one unit.

`;
s = s.slice(0, from) + sec12 + s.slice(to);

rep('- **Proved it can fail.** Per stage, one planted defect (one line deleted from the funnel, or a\n  mutate-before-decide) that the oracle must catch, recorded as a run.',
    '- **Shown failing, once.** Per stage, one wrong version (one line deleted from the funnel, or a\n  mutate-before-decide) is run through the oracle by `stage.sh` and its failing verdict is shown on\n  the page as a teaching run. It is not a trial of a checker and nothing waits on it (no-verify\n  ruling, section 12).');
rep('| the transferable lines (colour, verbatim runs, network, bookkeeping, planted-defect trials, evasions) | as built | hold, by copying the page system and its gates | hold |',
    '| the transferable lines (colour, verbatim runs, network, bookkeeping) | as built | aimed at, by copying the page system; checked as warnings only | hold, not enforced |\n| planted-defect trials and evasions per checker (floor lines 14, 14a, 28) | 1.00, with a one-command re-verify | **0: removed by the no-verify ruling of 2026-10-02** | **down, by the learner\'s ruling** |');
fs.writeFileSync(F, s);
console.log('applied');
