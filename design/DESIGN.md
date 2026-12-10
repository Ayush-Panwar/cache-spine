# The destination: one cache that carries every concern and every card

Written 2026-10-03 by the design session. This is the solution every unit builds toward. It is
built and it runs: the code is `design/final/` (72 Java files; the product is 54 files, 3,645
lines, none wider than 84 columns), the stages peeled from it are `design/stages/`, and what ran is `design/RUN.txt`.

- Skill: `~/.claude/skills/lld-prep/SKILL.md`, sha256 `bb69226845ce6b19fc9e47c7770fa47efe5d75c49cf723d83a99f6608daa80f1`.
- Source of truth: `design/tower/` (one tagged tree). `node design/tools/peel.js` writes the 16
  stages and `final/` from it; `bash design/tools/run.sh` compiles and runs them all;
  `node design/tools/reshape.js` counts what changed shape between stages.
- Result of the last run: 16 stages and `final`, each compiles, each entry file runs, each oracle
  ends `VERDICT: PASS` (the last stage: 6 seeds, 308,400 operations, 126,460 checks, 0 failures).
  Reshapes over the 15 stage steps: **1** (section 8). Lines rewritten inside methods: 38.

**Approved 2026-10-03, with every point of section 9 as recommended.**

## 1. Packages and classes

```
Main.java  RulesMain  ExpiryMain  ThreadsMain  ExitsMain  BytesMain  LoadingMain  StoreMain
DependMain  DepEvictMain  LevelsMain  WrappersMain  AssemblyMain  TransactMain  UndoMain  DurableMain

models/       Node  NodeList  Audit                                   stage 1
              Clock  ManualClock  ExpiryHeap                          stage 3
              RemovalCause  RemovalEvent  CacheStats                  stage 5
              Load                                                    stage 7
              StoreWrite                                              stage 8
              DependencyGraph                                         stage 9
              LevelSpec  LevelStats                                   stage 11
              FrequencySketch                                         stage 12
              Write  WriteLayer  ConflictException                    stage 14
              Command                                                 stage 15
services/     Cache                                                   stage 1
              CacheBuilder                                            stage 3
              LeveledCache                                            stage 11
              CacheManager  CommandLoop                               stage 13
              Session                                                 stage 14
              WriteCommand  History                                   stage 15
strategies/   EvictionPolicy  LruPolicy  LfuPolicy  FifoPolicy  ClockPolicy  Policies     stage 2
              ExpiryPolicy  ExpireAfterWrite  ExpireAfterAccess       stage 3
              RemovalListener                                         stage 5
              Weigher                                                 stage 6
              Loader                                                  stage 7
              WritePolicy  WriteThrough  WriteBehind                  stage 8
              PolicyWrapper  ParentGuardPolicy  LeastImpactPolicy     stage 10
              PinningPolicy  TinyLfuPolicy                            stage 12
              CommitRule  MergeIntoParent  CommitAll                  stage 14
repository/   Store  MapStore                                         stage 8
              Journal  Codec                                          stage 16
lab/oracle/   Invariants  RandomOps                                   stage 1, grown by every stage
```

Who holds whom (an arrow reads "has a"; a dotted arrow reads "is a"):

```
CommandLoop --> Session --> Cache <-- LeveledCache (a list of whole caches)
                  |           ^  \
                  |           |   <-- CacheManager (name -> cache)
                  v           |
        CommitRule, History   CacheBuilder builds it
        (WriteCommand ..> Command)

Cache --> Map<K, Node>                 the index: one lookup per hit
      --> EvictionPolicy               the order; it links the same Node objects
             ..> LruPolicy, FifoPolicy, ClockPolicy --> NodeList --> Node.prev / Node.next
             ..> LfuPolicy --> one NodeList per use count
             ..> PolicyWrapper --> EvictionPolicy          (a rule around a rule)
                    ..> ParentGuardPolicy, LeastImpactPolicy, PinningPolicy, TinyLfuPolicy
      --> ExpiryHeap, ExpiryPolicy, Clock
      --> ReentrantLock                the one lock
      --> CacheStats, RemovalListener, a list of RemovalEvent waiting to be told
      --> Weigher
      --> Loader, Map<K, Load>         one load in flight per key
      --> Store, WritePolicy, a queue of StoreWrite, a second lock for the flusher
      --> DependencyGraph
      --> Journal
```

One sentence for the whole picture: **the cache owns the map and the lock; everything that varies
is behind an interface it is handed; and everything per entry is a field on the one Node.**

