// deck-update.js: the 2026-10-02 edit to D:/LLD-trial/VARIANT-DECK.md, kept as a script so the
// change can be read and is applied all-or-nothing (it throws before writing if any anchor is missing).
//   node research/deck-update.js
const fs = require('fs');
const F = 'D:/LLD-trial/VARIANT-DECK.md';
let s = fs.readFileSync(F, 'utf8');
if (s.includes('| C26 |')) { console.log('already applied'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('anchor missing: ' + a); s = s.replace(a, b); };

// evidence gained on existing cards
rep('BANK: Flipkart 2024, Goldman 2021, Arcesium 2021/22 |', 'BANK: Flipkart 2024, Goldman 2021, Arcesium 2021/22, Amazon 2025-07 / 2025-09 / 2025-11 |');
rep('BANK: Uber 2024, Opendoor 2024, Coinbase 2024 | stage-16-ttl', 'BANK: Uber 2024, Opendoor 2024, Coinbase 2024, Microsoft 2026-03, Amazon 2026-03 / 2026-07, Juspay 2026-06 | stage-16-ttl');
rep('BANK: Zoho 2024, Rippling 2024, Amazon 2024, Uber 2024, Opendoor 2024 | none', 'BANK: Zoho 2024, Rippling 2024 / 2026-06, Amazon 2024, Uber 2024, Opendoor 2024, Microsoft 2024-06 | none');
rep('BANK: Heizen 2026 (stretch) | none', 'BANK: Heizen 2026 (stretch), Microsoft 2024-06 (required, an OA) | none');
rep('BANK: Coinbase 2024, Atlassian 2026 | none', 'BANK: Coinbase 2024 (2024-10 adds "contains" search), Atlassian 2026 | none');
rep('BANK: MongoDB 2026, Oracle 2026 (LC 981), Cars24 2024 | none', 'BANK: MongoDB 2026, Oracle 2026 (LC 981), Cars24 2024, Confluent 2024-07, Uber 2023-10, Coinbase 2025-01, Amazon (nearest; out of order) | none');
rep('BANK: Microsoft 2025 (no library), most rounds |', 'BANK: Microsoft 2025 (no library), Confluent (size() and starvation), most rounds |');
rep('BANK: Heizen 2026, Gojek 2024, Rubrik 2019, Paytm 2021 | none', 'BANK: Heizen 2026, Gojek 2024, Rubrik 2019, Paytm 2021, Uber 2026-02, Coinbase 2026-02, LinkedIn 2024-02, BitGo 2024-02 | none');
rep('BANK: cache research feature "loader" |', 'BANK: cache research feature "loader", PhonePe 2024-11, Amazon 2022-01 |');
rep('BANK: PhonePe 2026, Paytm 2025 |', 'BANK: PhonePe 2026, PhonePe 2024-11 (write policy by configuration), Paytm 2025 |');
rep('BANK: OYO, Amazon, Microsoft, MakeMyTrip, Google (O8) |', 'BANK: OYO, Amazon, Microsoft (2025-10: distributed LRU, HLD then LLD), MakeMyTrip, Google (O8) |');
rep('BANK: Twilio 2022 | u45', 'BANK: Twilio 2022, Amazon 2025-08 / 2025-11 (recent files) | u45');
rep('map of tag to key sets, kept in sync | 15 | PREDICTED | none', 'map of tag to key sets, kept in sync | 15 | BANK (namespace half): Amazon 2022-06 (two services, one key, kept apart); tags still PREDICTED | none');
rep('a cache per tenant, or per-tenant counters | 15 | PREDICTED | none', 'a cache per tenant, or per-tenant counters | 15 | BANK: Cleartrip 2025-01 (a per-user L1 of 5) | none');

const cards = [
  '| C26 | "Make it multi-level: L1, L2 ... Ln." | M5+M2 | a full level: drop the victim or DEMOTE it to the next? a hit lower down: promote to L1? grow a new level when the last is full? delete from every level? stats per level, over the last N operations? | a list of caches; the eviction listener of level i writes into level i+1; read top-down | 25 | BANK: PhonePe 2024-11 / 2025-11, Flipkart (undated), Cleartrip 2025-01, Amazon 2025-06 | u35 partial (two tiers, promotion only) |',
  '| C27 | "Misses exceed hits. Is the cache too small, or is the policy wrong?" | M6 | what would each look like? what do you count? | a ghost list of recently evicted keys: a miss that hits the ghost was a CAPACITY miss; plus the same trace under a second rule | 10 | BANK: Microsoft 2026-03 | told in pieces (u09, u12) |',
  '| C28 | "Add getAverage() over what is in the cache." | M4 | over live entries only? after an expiry nobody has noticed yet? | a running sum and count, changed on every put and on EVERY exit (evict, expire, remove) | 10 | BANK: Confluent 2022-01, 2025-03 (+ four undated) | none |',
  '| C29 | "Switch the eviction policy while it runs." / "Add a new policy, now." | M6+M3 | does the new rule inherit the old order? is the switch atomic for readers? | re-register every live entry with the new policy under the lock; a policy is one new file | 10 | BANK: Flipkart 2024-06, Flipkart 2024-07 | build-time only (u05-u07) |',
  '| C30 | "Let me choose where values live: heap, disk, remote." | M5 | is this a second seam or a tier? who serializes? what if the storage fails? | a storage interface beside the eviction interface; the index keeps the key, the storage keeps the value | 15 | BANK: Amazon 2023-10, PhonePe 2024-11 (extension) | none as a seam |',
  '| C31 | "Add getRandom() in O(1)." | M4+M8 | uniform over live keys? must it count as a use? | an array of keys plus key-to-index; swap-with-last on every exit | 10 | BANK: Uber 2022-08, 2022-11, 2026-06; Visa 2025 | none as an operation |',
  '| C32 | "Give me a cache manager: named caches from configuration." | M6 | one config per cache? get-or-create atomic? a shared budget or one each? | a registry of name to cache built by the builder; computeIfAbsent | 10 | BANK: Amazon 2024-11, PhonePe 2024-11 (extension), Ixigo 2024-11 | u07 partial (a builder by name) |',
  '| C33 | "No capacity: a set (or counter) whose entries expire. Count the live ones." | M1 | discard stale entries or only hide them? count per key and in total? is time always increasing? | a queue or heap of deadlines + per-key counts; purge before every answer | 15 | BANK: Amazon 2022-06, 2022-09, 2024-09, 2025-04; Uber 2024-04, 2025-05, 2025-11; MongoDB 2025-10; Meesho | mechanism u19-u21; the shape none |',
  '| C34 | "Record a visit; give me the first user who visited exactly once." | M7 | a disguised LRU: what leaves the list on a second visit, and can it come back? | map of user to node + a list of once-only users + a set of repeaters | 15 | BANK: Amazon 2024-06, 2024-09, 2022 | none |',
  '| C35 | "Also return the n-th item received." / "the N most recent, each with a size." | M4 | n counted over live entries or all ever received? | the order list walked from one end, or an index kept beside it | 10 | BANK: Amazon 2022 (two rows) | none |',
  '| C36 | "The lookup is a query with filters. What is the cache key?" | M1 | are two filter orders the same key? which fields belong in it? which data change invalidates it? | a canonical, immutable key object with equals and hashCode | 10 | BANK: Amazon (posted 2025-03), Cleartrip 2025-01, Uber 2025-06 (memoize) | u04 partial |',
  '| C37 | "Each key has sub-keys: all values of a key, the latest for a pair, delete a sub-key." | M2 | does deleting the last sub-key delete the key? one entry or many for eviction? | a map of maps; the parent entry owns its children | 15 | BANK: Coinbase 2025-01 | none |',
].join('\n');
rep('\n\n## Cards for any problem (general)', '\n' + cards + '\n\n## Cards for any problem (general)');

rep('| G08 | "Change the configuration while it runs." | M6 | swap an immutable config object atomically | 10 | common |',
  '| G08 | "Change the configuration while it runs." | M6 | swap an immutable config object atomically | 10 | common |\n'
  + '| G09 | "Write the unit tests for it." / "Do it test-first." | M5 | name the edges first; one oracle replay; a random-operation test that checks the invariants after every step | 10 | BANK: Microsoft 2025-10 (distributed LRU, TDD), Confluent 2025-07, Cleartrip 2025-01, Meta 2025-11 (staged OA with tests) |');

rep('\n\n## Drill log', '\n| 2026-10-02 | cards C26-C37 and G09 added; evidence added to C02, C03, C08, C09, C11, C13, C14, C15, C16, C17, C20, C22; C23 (namespace half) and C25 moved from PREDICTED to BANK; briefs 4-17 added to the brief bank in `CROSS-CUTTING-REQUIREMENTS.md` | live-bank delta against the 2026-09-16 snapshot: 505 rows read; `D:/LLD-trial/cache-spine/research/DELTA.md` |\n\n## Drill log');

fs.writeFileSync(F, s);
console.log('applied; cache cards now: ' + (s.match(/^\| C\d\d \|/gm) || []).length + ', general: ' + (s.match(/^\| G\d\d \|/gm) || []).length);
