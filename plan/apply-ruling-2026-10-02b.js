// Applies the learner's Stop-1 ruling (2026-10-02, second message): a key-value track after the
// assembly. All-or-nothing: throws before writing if an anchor is missing.
const fs = require('fs');
const D = 'D:/LLD-trial/cache-spine/plan/';
function edit(file, pairs) {
  let s = fs.readFileSync(D + file, 'utf8');
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(file + ' anchor missing: ' + a.slice(0, 70)); s = s.split(a).join(b); }
  return s;
}

// ---------------------------------------------------------------- PLAN.md
const track = `
## 3b. The key-value track (ruling 2026-10-02: built here, not left to a sibling)

Same product, same core, built by the same builder with NO capacity set (so nothing is evicted by
default). Every earlier concern stays compiled in and on: the lock, expiry, the funnel, listeners,
statistics. Each stage also forces one run with a capacity ON, to show what the new concern does
when an entry can be evicted. Built after unit 13 and before the defence (build order below).

| unit | stage | the concern added | needs | interactions forced on purpose | invariants added | the timed "absorb it" rep | evidence | files (est.) |
|---|---|---|---|---|---|---|---|---|
| u21 | \`stage-14-transact\` | TRANSACTIONS with nesting: BEGIN / COMMIT / ROLLBACK per session; a stack of write layers; reads inside see their own writes, other sessions see them only after COMMIT; the whole write-set applied under one lock; a version check at commit; an inner commit merges into its parent, an inner rollback drops one layer; Microsoft's variant (commit saves ALL open layers, rollback discards the top level, \`count()\`, the exception with no transaction) run beside Heizen's; sessions in the command loop | u01 to u13 | transaction x expiry (a key expires while a transaction that wrote it is open; a TTL set inside a transaction starts when?); x threads (a commit while the sweeper runs; two sessions committing the same key); x exits (listeners and statistics hear a write at COMMIT, never at the buffered write); x capacity ON (a key with an uncommitted write is evicted underneath it) | I22 no session ever reads another's uncommitted write. I23 after ROLLBACK the store equals the store at BEGIN. I24 a commit is all or nothing | C12: a value index (keys by value, COUNT) kept true at commit and invisible before it, 15 minutes | Zoho, Rippling 2024 / 2026-06, Amazon, Uber 2022 / 2024, Opendoor, Gojek, Coinbase, Wells Fargo, Microsoft 2024-06 (nested), Heizen 2026 | 4 new, 4 changed |
| u22 | \`stage-15-undo\` | UNDO and REDO: every change as a command that knows its inverse; two stacks; a new write clears redo; undo of a set-with-TTL, of a delete, of a whole committed transaction (one step) | u21 | undo x expiry (undoing the delete of an entry whose deadline has since passed); undo x transactions (inside an open transaction: refused, or scoped to the layer); undo x derived values (the value index and the average follow the undo); x capacity ON (undo of an entry the cache evicted: the answer is said and run) | I25 undo then redo leaves the state it found. I26 the undo stack holds only committed changes | as-of reads per key and sub-key (Coinbase 2025-01: the value at a timestamp), 15 minutes | Coinbase 2024-09; G02's rows (text editors, Zeta, Postman undo-delete-with-TTL, ServiceNow) | 3 new, 3 changed |
| u23 | \`stage-16-durable\` | DURABILITY: a log record appended for every committed change before it is acknowledged; SAVE writes a snapshot and truncates the log; replay on start; a crash forced mid-write; a torn last record caught by a checksum; replay that is safe to repeat | u21, u22 | log x transactions (a commit is ONE record, or none); log x TTL (deadlines logged as absolute times; an entry already expired at replay is skipped); log x threads (the append order equals the commit order); snapshot x writers (a snapshot taken while writes continue); log x undo (is undo logged, or is history lost at restart: decided, run) | I27 replay(snapshot + log) equals the live state, checked by crashing at a random operation. I28 a record is in the log before its change is visible to another session | a background snapshot that does not block writers (copy under the lock, write outside), 15 minutes | Heizen 2026, Gojek 2024, Rubrik 2019, Paytm 2021, Uber 2026-02, Coinbase 2026-02, LinkedIn 2024-02, BitGo 2024-02 | 4 new, 3 changed |
| u24 | none | ROUND: the Heizen brief, cold, as the machine-coding hand-over it was: package, driver, tests, README | u21 to u23 | none | none | 120 minutes, graded by an oracle per requirement line and the hand-over checklist | Heizen 2026-09-24 (the learner's own round) | 0 |

Labelled: the layer stack, command-with-inverse and log-snapshot-replay are canonical. The brief's
own suggested approach (a read-write lock over a hash map; optimistic validation at commit) is the
brief's, and the page says where the stack already differs (one lock, because an LRU read writes).

**Build and study order.** u01 to u13, then u21, u22, u23, then u14 (the defence now covers the
track), u15, u16, u17, u18, u19, u20, u24. Ids u01 to u20 are kept as first planned, so the track's
ids are out of order. Nothing is built yet, so renumbering into study order is free today and never
again; say if you want it.
`;