## 2. The node

`models/Node<K, V>`: one class, shared by the cache and the rule. No `Entry`, no second node
class inside a rule (your choice, 2026-10-03).

| field | type | added by | what it is |
|---|---|---|---|
| `key` | `final K` | stage 1 | the key; the list needs it to tell the map which key left |
| `value` | `V` | stage 1 | the value |
| `prev`, `next` | `Node<K, V>` | stage 1 | its place in the order. Whichever rule is in use links these |
| `freq` | `int` | stage 2 (LFU) | how many times it was used |
| `referenced` | `boolean` | stage 2 (CLOCK) | read since the hand last passed |
| `ttl` | `long` | stage 3 | its time to live; 0 means it never expires. Kept so a read can start it again |
| `expiresAt` | `long` | stage 3 | the tick it stops being live; `Long.MAX_VALUE` by default |
| `weight` | `int` | stage 6 | what it costs of the capacity; 1 by default |
| `absent` | `boolean` | stage 7 | a remembered "the loader found nothing" |
| `dirty` | `boolean` | stage 8 | written here, not yet in the store |
| `cost` | `long` | stage 10 | what it costs to compute again; 1 by default |
| `pinned` | `boolean` | stage 12 | never chosen as a victim |
| `version` | `long` | stage 14 | the number of the write that made its value |

Each field has a default that changes nothing, so an earlier stage's behaviour is untouched when
the field arrives. The fields are public because the cache (`services`), the rules (`strategies`)
and the list (`models`) sit in three packages; the node itself never crosses the public API.

A new per-entry attribute from a card (priority for C04, an owner for C25, a slot for C31, tags
for C23) is one more field here. The write path never changes its signature for it, because the
write path is handed a whole node (section 4).

## 3. The seams

| seam | its methods, final | which stage adds each | values built |
|---|---|---|---|
| `EvictionPolicy<K, V>` | `onInsert(node)`, `onAccess(node)`, `onRemove(node)`, `coldFirst()` | all four at stage 2 | LRU, LFU, FIFO, CLOCK |
| | `default boolean protects(node)` (false) | stage 10 | overridden by `ParentGuardPolicy`, `PinningPolicy` |
| | `default boolean admit(key, victims)` (true) | stage 12 | overridden by `TinyLfuPolicy` |
| `PolicyWrapper` (abstract) | passes all six to the rule inside | stage 10 (five), stage 12 (`admit`) | 4 wrappers |
| `ExpiryPolicy` | `afterCreate(now, ttl)`, `afterUpdate(now, ttl, current)`, `afterRead(now, ttl, current)` | stage 3 | after write, after access |
| `Clock` | `now()` | stage 3 | system, manual |
| `RemovalListener<K, V>` | `onRemoval(event)` | stage 5 | any lambda |
| `Weigher<K, V>` | `weigh(key, value)` | stage 6 | count (the default), bytes |
| `Loader<K, V>` | `load(key)` | stage 7 | any lambda; the store's `read` from stage 8 |
| `Store<K, V>` | `read`, `write`, `delete` | stage 8 | `MapStore` |
| `WritePolicy` | `flushNow(queued)` | stage 8 | write-through, write-behind |
| `CommitRule<K, V>` | `commit(layers)` | stage 14 | merge into parent, commit all |
| `Command` | `execute()`, `undo()` | stage 15 | `WriteCommand` |
| `Codec<T>` | `encode`, `decode` | stage 16 | strings |

Three points about the rule interface, because it is the one an interviewer reads first.

- **It is handed the node, not the key.** The rule links the node it is given through the node's
  own `prev` and `next`. So a hit is one map lookup and a few pointer writes; no rule keeps a
  second map from key to its own node.
- **It offers candidates; it does not evict.** `coldFirst()` returns every node, the one it would
  evict first at the front. The cache walks that, skips what must not leave, takes as many as it
  needs, and only then removes them through `onRemove`. A rule with an `evict()` method would
  remove one node before the cache knew whether the put could go ahead at all.
- **It grows by default methods.** `protects` and `admit` arrive later with a default body, so the
  four plain rules written in stage 2 are never touched again. Measured: `LruPolicy`, `LfuPolicy`,
  `FifoPolicy`, `ClockPolicy` and `Policies` are byte-identical from stage 2 to stage 16.

A rule's methods run under the cache's lock, because the lock is what guards the rule's order.
So a rule, an expiry policy and a clock must be quick and must not call the cache. Everything
else the caller supplies (weigher, cost function, loader, store, listener, the function given to
`compute`) runs outside the lock.

