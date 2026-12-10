package lab.oracle;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import models.Audit;
import models.LevelSpec;
import models.ManualClock;
import models.RemovalCause;
import models.RemovalEvent;
import repository.MapStore;
import services.Cache;
import services.CacheBuilder;
import services.LeveledCache;
import strategies.Policies;

/**
 * The random-operation oracle. Fixed seeds; thousands of random operations on the
 * cache with every
 * concern it has switched on; the invariant sheet read after every operation; and
 * every answer
 * compared with a model that is too simple to be wrong. It ends in one line:
 * VERDICT.
 */
public final class RandomOps {
    private static final long[] SEEDS = {1, 2, 3, 4, 5, 6};
    private static final int OPS = 3000;
    private static final int KEYS = 24;
    private static final int CAPACITY = 20;
    private static final String[] RULES = {"LRU", "LFU", "FIFO", "CLOCK"};
    private static final List<String> FAILURES = new ArrayList<>();
    private static long operations;
    private static long checks;

    public static void main(String[] args) throws Exception {
        for (long seed : SEEDS) exact(seed);
        for (long seed : SEEDS) stack(seed);
        for (long seed : SEEDS) threads(seed);
        for (long seed : SEEDS) levels(seed);
        for (String failure : FAILURES.subList(0, Math.min(10, FAILURES.size()))) {
            System.out.println("  " + failure);
        }
        if (FAILURES.isEmpty()) {
            System.out.println("VERDICT: PASS  seeds " + SEEDS.length
                    + ", operations " + operations + ", checks " + checks
                    + ", failures 0");
        } else {
            System.out.println("VERDICT: FAIL  seeds " + SEEDS.length
                    + ", operations " + operations + ", checks " + checks
                    + ", failures " + FAILURES.size());
        }
    }

    private static void fail(String run, long seed, String what) {
        FAILURES.add(run + " seed " + seed + ": " + what);
    }

    private static <K> void sheet(String run, long seed, Audit<K> audit) {
        checks++;
        for (String broken : Invariants.check(audit)) fail(run, seed, broken);
    }

    /**
     * The plain cache, built with nothing but a capacity, against the simplest
     * model of a
     * least-recently-used cache: a LinkedHashMap in access order. Every get must
     * give the same
     * answer and the two must hold the same keys in the same order. This run is the
     * same in every
     * stage: a later concern, left at its default, must not change the core.
     */
    private static void exact(long seed) {
        Random random = new Random(seed);
        Cache<Integer, Integer> cache = new Cache<>(CAPACITY);
        LinkedHashMap<Integer, Integer> model = new LinkedHashMap<>(16, 0.75f,
                true) {
            @Override
            protected boolean removeEldestEntry(
                    Map.Entry<Integer, Integer> eldest) {
                return size() > CAPACITY;
            }
        };
        for (int i = 0; i < OPS; i++) {
            int key = random.nextInt(KEYS);
            operations++;
            if (random.nextBoolean()) {
                Integer got = cache.get(key);
                Integer want = model.get(key);
                if (!Objects.equals(got, want)) {
                    fail("exact", seed, "op " + i + " get " + key + " gave " + got
                            + ", the model has " + want);
                }
            } else {
                int value = random.nextInt(1000);
                cache.put(key, value);
                model.put(key, value);
            }
            checks++;
            if (!cache.keys().equals(new ArrayList<>(model.keySet()))) {
                fail("exact", seed, "op " + i + " keys " + cache.keys()
                        + ", the model has " + model.keySet());
            }
            sheet("exact", seed, cache.audit());
        }
    }