let plan = edit('PLAN.md', [
  ['| "in-memory key-value store / design Redis / in-memory database" | map, TTL, heap, lock: shared. Transactions, nested, undo, WAL, snapshot, sessions: NOT shared | the key-value-store sibling prep (`NEXT-PROBLEMS.md` section 1). Here: three card reps (prefix scan, value index, as-of reads) and a spoken answer for the rest |',
   '| "in-memory key-value store / design Redis / in-memory database" | map, TTL, heap, lock; and on the same core: transactions, nesting, undo, a log, a snapshot, sessions | **here** (the key-value track, units 21 to 24; ruling 2026-10-02). Tables, typed columns and SQL-like filters (BitGo): OUT, another problem |'],
  ['| "time-based key-value store" (Confluent, Uber) | a version per write, floor lookup | card rep here (C13); owned by the sibling |',
   '| "time-based key-value store" (Confluent, Uber) | a version per write, floor lookup | **here**: card C13 (u15) and the rep in u22 |'],
  ['| the store behind | `repository/Store` + `strategies/WritePolicy` | write-through, write-behind | 1 new file per policy | no |',
   '| the store behind | `repository/Store` + `strategies/WritePolicy` | write-through, write-behind | 1 new file per policy | no |\n| transactions | `services/Session` holding a stack of `models/WriteLayer`; commit applies a write-set through the core\'s one lock | flat, nested, Microsoft\'s commit-all | 1 new file per commit rule; the core gains one method (apply a write-set atomically) | no |\n| history | `models/Command` (do, undo) + `services/History` | undo, redo | 1 file per command kind | no |\n| durability | `repository/Journal` (append, replay) + `repository/Snapshot`, fed from the funnel and the commit | log, snapshot, replay | 1 new file per format | no, because every change already passes two points (the funnel, the commit) |'],
  ['\n## 4. Branches (linked, not rebuilt)', track + '\n## 4. Branches (linked, not rebuilt)'],
  ['| u14 | none | the stack defended:', '| u14 | none | (built after u23) the stack and the key-value track defended:'],
  ['Part 1 get / set / delete; 2 prefix scan; 3 TTL and "as of a time"; 4 thread safety; then the interviewer says "undo", and the graded answer is the scope renegotiation',
   'Part 1 get / set / delete; 2 prefix scan; 3 TTL and "as of a time"; 4 undo and redo (Coinbase\'s own part 4, built since u22); then thread safety as the spoken close'],
  ['| u18 | none | ROUND: the ladder, parts revealed one at a time, earlier parts\' tests re-run | u13 |', '| u18 | none | ROUND: the ladder, parts revealed one at a time, earlier parts\' tests re-run | u13, u22 |'],
  ['| C08 transactions | **sibling** | the key-value store owns BEGIN / COMMIT / ROLLBACK. On a cache it meets eviction of a key with an uncommitted write, which no row asks. Here: a 2-minute spoken answer in u18 |',
   '| C08 transactions | built | u21 |'],
  ['| C09 nested | **sibling** | with C08 |', '| C09 nested | built | u21 |'],
  ['| C10 undo / redo | **sibling** | undo of an entry the cache evicted is undefined; the ladder round stops before this part and says why |',
   '| C10 undo / redo | built | u22; ladder u18 |'],
  ['| C12 value index / COUNT | card rep | u15: the same reason |', '| C12 value index / COUNT | card rep, twice | u15 (kept true on every exit); u21 (kept true at commit) |'],
  ['| C13 as-of reads | card rep | u15: Amazon asked it of a cache; full version in the sibling |', '| C13 as-of reads | card rep, twice | u15; u22 (per key and sub-key) |'],
  ['| C15 survive a restart | **sibling** | WAL, snapshot, replay belong to a store that is the source of truth. Here: write-behind\'s crash is forced in u08; "a cache may come back empty" is the spoken answer |',
   '| C15 survive a restart | built | u23; cold in u24. (Write-behind\'s crash is still forced in u08.) |'],
  ['| G02, G04, G06, G07 | sibling or other preps | undo, restart, a hold with a deadline, idempotency: not a cache\'s |',
   '| G02 undo | built | u22 |\n| G04 survive a restart | built | u23 |\n| G06, G07 | other preps | a hold with a deadline, an idempotency key: booking and payment problems |'],
  ['**Of C08 to C13 and C15, the cache takes C11, C12 and C13, as timed cards.** It leaves C08, C09,\nC10 and C15 to the key-value-store sibling, each with a spoken answer here.',
   '**All of C08 to C13 and C15 are taken here** (ruling 2026-10-02). C08, C09, C10 and C15 are BUILT\nin the key-value track (u21 to u23); C11, C12 and C13 are timed cards.'],
  ['C08 to C10\nsibling)', 'C08 to C10\nbuilt in the track)'],
  ['M5 constraint (C14, C05, C26 placed; C15 sibling; C20 spoken)', 'M5 constraint (C14, C05, C26 placed; C15 built in the track; C20 spoken)'],
  ['C32 placed; sessions: sibling)', 'C32 placed; sessions: u21)'],
  ['`plan/ANNEX-CHECKLIST.md`: 71 items,\n**47 APPLIES** (each with its unit), **16 TOLD** (each with the page that says it), **8 OUT** (each\nwith its reason).',
   '`plan/ANNEX-CHECKLIST.md`: 71 items,\n**57 APPLIES** (each with its unit), **12 TOLD** (each with the page that says it), **2 OUT** (each\nwith its reason).'],
  ['`plan/ANNEX-BRIEFS.md`: 109 lines,\n88 built or repped here, 21 out.', '`plan/ANNEX-BRIEFS.md`: 109 lines,\n105 built or repped here, 4 out.'],
  ['| 1 Heizen Mini-Redis | 14 | 8 | 6: transactions, isolation, commit races, nested, snapshot, WAL (sibling). The value index is a card here |', '| 1 Heizen Mini-Redis | 14 | 14 | 0 (u21, u23; cold in u24) |'],
  ['| 10 Coinbase four parts | 9 | 6 | 3: undo / redo, versions per sub-key, persistence (sibling) |', '| 10 Coinbase four parts | 9 | 9 | 0 (undo u22; versions per sub-key u22 rep; persistence u23) |'],
  ['| 11 Microsoft transactions | 7 | 0 | 7: sibling |', '| 11 Microsoft transactions | 7 | 7 | 0 (u21) |'],
  ['| 14 Uber Redis-like node | 5 | 4 | 1: write-ahead log (sibling) |', '| 14 Uber Redis-like node | 5 | 5 | 0 (the log: u23) |'],
  ['| the multi-level brief (cut candidate) | u20 | 100 | machine coding: package, driver, tests, README | oracle + hand-over checklist |',
   '| the multi-level brief (cut candidate) | u20 | 100 | machine coding: package, driver, tests, README | oracle + hand-over checklist |\n| the Heizen brief, cold | u24 | 120 | machine coding, the brief as it was given, stretch goals marked | an oracle per requirement line + hand-over checklist |'],
  ['(u11); a heavy\nnewcomer admitted against one small victim (u12); the wrapper order reversed (u12). 21 failures,\n21 forced, 0 told only.',
   '(u11); a heavy\nnewcomer admitted against one small victim (u12); the wrapper order reversed (u12); a key expiring\nunder an open transaction (u21); two sessions committing one key (u21); a listener told of a write\nthat was rolled back (u21); undo of an entry already expired (u22); redo surviving a new write\n(u22); a crash between the change and its log record (u23); a torn last record (u23); a log\nreplayed twice (u23). 29 failures, 29 forced, 0 told only.'],
  ['The 21 forced interactions above are the named cells.', 'The 29 forced interactions above are the named cells.'],
  ['| concerns on at once in the last stage | 1 product per concern; `CacheBuilder` builds a plain cache | **12 concerns on one object** | more |', '| concerns on at once in the last stage | 1 product per concern; `CacheBuilder` builds a plain cache | **15 concerns on one object** | more |'],
  ['| **21 on one sheet, every stage** | more |', '| **28 on one sheet, every stage** | more |'],
  ['| **21 named + the whole-stack oracle** | more |', '| **29 named + the whole-stack oracle** | more |'],
  ['| timed "absorb it" reps | 0 | **13**, plus 11 card reps | more |', '| timed "absorb it" reps | 0 | **16**, plus 11 card reps | more |'],
  ['| admission, pinning | 0 rows | 1 unit | only the wrapper-order card (GAPS B5): the cut candidate |',
   '| admission, pinning | 0 rows | 1 unit | only the wrapper-order card (GAPS B5): the cut candidate |\n| transactions, nesting | 9 companies (J2 + delta), 2 full briefs | 1 unit + 1 round | none |\n| undo / redo | 1 company on a store (Coinbase); built widely elsewhere (G02) | 1 unit | the learner\'s ruling; the ladder\'s real part 4 |\n| durability | 8 companies | 1 unit | none |'],
  ['| u20 the multi-level round | 110 | $12 to $15 | 0.5% to 0.6% |\n| **20 units** | **1,300 minutes, about 21.7 hours** | **$240 to $300** | **10.2% to 12.7%** |',
   '| u20 the multi-level round | 110 | $12 to $15 | 0.5% to 0.6% |\n| u21 to u23 the key-value track | 72, 61, 70 = 203 | $36 to $45 | 1.5% to 1.9% |\n| u24 the Heizen round | 130 | $12 to $15 | 0.5% to 0.6% |\n| **24 units** | **1,633 minutes, about 27.2 hours** | **$288 to $360** | **12.2% to 15.3%** |'],
  ['If\nunits run to $18, the build is $360, 15.3% of a week.', 'If\nunits run to $18, the build is $432, 18.3% of a week.'],
  ['6. **Transactions, undo and durability stay with the key-value-store sibling**; the cache takes\n   prefix scan, value index and as-of reads as cards (section 8).',
   '6. **RULED 2026-10-02: transactions with nesting, undo / redo and durability are BUILT here**, as\n   the key-value track (section 3b), with a cold round on the Heizen brief. Distributed stays\n   spoken, striping a branch, the extra eviction rules linked.'],
  ['   `uid` pads to two digits and `word()` reaches seventy-nine, so 20 units fit;', '   `uid` pads to two digits and `word()` reaches seventy-nine, so 24 units fit;'],
]);
fs.writeFileSync(D + 'PLAN.md', plan);