## 4. The sequences

### put(key, value, ttl)

| step | what | why here |
|---|---|---|
| 1 | Refuse a null key or value. | The cheapest check; nothing touched. |
| 2 | Build a node that is not in the cache yet (`newNode`): call the weigher and the cost function, set the ttl, mark it as needing a store write. | These are the caller's code. They run before the lock, never under it. The node is the carrier: a later concern adds a field, not a parameter. |
| 3 | Lock. | |
| 4 | `write(fresh)` starts: clear up to 16 entries whose deadline has passed (`expireDue`). | The expired are free room. A live entry is never evicted while a dead one holds space. Bounded, so one put never pays for a thousand. |
| 5 | Find the key's node. An expired one leaves through the funnel and counts as absent. | An update of a dead entry is an insert. |
| 6 | DECIDE. A value heavier than the whole capacity: refused. Otherwise work out the room needed (the new weight, or the growth of an update) and ask `selectVictims`: walk `coldFirst()`, skip the node being written, skip what the rule protects, take each candidate with everything computed from it, stop when there is room. No such set: refused. | Everything that can say no says it before any LIVE entry changes. A refused put returns with every live entry as it was; entries already expired may have been cleared in step 4 (they were dead already). The oracle compares the live entries of the two audits on every refusal. |
| 7 | A new key asks `admit(key, victims)`. Lost: refused. | The contest is against the entries that would really leave, so it comes after they are chosen and before any of them leaves. |
| 8 | MUTATE. Each victim leaves through `exit(victim, EVICTED)`. | From here nothing can fail. |
| 9 | Update the held node (its old value is told as REPLACED; the rule is told `onAccess`) or insert the fresh one (`map.put`, `onInsert`). Set weight, deadline, flags, cost. | One node per key for its whole life, so the rule's count and position carry over an update. |
| 10 | If the deadline moved earlier, push a heap pair. Mark any load of this key overtaken. Queue the store write. Number the write (`version`). Append to the journal. | Each line belongs to one concern and was added by its stage. |
| 11 | On an update: what was computed from this key is dropped, or queued to be computed again. | The value changed, so they are wrong now. |
| 12 | Unlock. Then `afterUnlock()`: tell the listener the queued events; flush the store queue if the write policy says so, or if a dirty entry just left; recompute what is stale, each entry after what it depends on. | Listener, store and loader are the caller's code. |

### get(key)

| step | what | why here |
|---|---|---|
| 1 | Lock. Find the node; an expired one leaves through the funnel and counts as absent. | Before the rule hears of it: an expired entry must not be promoted or counted as a hit. |
| 2 | Live: tell the rule `onAccess`; a ttl that counts from the last use is started again; count a hit; return the value. | A remembered absence is a hit that returns null: the loader is not asked again. |
| 3 | Absent: count a miss. No loader: return null. | |
| 4 | With a loader: join the load in flight for this key, or register a new one, **in the same hold of the lock that saw the miss**. | If the load were registered after unlocking, a put could land in between and the load would later store an older value over it. |
| 5 | Unlock; `afterUnlock()`. | |
| 6 | The thread that registered the load flushes the store queue, then calls the loader; every other thread waits for its answer. | The flush first, so a read-through cannot miss a write that is still queued. |
| 7 | Lock; forget the load; if it was not overtaken, store what it found through the same `write` as a put (a null is stored as an absence if that is configured). Unlock. | Overtaken means a write or a remove of this key happened while the loader ran: the loaded value is already old, and is returned to its waiters but not stored. |

### remove(key)

| step | what | why here |
|---|---|---|
| 1 | Lock. Mark any load of this key overtaken. Queue a delete for the store. | A load that started before the remove must not bring the value back. |
| 2 | Find the node; absent: return null. | |
| 3 | `exit(node, REMOVED)`, the funnel: out of the map; `onRemove` on the rule; weight given back; a dirty entry asks for a flush; the event is counted and queued; the journal gets a delete; every entry computed from it leaves through the same funnel with cause DEPENDENCY. | One method, so "every exit is told once" is true by construction. A new concern that must hear every exit adds one line here. |
| 4 | Unlock; `afterUnlock()`. | |

Every way out uses step 3: evicted, expired (found by a read, by a write's purge, or by the
sweep), removed, cleared, invalidated, refused by the store, or dragged out by a dependency.

### Complexity of every public operation

n = entries, f = distinct use counts, d = entries computed from a key, w = writes in a set,
L = levels, q = queued store writes.