    /**
     * The cache with every concern this stage has, all on at once, driven through
     * every operation it has.
     */
    private static void stack(long seed) {
        Random random = new Random(seed);
        // the last value written for each key
        Map<Integer, Integer> model = new HashMap<>();
        String rule = RULES[(int) (seed % RULES.length)];
        ManualClock clock = new ManualClock();
        CacheBuilder<Integer, Integer> builder =
                new CacheBuilder<Integer, Integer>().capacity(CAPACITY).policy(rule)
                .clock(clock);
        Map<RemovalCause, Long> told = new EnumMap<>(RemovalCause.class);
        Set<Integer> pinned = new HashSet<>();
        List<RemovalEvent<Integer, Integer>> events = new ArrayList<>();
        builder.listener(event -> {
            told.merge(event.cause, 1L, Long::sum);
            events.add(event);
            if (event.cause == RemovalCause.EVICTED && pinned.contains(event.key)) {
                fail("stack", seed, "I20 pinned " + event.key + " was evicted");
            }
            if (event.cause != RemovalCause.REPLACED) pinned.remove(event.key);
        });
        builder.weigher((key, value) -> 1 + Math.floorMod(value, 4));
        MapStore<Integer, Integer> store = new MapStore<>();
        builder.store(store).writeBehind(3).rememberAbsent(4);
        if (seed % 2 == 0) builder.recomputeDependents();
        builder.cost((key, value) -> 1 + key % 3);
        boolean skip = seed % 3 == 0;
        if (skip) builder.skipParents();
        if (seed % 3 == 1) builder.leastImpact();
        if (seed % 2 == 1) builder.admission();
        builder.pinning();
        Cache<Integer, Integer> cache = builder.build();
        for (int i = 0; i < OPS; i++) {
            int key = random.nextInt(KEYS);
            int value = random.nextInt(1000);
            int op = random.nextInt(100);
            String at = "op " + i + " ";
            Audit<Integer> before = cache.audit();
            long rejected = before.stats.rejected;
            events.clear();
            if (op < 35) {
                operations++;
                Integer got = cache.get(key);
                Integer want = model.get(key);
                boolean right = Objects.equals(got, want);
                if (!right) {
                    fail("stack", seed, at + "get " + key + " gave " + got
                            + ", last written " + want);
                }
            }
            if (op >= 35 && op < 65) {
                operations++;
                cache.put(key, value, random.nextInt(4) == 0 ? 1
                        + random.nextInt(20) : Cache.NO_TTL);
                Audit<Integer> after = cache.audit();
                if (after.stats.rejected == rejected) {
                    model.put(key, value);
                } else if (!live(before).equals(live(after))) {
                    fail("stack", seed, at + "I21 a refused put changed the cache: "
                            + live(before) + " -> " + live(after));
                }
            }
            if (op >= 65 && op < 67) {
                operations++;
                cache.setPolicy(Policies.byName(RULES[random.nextInt(
                        RULES.length)]));
            }
            if (op >= 67 && op < 71) {
                operations++;
                clock.advance(1 + random.nextInt(5));
            }
            if (op >= 71 && op < 73) {
                operations++;
                cache.sweep(1 + random.nextInt(4));
            }
            if (op >= 73 && op < 76) {
                operations++;
                Integer there = cache.putIfAbsent(key, value);
                if (there == null && cache.stats().rejected == rejected) {
                    model.put(key, value);
                }
            }
            if (op >= 76 && op < 78) {
                operations++;
                if (cache.replace(key, value)) model.put(key, value);
            }
            if (op >= 78 && op < 80) {
                operations++;
                Integer next = cache.compute(key, (k, old) -> old == null ? 0 : old
                        + 1);
                if (cache.stats().rejected == rejected) model.put(key, next);
            }
            if (op >= 80 && op < 84) {
                operations++;
                cache.remove(key);
                model.remove(key);
            }
            if (op == 84) {
                operations++;
                Integer peeked = cache.peek(key);
                if ((peeked != null) != cache.containsKey(key)) {
                    fail("stack", seed, at + "peek " + key + " gave " + peeked
                            + " and containsKey disagrees");
                }
            }
            if (op == 85) {
                operations++;
                cache.clear();
            }
            if (op >= 86 && op < 88) {
                operations++;
                cache.invalidate(key);
            }
            if (op == 88) {
                operations++;
                cache.flush();
                Audit<Integer> flushed = cache.audit();
                if (flushed.queued != 0 || !flushed.dirty.isEmpty()) {
                    fail("stack", seed, at + "I12 after flush: queued "
                            + flushed.queued + ", dirty " + flushed.dirty);
                }
            }
            if (op == 99) {
                operations++;
                cache.invalidateAll();
            }
            if (op >= 89 && op < 94) {
                operations++;
                try {
                    cache.addDependency(key, random.nextInt(KEYS));
                } catch (IllegalStateException refused) {
                    // a cycle, or an entry that is not there: refused, and the
                    // sheet below checks nothing changed for the worse
                }
            }
            if (op >= 94 && op < 97) {
                operations++;
                if (cache.pin(key)) pinned.add(key);
            }
            if (op >= 97 && op < 99) {
                operations++;
                if (cache.unpin(key)) pinned.remove(key);
            }
            Audit<Integer> audit = cache.audit();
            sheet("stack", seed, audit);
            // I7 every exit told once: what the listener heard is what the counters
            // counted, and nothing is still queued
            checks++;
            for (RemovalCause cause : RemovalCause.values()) {
                if (told.getOrDefault(cause, 0L) != audit.stats.exits(cause)) {
                    fail("stack", seed, at + "I7 " + cause + ": told "
                            + told.get(cause) + ", counted "
                            + audit.stats.exits(cause));
                }
            }
            if (audit.undelivered != 0) {
                fail("stack", seed, at + "I7 " + audit.undelivered
                        + " events not delivered");
            }
            // I16 under "skip", an eviction never takes a dependent with it: no
            // DEPENDENCY exit follows an EVICTED one
            if (skip) {
                RemovalCause root = null;
                for (RemovalEvent<Integer, Integer> event : events) {
                    if (event.cause != RemovalCause.DEPENDENCY) root = event.cause;
                    if (event.cause == RemovalCause.DEPENDENCY
                            && root == RemovalCause.EVICTED) {
                        fail("stack", seed, at + "I16 " + event.key
                                + " left because the entry it depends on was "
                                + "evicted");
                    }
                }
            }
        }
    }