// ---------------------------------------------------------------- ANNEX-CHECKLIST.md
let chk = edit('ANNEX-CHECKLIST.md', [
  ['| BEGIN / COMMIT / ROLLBACK; savepoints | OUT | sibling. On a cache it meets eviction of an uncommitted write; no row asks it. Spoken in u18 |', '| BEGIN / COMMIT / ROLLBACK; savepoints | APPLIES | u21 (a nested BEGIN is the savepoint) |'],
  ['| isolation between sessions | OUT | sibling; a cache has no sessions |', '| isolation between sessions | APPLIES | u21 (read-your-own-writes; others after COMMIT; the level chosen is said and run) |'],
  ['| nested transactions | OUT | sibling (Microsoft 2024-06, Heizen) |', '| nested transactions | APPLIES | u21 (Heizen\'s merge-into-parent and Microsoft\'s commit-all, both run) |'],
  ['| optimistic validation at commit | TOLD | u07 uses the same idea for a load; commit itself: sibling |', '| optimistic validation at commit | APPLIES | u21 (a version check at commit; the conflict and the retry forced) |'],
  ['| undo / redo; undo of a derived value | OUT | sibling. Undo of an entry the cache evicted is undefined; u18 rehearses saying so |', '| undo / redo; undo of a derived value | APPLIES | u22 |'],
  ['| snapshots | OUT | sibling. A cache is not the source of truth; "it may come back empty" is the spoken answer in u13 |', '| snapshots | APPLIES | u23 (SAVE; a background snapshot as the rep) |'],
  ['| a write-ahead log, fsync, compaction | OUT | sibling (Uber 2026-02 asks it of a Redis-like node) |', '| a write-ahead log, fsync, compaction | APPLIES | u23 (the log, truncation after a snapshot; the fsync policy is said with its trade) |'],
  ['| replay, recovery, torn writes | TOLD | u08: the write-behind queue lost in a crash is forced; replay: sibling |', '| replay, recovery, torn writes | APPLIES | u23 (a crash forced mid-write; a checksum on each record); u08 (the write-behind queue lost) |'],
  ['| idempotent replay | TOLD | u08 (a write-behind retry must be safe to repeat) |', '| idempotent replay | APPLIES | u23 (the log replayed twice gives the same state) |'],
  ['| sessions: per-client context | TOLD | u13 (the loop has one client; a session\'s own state is the sibling\'s) |', '| sessions: per-client context | APPLIES | u21 (a session owns its open transaction) |'],
  ['"sibling" is the key-value-store prep (`NEXT-PROBLEMS.md` section 1).', 'Updated by the ruling of 2026-10-02: the key-value track (u21 to u23) is built here.'],
]);
fs.writeFileSync(D + 'ANNEX-CHECKLIST.md', chk);