| operation | cost | note |
|---|---|---|
| `get` | O(1) | every rule. A read under expire-after-access writes one field, no heap work |
| `put` | O(1); O(log n) when it pushes a heap pair | plus at most 16 heap pops of purge. Eviction is O(1) a victim for LRU and FIFO, O(1) for LFU from the lowest count's list, amortised O(1) for CLOCK |
| `put` under LFU needing more victims than the lowest list holds | O(f log f) | the counts are sorted only then |
| `put` under least impact | O(n log n + n·d) | it sorts every candidate. Said aloud; an impact kept up to date per entry is the next step |
| `remove`, `peek`, `containsKey`, `size`, `pin`, `version` | O(1) | `remove` with dependents: O(d) |
| `putIfAbsent`, `replace` | as `put` | one hold of the lock |
| `compute` | as `put`, per attempt | repeats only if another thread wrote the key in between |
| `sweep(k)` | O(k log n) | |
| `keys`, `clear`, `invalidateAll`, `setPolicy`, `audit`, `save` | O(n) | |
| `addDependency` | O(edges above the parent) | the walk that refuses a cycle |
| a change to a key with dependents | O(d + their edges) | Kahn's algorithm over what is below it |
| `flush` | O(q) store calls | never under the cache lock |
| `LeveledCache.get`, `put` | O(L) | a put can push one entry down each level |
| `Session.get` | O(open layers) | |
| `Session.set`, `delete`, `begin`, `rollback` | O(1) | |
| `Session.commit`, `undo`, `redo`, `Cache.applyAll` | O(w) | one hold of the lock; one journal record |
| restart | O(snapshot + log) | |

Memory, per entry: one node (two links, and one field per concern). A heap pair for each write
that moves a deadline earlier, until it comes to the top. Two set entries per dependency edge.
The sketch is a fixed 4 x 256 counters, whatever the cache holds.

## 5. Where every concern and every card lands

"Built" means it is in `design/final/` and runs. For the rest, the cell says what a learner
would add. No cell changes the type, name or signature of anything that exists.

### The plan's concerns

| concern | lands as |
|---|---|
| the core | `Cache` (map, capacity), `Node`, `NodeList` |
| rules | 4 classes behind `EvictionPolicy`; `Policies.byName`; `Cache.setPolicy`; constructor `Cache(int, EvictionPolicy)` |
| expiry | fields `Node.ttl`, `Node.expiresAt`; `ExpiryHeap`; `ExpiryPolicy`; methods `put(k, v, ttl)`, `sweep`; private `find`; `CacheBuilder` arrives here |
| threads | field `Cache.lock`; `lock`/`try`/`finally` lines around every public body; private `write(fresh)` and `newNode`; methods `putIfAbsent`, `replace`, `compute`, `startSweeper`, `close` |
| exits and statistics | private `exit`, `tell`, `afterUnlock`, `deliver`; `RemovalListener`; `RemovalCause`, `RemovalEvent`, `CacheStats`; methods `remove`, `peek`, `containsKey`, `clear`, `stats` |
| byte budget | `Weigher`; fields `Node.weight`, `Cache.weight`; private `selectVictims` |
| loading | `Loader`; `Load`; field `Cache.loads`; private `joinLoad`, `finishLoad`, `overtake`; field `Node.absent` |
| the store | `Store`, `MapStore`; `WritePolicy` and 2 classes; `StoreWrite`; fields `writes`, `flushLock`, `flushDue`, `Node.dirty`; methods `flush`, `invalidate`, `invalidateAll` |
| dependencies I | `DependencyGraph`; method `addDependency`; private `family`, `dependentsChanged`, `recompute`; 4 lines in `exit` |
| dependencies II | `PolicyWrapper`, `ParentGuardPolicy`, `LeastImpactPolicy`; default method `protects`; field `Node.cost`; private `wrap`, `impact` |
| levels | `LeveledCache` over a list of whole caches; `LevelSpec`, `LevelStats`; field `RemovalEvent.expiresAt` |
| wrappers | `PinningPolicy`, `TinyLfuPolicy`, `FrequencySketch`; default method `admit`; field `Node.pinned`; methods `pin`, `unpin` |
| the assembly | `CacheBuilder.validate`; `CacheManager`; `CommandLoop` |
| transactions, nested | `Session`, `WriteLayer`, `Write`, `ConflictException`; `CommitRule` and 2 classes; methods `Cache.applyAll`, `version`, `clock`; field `Node.version` |
| undo and redo | `Command`, `WriteCommand`, `History`; methods `Session.undo`, `redo`; field `Write.version` |
| durability | `Journal`, `Codec`; methods `Cache.save`, private `recover`; 1 line in `write`, 1 in `exit`, 2 in `applyAll` |