    /**
     * What is live in an audit: key -> weight, without the entries whose deadline
     * has passed.
     */
    private static Map<Integer, Integer> live(Audit<Integer> audit) {
        Map<Integer, Integer> live = new HashMap<>(audit.weights);
        for (Map.Entry<Integer, Long> e : audit.deadlines.entrySet()) {
            if (e.getValue() <= audit.now) live.remove(e.getKey());
        }
        return live;
    }

    /**
     * Several threads at once, then a quiet point: every thread has finished, and
     * the whole sheet
     * must hold. Then: N threads each put their own keys into a cache big enough
     * for all of them,
     * and every key must be there with its value (no lost update).
     */
    private static void threads(long seed) throws Exception {
        ManualClock clock = new ManualClock();
        CacheBuilder<Integer, Integer> builder =
                new CacheBuilder<Integer, Integer>().capacity(CAPACITY)
                .policy(RULES[(int) (seed % RULES.length)]).clock(clock);
        AtomicLong told = new AtomicLong();
        builder.listener(event -> told.incrementAndGet());
        builder.weigher((key, value) -> 1 + Math.floorMod(value, 4));
        MapStore<Integer, Integer> store = new MapStore<>();
        builder.store(store).writeBehind(4);
        Cache<Integer, Integer> cache = builder.build();
        for (int round = 0; round < 4; round++) {
            int r = round;
            run(6, t -> {
                Random random = new Random(seed * 1000 + r * 10 + t);
                for (int i = 0; i < 1500; i++) {
                    int key = random.nextInt(KEYS);
                    int op = random.nextInt(20);
                    if (op < 8) cache.get(key);
                    if (op >= 8 && op < 14) {
                        cache.put(key, random.nextInt(1000), random.nextInt(3) == 0
                                ? 5 : Cache.NO_TTL);
                    }
                    if (op == 14) cache.putIfAbsent(key, random.nextInt(1000));
                    if (op == 15) {
                        cache.compute(key, (k, old) -> old == null ? 0 : old + 1);
                    }
                    if (op == 16) cache.sweep(4);
                    if (op == 17) clock.advance(1);
                    if (op == 18) cache.remove(key);
                    if (op == 19) cache.invalidate(key);
                }
            }, seed);
            operations += 6 * 1500;
            cache.flush();
            Audit<Integer> audit = cache.audit();
            sheet("threads", seed, audit);
            long counted = 0;
            for (RemovalCause cause : RemovalCause.values()) {
                counted += audit.stats.exits(cause);
            }
            if (told.get() != counted || audit.undelivered != 0) {
                fail("threads", seed, "I7 told " + told.get() + ", counted "
                        + counted + ", undelivered " + audit.undelivered);
            }
            // I13 after the queue is empty, the cache and the store agree on every
            // value the cache holds
            Map<Integer, Integer> rows = store.rows();
            for (Integer key : audit.index) {
                Integer held = cache.peek(key);
                if (held != null && !held.equals(rows.get(key))) {
                    fail("threads", seed, "I13 key " + key + ": the cache has "
                            + held + ", the store " + rows.get(key));
                }
            }
        }

        // I6  no lost update
        Cache<Integer, Integer> wide = new Cache<>(6 * 500);
        run(6, t -> {
            for (int i = 0; i < 500; i++) wide.put(t * 1000 + i, t);
        }, seed);
        operations += 6 * 500;
        checks++;
        if (wide.size() != 6 * 500) {
            fail("threads", seed, "I6 " + wide.size()
                    + " entries after 3000 puts of 3000 keys");
        }
        for (int t = 0; t < 6; t++) {
            for (int i = 0; i < 500; i++) {
                if (!Integer.valueOf(t).equals(wide.get(t * 1000 + i))) {
                    fail("threads", seed, "I6 key " + (t * 1000 + i) + " lost");
                }
            }
        }
    }