// ---------------------------------------------------------------- ANNEX-BRIEFS.md
let br = edit('ANNEX-BRIEFS.md', [
  ['| 1 Heizen | BEGIN / COMMIT / ROLLBACK per session | | sibling: a cache has no sessions |', '| 1 Heizen | BEGIN / COMMIT / ROLLBACK per session | u21 | |'],
  ['| 1 Heizen | reads inside a transaction see its own writes; others after COMMIT | | sibling |', '| 1 Heizen | reads inside a transaction see its own writes; others after COMMIT | u21 | |'],
  ['| 1 Heizen | without races on commits | | sibling |', '| 1 Heizen | without races on commits | u21 | |'],
  ['| 1 Heizen | SAVE snapshot | | sibling: a cache is not the source of truth |', '| 1 Heizen | SAVE snapshot | u23 | |'],
  ['| 1 Heizen | a background snapshot or a write-ahead log, restored on restart | | sibling |', '| 1 Heizen | a background snapshot or a write-ahead log, restored on restart | u23 | |'],
  ['| 1 Heizen | stretch: nested transactions | | sibling |', '| 1 Heizen | stretch: nested transactions | u21 | |'],
  ['| 1 Heizen | stretch: a secondary index (keys by value) | u15 (card C12) | |', '| 1 Heizen | stretch: a secondary index (keys by value) | u15 (card C12); u21 (the rep: in sync at commit) | |'],
  ['| 10 Coinbase | part 4: undo and redo | | sibling; u18 rehearses renegotiating it |', '| 10 Coinbase | part 4: undo and redo | u22; ladder u18 | |'],
  ['| 10 Coinbase | (2025-01) the value at a timestamp, per sub-key | | sibling: versions per sub-key are a store\'s history |', '| 10 Coinbase | (2025-01) the value at a timestamp, per sub-key | u22 (the rep) | |'],
  ['| 10 Coinbase | (2026-02) data persistence | | sibling |', '| 10 Coinbase | (2026-02) data persistence | u23 | |'],
  ['| 11 Microsoft transactions | `begin()`, nested | | sibling |', '| 11 Microsoft transactions | `begin()`, nested | u21 | |'],
  ['| 11 Microsoft transactions | `get` through the layers | | sibling |', '| 11 Microsoft transactions | `get` through the layers | u21 | |'],
  ['| 11 Microsoft transactions | `set` in the active transaction | | sibling |', '| 11 Microsoft transactions | `set` in the active transaction | u21 | |'],
  ['| 11 Microsoft transactions | `count()` of permanent keys | | sibling |', '| 11 Microsoft transactions | `count()` of permanent keys | u21 | |'],
  ['| 11 Microsoft transactions | `commit()` saves all nested | | sibling |', '| 11 Microsoft transactions | `commit()` saves all nested | u21 (as the second commit rule, beside merge-into-parent) | |'],
  ['| 11 Microsoft transactions | `rollback()` discards the top level | | sibling |', '| 11 Microsoft transactions | `rollback()` discards the top level | u21 | |'],
  ['| 11 Microsoft transactions | throwing with no active transaction | | sibling |', '| 11 Microsoft transactions | throwing with no active transaction | u21 | |'],
  ['| 14 Uber node | a write-ahead log | | sibling |', '| 14 Uber node | a write-ahead log | u23 | |'],
  ['"sibling" is the key-value-store prep.', 'Briefs 1, 10, 11 and 14 were replayed again after the ruling of 2026-10-02 (the key-value track).'],
]);
fs.writeFileSync(D + 'ANNEX-BRIEFS.md', br);
console.log('applied');