### The cards

Cards that add derived state (an index, a sum, an array) all land the same way, so it is said
once: **a field on `Cache`, kept true at the two points every entry passes, `write()` when it
enters or changes and `exit()` when it leaves, plus one method that reads it.** Below this is
written "derived state".

| card | lands as |
|---|---|
| C01 LFU | built: `LfuPolicy`, `Node.freq` |
| C02 pluggable rule | built: `EvictionPolicy`, `Policies` |
| C03 TTL per key | built: `put(k, v, ttl)`, `ExpiryHeap` |
| C04 expired, then priority, then LRU | field `Node.priority`; a class `PriorityPolicy` behind `EvictionPolicy` (a sorted map from priority to a `NodeList`); expired-first is already step 4 of put |
| C05 byte budget | built: `Weigher` |
| C06 dependencies | built: `DependencyGraph`, `addDependency` |
| C07 least recompute cost | built: `LeastImpactPolicy`, `Node.cost` |
| C08 transactions | built: `Session`, `applyAll` |
| C09 nested | built: the layer stack; `CommitRule` |
| C10 undo, redo | built: `WriteCommand`, `History` |
| C11 prefix scan | derived state: a sorted set of keys; method `scan(prefix)` |
| C12 value index, COUNT | derived state: value to keys. It is true at COMMIT and invisible before it for free, because a commit goes through `write()` and `exit()` |
| C13 value as of a time | field `Node.history` (a sorted map of tick to value), one line in `write()`; method `getAsOf(key, tick)` |
| C14 thread-safe | built: the one lock |
| C15 survive a restart | built: `Journal` |
| C16 loader | built: `Loader`, single flight |
| C17 write-through, write-behind | built: `WritePolicy` |
| C18 tell me on eviction | built: `RemovalListener` |
| C19 hit rate | built: `CacheStats.hitRate()` |
| C20 more than one machine | spoken. A class that routes a key to one of several whole caches, composed the way `LeveledCache` is. Nothing inside `Cache` changes |
| C21 command line | built: `CommandLoop` |
| C22 push / pull, ids increase | configuration: the cache with `FifoPolicy`. No new code in the product |
| C23 tag / namespace | field `Node.tags`; derived state: tag to keys; methods `tag(key, tag)`, `invalidateTag(tag)` |
| C24 pinned | built: `PinningPolicy` |
| C25 per tenant | configuration: one cache per tenant from `CacheManager` |
| C26 multi-level | built: `LeveledCache` |
| C27 size or policy? | a second small `Cache` of evicted keys fed by a `RemovalListener` (the ghost), and one counter; one line in the miss branch of `get` |
| C28 average over live entries | derived state: a running sum and count |
| C29 switch the rule live | built: `setPolicy` |
| C30 where values live | a `Storage` interface and a class that composes `Cache<K, Handle>` with it; the storage is freed from the removal event, which is safe because every exit is told once |
| C31 getRandom | field `Node.slot`; derived state: an array of nodes, swap-with-last in `exit()`; method `getRandom()` |
| C32 cache manager | built: `CacheManager` |
| C33 expiring set, counter | configuration: no capacity, a ttl; `sweep` then `size` is the live count; a counter is `compute` |
| C34 first user seen once | configuration (`FifoPolicy`, remove on the second visit) and one method `eldest()`: the first of `coldFirst()` |
| C35 n-th item, N most recent | method `nth(n)` walking `coldFirst()`; method `NodeList.hotFirst()` for the most recent |
| C36 the key as a query | a key class with `equals` and `hashCode`, used as `K`. Nothing in the cache changes |
| C37 sub-keys | a key class (key, sub-key) as `K`, and derived state: key to its sub-keys |
| G01 thread-safe | C14 |
| G02 undo | C10 |
| G03 plans as data | data in the supplier handed to `CacheManager.cache(name, ...)`: a lookup, never a branch |
| G04 survive a restart | C15 |
| G05 notify | C18 |
| G06 hold for N minutes | another prep. Here it would be `put(key, hold, ttl)` and the EXPIRED event |
| G07 retry must not repeat | another prep. Here it would be `putIfAbsent(requestId, result)` |
| G08 change configuration live | built for the rule (`setPolicy`) and for levels (they grow). The capacity: method `resize(n)`; the field is not final for this reason |
| G09 write the tests | built: `Invariants`, `RandomOps` |