    private interface Body {
        void run(int thread) throws Exception;
    }

    private static void run(int count, Body body, long seed) throws Exception {
        Thread[] threads = new Thread[count];
        for (int t = 0; t < count; t++) {
            int id = t;
            threads[t] = new Thread(() -> {
                try {
                    body.run(id);
                } catch (Throwable thrown) {
                    synchronized (FAILURES) {
                        fail("threads", seed, "thread " + id + " threw " + thrown);
                    }
                }
            });
            threads[t].start();
        }
        for (Thread thread : threads) thread.join();
    }

    /**
     * Levels: a key is live in at most one level (I18), and a get gives the last
     * value written or nothing.
     */
    private static void levels(long seed) {
        Random random = new Random(seed);
        ManualClock clock = new ManualClock();
        LevelSpec[] specs = {new LevelSpec(3, "LRU", 1, 1), new LevelSpec(4, "LFU",
                    2, 2), new LevelSpec(5, "FIFO", 4, 4)};
        Map<Integer, Integer> model = new HashMap<>();
        Set<Integer> gone = new HashSet<>();
        LeveledCache<Integer, Integer> cache = new LeveledCache<>(3, i -> specs[i],
                clock, event -> {
            if (event.cause != RemovalCause.REPLACED) gone.add(event.key);
        }, null, 5);
        for (int i = 0; i < OPS; i++) {
            int key = random.nextInt(KEYS);
            int op = random.nextInt(21);
            operations++;
            if (op < 9) {
                Integer got = cache.get(key);
                if (got != null && !got.equals(model.get(key))) {
                    fail("levels", seed, "op " + i + " get " + key + " gave " + got
                            + ", last written " + model.get(key));
                }
                if (got == null && model.containsKey(key) && !gone.contains(key)) {
                    fail("levels", seed, "op " + i + " I19 " + key
                            + " vanished and nobody was told");
                }
            } else if (op < 17) {
                int value = random.nextInt(1000);
                cache.put(key, value, random.nextInt(4) == 0 ? 1
                        + random.nextInt(20) : Cache.NO_TTL);
                model.put(key, value);
                gone.remove(key);
            } else if (op < 19) {
                cache.remove(key);
                model.remove(key);
            } else if (op == 19) {
                clock.advance(1 + random.nextInt(5));
            } else {
                try {
                    cache.addDependency(key, random.nextInt(KEYS));
                } catch (IllegalStateException refused) {
                    // a cycle, or an entry in no level
                }
            }
            checks++;
            Set<Integer> seen = new HashSet<>();
            for (int level = 0; level < cache.levels(); level++) {
                for (Integer k : cache.keys(level)) {
                    if (!seen.add(k)) {
                        fail("levels", seed, "op " + i + " I18 key " + k
                                + " is in two levels");
                    }
                }
            }
        }
    }
}
