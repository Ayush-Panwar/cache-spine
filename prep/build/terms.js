'use strict';
// What the learner is assumed to know, and what must therefore be taught.
//
// The BASELINE is stated once on the start page: Java as a regular LeetCode solver uses
// it. It is short on purpose — this is the learner's first prep under this skill, so
// there is no earlier prep to point at, and anything outside this list is taught here.
//
// The WATCHLIST is the terms the pages use that are outside the baseline. Each must have
// a teaching point — a <dfn data-term> — before it appears anywhere else, in reading
// order. Every <dfn> the pages contain is added to the watchlist automatically, so a
// term the prep itself names is checked the same way. The ledger on the terms page is
// GENERATED from the pages; nothing here is hand-kept.

module.exports = {
  baseline: [
    // Java as it is used for LeetCode
    'class', 'interface', 'public', 'private', 'protected', 'static', 'final', 'void',
    'new', 'return', 'if', 'else', 'for', 'while', 'this', 'import', 'package',
    'int', 'long', 'boolean', 'char', 'double', 'String', 'Integer', 'null', 'true',
    'false', 'try', 'catch', 'throw', 'throws', 'extends', 'implements', 'record',
    // the collections a LeetCode regular uses daily
    'HashMap', 'Map', 'ArrayList', 'List', 'Set', 'HashSet', 'Deque', 'ArrayDeque',
    'Queue', 'LinkedList', 'PriorityQueue', 'Arrays', 'Collections', 'Iterator',
    'Exception', 'RuntimeException', 'IllegalArgumentException', 'NullPointerException',
    'Object', 'Objects', 'System', 'Math', 'Random',
    // ideas a strong algorithms background already carries
    'generics', 'O(1)', 'O(n)', 'O(log n)', 'hash map', 'array', 'linked list',
    'pointer', 'reference', 'stack', 'heap', 'recursion', 'amortised', 'big-O',
  ],

  // Outside the baseline. Each must be taught before its first other use.
  // The BRIEF names three of the learner's known unknowns explicitly: design-pattern
  // names, the write policies, and HLD vocabulary. They are all on this list.
  watch: [
    // the library types the pages reach for
    'LinkedHashMap', 'TreeMap', 'ConcurrentHashMap', 'WeakHashMap', 'SoftReference',
    'CountDownLatch', 'ExecutorService', 'CompletableFuture', 'AtomicInteger',
    'LongAdder', 'ReentrantLock', 'ReadWriteLock', 'Semaphore', 'Thread', 'Runnable',
    'ScheduledExecutorService', 'ThreadMXBean',
    // language and platform words outside daily LeetCode use
    'synchronized', 'volatile', 'package-private', 'daemon thread', 'monitor',
    'happens-before', 'boxing',
    // the vocabulary this problem is made of
    'cache', 'hit', 'miss', 'hit rate', 'capacity', 'eviction', 'recency', 'frequency',
    'sentinel', 'doubly linked list', 'oracle', 'invariant', 'seam', 'policy', 'ghost',
    'TTL', 'idle expiry', 'sweeper', 'weigher', 'admission', 'scan resistance',
    'one-hit wonder', 'count-min sketch', 'single-flight', 'stampede', 'negative cache',
    'lease', 'promotion', 'shard', 'stripe', 'consistent hashing', 'virtual node',
    'hot key', 'invalidation', 'stale', 'version guard',
    // design-pattern names — a stated known unknown
    'strategy pattern', 'decorator', 'builder', 'factory', 'observer', 'adapter',
    'template method', 'composite', 'facade',
    // the write policies — a stated known unknown
    'cache-aside', 'read-through', 'write-through', 'write-behind', 'write-around',
    'refresh-ahead',
    // HLD vocabulary — a stated known unknown
    'node', 'replication', 'consensus', 'partition', 'throughput', 'latency',
    'fan-out', 'change feed',
    // failure words
    'race condition', 'deadlock', 'livelock', 'lock striping', 'check-then-act',
    'lost update', 'thread-safe', 'immutable', 'idempotent',
  ],
};