The absorb reps of the plan land the same way: resize (a method), async get (a method on
`Cache` and one on `Load`), the order for a set of changed keys (a method on `DependencyGraph`),
add or remove a level (methods on `LeveledCache`), a snapshot that does not block writers (the
body of `save` and a method on `Journal`).

## 6. Patterns and principles

| name | the class that carries it | the sentence to say |
|---|---|---|
| Strategy | `EvictionPolicy` and its four rules; also `ExpiryPolicy`, `Weigher`, `Loader`, `WritePolicy`, `CommitRule` | "The cache does not know how a victim is chosen. It tells the rule what happened and asks which node is coldest; LFU was one new class." |
| Factory (a static factory method) | `Policies.byName` | "One place knows which names exist, so a rule chosen from configuration is one line there." |
| Builder | `CacheBuilder` | "The third constructor argument was the signal. Every option has a default that changes nothing, and a configuration that means nothing is refused before a cache exists." |
| Decorator | `PolicyWrapper`, `PinningPolicy`, `ParentGuardPolicy`, `LeastImpactPolicy`, `TinyLfuPolicy` | "A wrapper is a rule around a rule. Pinning overrides one question, `protects`, and passes the rest through, so it works over LRU and LFU alike." |
| Observer | `RemovalListener`, `RemovalEvent` | "Events are queued under the lock and delivered after it, so a listener can call the cache back and a slow one holds nobody up." |
| Command | `Command`, `WriteCommand`, `History`; the handler table in `CommandLoop` | "A change is an object that can take itself back. Undo is two stacks." |
| Memento | the write-set that `applyAll` returns; the snapshot | "Applying a write-set returns what it overwrote. That returned set is the undo." |
| Unit of Work | `WriteLayer` | "A transaction collects its writes and hands them over once; the cache applies all of them or none." |
| Iterator | `coldFirst()` | "The rule exposes its order without exposing its lists." |
| Null object (neutral default) | the default weigher, cost function, expiry policy | "No weigher means weight 1, so the count-based cache is the byte-based cache with a trivial weigher: one code path." |
| Registry | `CacheManager` | "Get-or-create by name, in one atomic step." |
| Sentinel | `NodeList.head` | "One dummy node makes the list a ring, so insert and unlink have no empty-list case." |
| Read-through, write-through, write-behind | `Loader` over `Store`; `WritePolicy` | "The cache queues writes in its own order; the policy only says when the queue is emptied." |
| Write-ahead log, snapshot | `Journal` | "A record is on disk before the change is visible to anyone else, and a transaction is one record." |
| Singleton, NOT used | `CacheManager` is an object you create | "A static instance would make two tests share one cache. I pass the manager in." |

| principle | where | the sentence to say |
|---|---|---|
| single responsibility | the rule orders, the heap times, the graph relates, the journal persists; `Cache` coordinates | "Each of those can be read and tested alone. `Cache` is the one place that holds the lock, which is why it is the largest class." |
| open / closed | a rule, a wrapper, a write policy, a commit rule is a new class | "Measured: the four rule files did not change from stage 2 to stage 16." |
| Liskov substitution | any `EvictionPolicy` works in `Cache`; a wrapped rule works wherever a rule does | "With one owned exception: CLOCK's `coldFirst()` changes its own bits." |
| interface segregation | six small interfaces instead of one `CacheExtension`; default methods on the rule | "A plain rule implements four methods. It never sees `admit`." |
| dependency inversion | `Cache` depends on `Store`, `Loader`, `Clock`, not on a database or `System.currentTimeMillis` | "That is why the tests run on a clock moved by hand." |
| composition over inheritance | `LeveledCache` has caches; a wrapper has a rule; `Session` has a cache | "No class extends `Cache`." |
| encapsulation | the node never leaves; the lock is inside | "There is no way to get an unlocked cache." |
| tell, don't ask | `onInsert`, `onAccess`, `onRemove` | "The cache does not read the rule's lists to keep them right." |
| fail fast | `CacheBuilder.validate`, the cycle refused at `addDependency`, null refused at `put` | "A bad input is refused where it enters, with nothing changed." |
| YAGNI | no striping, no timer wheel, no second storage seam | "Each is one class at a named seam. I would add it when a measurement asks for it." |

## 7. The decisions an interviewer would challenge

| decision | the alternative | why it lost |
|---|---|---|
| The rule links the cache's own node | the rule keeps a map from key to its own node | Two lookups per hit and a second node class. This is what the first stage 2 did, and what you ruled out. |
| The list is a class, `NodeList` | `head`, `tail`, `link`, `unlink` inside `Cache` | In `Cache` they would have to move out when the rule becomes pluggable. As a class, the list is typed once: stage 2 adds a counter (`size`, `isEmpty`, for LFU and CLOCK), and from then on `NodeList` is unchanged to the end, used by four rules. |
| `coldFirst()` candidates | `K evictKey()`, the textbook interface | With `evict()` the rule removes before the cache knows the put can go ahead, cannot skip a pinned entry, and cannot give two victims for one heavy value. `coldFirst()` costs one more line in stage 2 and is never changed. |
| One `ReentrantLock` | a read-write lock | Under LRU a read reorders the list: every read is a write. A read-write lock is right for a plain map, and stage 4 runs both. |
| One lock | striping, or a concurrent map with a lock per node | The cache has global state (the budget, the heap, the graph, the sketch). Each stripe would need its own or share one. Striping is one class over N whole caches when a measurement asks for it. |
| The lock is inside the cache | a `SynchronizedCache` wrapper | A wrapper cannot keep the caller's code outside the lock, and cannot make `putIfAbsent` one step without holding the lock across two calls. |
| One funnel for every exit | each path removes the entry itself | The earlier prep forgot the byte count on one path and the listener on another. With one method, a new concern adds one line and cannot miss a path. |
| Decide, then mutate | store, then evict until it fits | The earlier prep's defect: a refusing rule threw with the cache over its budget. |
| `put` returns nothing; a refusal is counted | return a boolean, or throw | `void put` is the shape every interviewer expects. **Owned weakness:** a refused update leaves the old value in place, and the caller is not told. Caffeine evicts the old value instead. |
| A miss is `null`; null values are refused | `Optional`, or a sentinel | One meaning for null. A remembered absence is a flag on the node, not a null value. |
| Expiry: lazy on read, a heap purged on write, a sweep | a timer per key; a timer wheel | A timer per key is a thread or a task per entry. A wheel is O(1) but coarse; it is one class in place of `ExpiryHeap`. |
| Heap pairs are left to go stale | a heap that can find and remove a pair | Finding a pair is O(n), or needs an index kept in step with the heap. A stale pair costs one pop. |
| Events delivered after the lock, by the calling thread | under the lock; or by an executor | Under the lock a listener that calls back deadlocks or re-enters. An executor loses "told before the put returns", which the levels rely on. |
| `get` itself loads | a `LoadingCache` class around the cache | The miss and the registration of the load must be one hold of the lock. A wrapper cannot do that. |
| Writes are queued under the lock and flushed in order by one flusher | call the store after unlocking | Two writers can then reach the store in the other order, and the cache and the store disagree for good. **Owned weakness:** write-through is serial. |
| A write the store refuses takes its entry out of the cache | keep it and retry | The cache must not claim what the store refused. **Owned weakness:** under write-behind that write is lost; that is what write-behind costs. |
| A cycle is refused when the edge is added | found later, when computing an order | Refused at the door, the graph is always a DAG and Kahn's algorithm never fails. |
| Protection and admission are questions the cache asks the rule | a wrapper that chooses its own victim | Then the result depends on the order of the wrappers. Here the contest sees the real victims, and both orders give the same answer (run in `WrappersMain`). |
| Levels are whole caches behind one more lock | one cache with a level number on each node | A level has its own capacity and rule, which is exactly what a cache is. **Owned weakness:** the outer lock makes the levels serial. |
| A transaction is a layer outside the cache, applied once | hold locks while the transaction is open | A client that never commits would hold them for ever. |
| First commit wins, by version | last write wins | A transaction that read a value and wrote from it must not overwrite a newer one. **Owned:** an entry that expired or was evicted since it was seen also counts as changed. |
| Undo is the inverse write-set | a class per kind of command with hand-written inverse | One class covers a set, a delete and a whole transaction. It puts back the old version number too, so the undo below it still applies. |
| The journal is written under the lock | a queue and group commit | The order of records must be the order of commits, and a record must be on disk before the change is visible. **Owned weakness:** disk I/O under the lock. |
| The journal holds values and deadlines only | also log pins, dependencies, the rule's order | Those are a cache's working state. **Owned:** after a restart there are no pins and no edges. |
| `Cache` is one class of about 1,100 lines (1,099 in `final/`, comments included) | split it into collaborators | Every concern reads and writes state under the one lock. Split, each part would need the others' internals. The variation is in the strategies; `Cache` is the sequence. |
| CLOCK's sweep changes bits while only looking | a pure `coldFirst()` | CLOCK is defined by the sweep. **Owned:** asking CLOCK for candidates, even `keys()`, gives second chances. |
| LFU: a map from count to list, and the lowest count | a linked list of counts | The map is the shape interviewers know. **Owned:** after a removal empties the lowest list, the next eviction sorts the counts once. |
| `audit()` is a public method of the product | reflection from the test | The sheet must read the inside in one consistent copy, under the lock. It is marked as a test hook. |
| A ttl set inside a transaction counts from the SET | from the COMMIT | A deadline is then one absolute number from the moment it is said, the same in the layer, in the cache, in the undo and in the log. |

## 8. Stable shapes: the check, and the one reshape

`reshape.js` compares the compiled classes of each pair of consecutive stages (`javap -p`: every
class, field and method, private ones included). Something the earlier stage has that the later
stage does not have in exactly that form counts as one reshape. Result: **1 over 15 steps.**

**R1, stage 1 to stage 2: `Cache.list` (a `NodeList`) is replaced by `Cache.policy` (an
`EvictionPolicy`).** Stage 1 is one class holding the map and the list, with no seam, as you
ruled on 2026-10-03 (BRIEF, tower rule 8). Stage 2 makes the rule pluggable, so the list goes
behind `LruPolicy`. That is one field of `Cache` changing its name and type. `Node` and `NodeList`
do not change at all. Eight lines of `Cache` are rewritten (`list.moveToFront(node)` becomes
`policy.onAccess(node)`, and so on).

The only way to make this 0 is to have the seam in stage 1. Ruled 2026-10-03: the reshape is kept.

Lines rewritten inside methods, 38 in all, are in `design/STAGES.md` per stage and in
`design/RUN.txt` line by line. They are where a stage replaces a step of a method (the funnel
replacing three inline removals in stage 5; the victim loop replacing the single eviction in
stage 6). No declaration changes in any of them.

## 9. What was ruled (2026-10-03: "do the recommended"; each point stands as written)

1. **R1 (section 8).** Keep stage 1 with no seam and accept the one reshape at stage 2
   (recommended: it is the refactor an interviewer asks to watch, and it now touches one field).
   Or put `EvictionPolicy` and `LruPolicy` in stage 1 for 0 reshapes; then stage 1 is five files
   and the "one class, the map, the list" opening is gone.
2. **The rule's hooks arrive whole in stage 2.** BRIEF tower rule 8 says the rule is told of a
   removal from stage 3 and asked for several candidates from stage 6. In this design `onRemove`
   and `coldFirst()` are in stage 2, in their final form, each with a need in stage 2 itself:
   an eviction removes a node, and a rule switched on a live cache must hand its order to the
   next. Without this, stage 3 and stage 6 would each change the interface.
3. **The builder arrives in stage 3**, with the third constructor argument, not in stage 2.
   Stage 2 chooses a rule by constructor or by `Policies.byName`.
4. **The wrapper-order card.** The plan expected `Pinning(TinyLFU(LRU))` and
   `TinyLFU(Pinning(LRU))` to give different results. In this design they give the same result,
   on purpose. The card becomes: predict, run both, and say why they agree; the wrapper that
   picks its own victim, where the order does matter, is built once in the unit's lab as the
   wrong version.
5. **Two owned behaviours, stated in section 7:** a refused update leaves the old value; a
   transaction conflicts when an entry it saw has since expired or been evicted.

## 10. What the runs prove, and what they do not

- Proved by a run: each stage compiles and runs alone; each entry file prints the same on every
  later stage (120 of 120 comparisons identical); the core demo is the same in all 16 stages; the
  plain cache agrees with a `LinkedHashMap` model on every get and every order over 18,000
  operations in every stage; the full stack holds the sheet after every operation; a refused put
  changes nothing; every exit is told once; after a flush the cache and the store agree, also
  after six threads; three sessions agree with a model of the committed store, undo and redo
  included; a store killed at a random operation, sometimes mid-record, comes back as committed.
- Not proved: nothing forces a particular interleaving. The thread runs check the sheet at
  quiet points; a race that needs one exact schedule is the units' job (each forces its own).
  The oracle does not run a failing store, nor the levels with a loader. `I10` (one load per
  key) is shown by `LoadingMain`, not by the oracle.
