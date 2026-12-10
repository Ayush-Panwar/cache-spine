//@file 1
package lab.oracle;

import java.nio.charset.StandardCharsets;         //@16
import java.nio.file.Files;                       //@16
import java.nio.file.Path;                        //@16
import java.nio.file.StandardOpenOption;          //@16
import java.util.ArrayDeque;                      //@14
import java.util.ArrayList;
import java.util.Comparator;                      //@16
import java.util.Deque;                           //@14
import java.util.EnumMap;                         //@5
import java.util.HashMap;
import java.util.HashSet;                         //@6
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;                             //@6
import java.util.concurrent.atomic.AtomicLong;    //@5
import java.util.stream.Stream;                   //@16
import models.Audit;
import models.ConflictException;                  //@14
import models.LevelSpec;                          //@11
import models.ManualClock;                        //@3
import models.RemovalCause;                       //@5
import models.RemovalEvent;                       //@10
import models.Write;                              //@14
import models.WriteLayer;                         //@14
import repository.Codec;                          //@16
import repository.MapStore;                       //@8
import services.Cache;
import services.CacheBuilder;                     //@3
import services.LeveledCache;                     //@11
import services.Session;                          //@14
import strategies.Policies;                       //@2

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
    private static final int CAPACITY = 8;                                     //@1-5
    private static final int CAPACITY = 20;                                    //@6
    private static final String[] RULES = {"LRU", "LFU", "FIFO", "CLOCK"};     //@2
    private static final List<String> FAILURES = new ArrayList<>();
    private static long operations;
    private static long checks;

    public static void main(String[] args) throws Exception {
        for (long seed : SEEDS) exact(seed);
        for (long seed : SEEDS) stack(seed);
        for (long seed : SEEDS) threads(seed);                                 //@4
        for (long seed : SEEDS) levels(seed);                                  //@11
        for (long seed : SEEDS) sessions(seed);                                //@14
        for (long seed : SEEDS) restarts(seed);                                //@16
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

    //@7-7{
    private static Integer loaded(int key) {
        return -key - 1;
    }

    //@}
    /**
     * The cache with every concern this stage has, all on at once, driven through
     * every operation it has.
     */
    private static void stack(long seed) {
        Random random = new Random(seed);
        // the last value written for each key
        Map<Integer, Integer> model = new HashMap<>();
        Cache<Integer, Integer> cache = new Cache<>(CAPACITY);                                     //@1-1
        String rule = RULES[(int) (seed % RULES.length)];                                          //@2
        Cache<Integer, Integer> cache = new Cache<>(CAPACITY,    //@2-2
                Policies.byName(rule));    //@2-2
        //@3{
        ManualClock clock = new ManualClock();
        CacheBuilder<Integer, Integer> builder =
                new CacheBuilder<Integer, Integer>().capacity(CAPACITY).policy(rule)
                .clock(clock);
        //@}
        //@5{
        Map<RemovalCause, Long> told = new EnumMap<>(RemovalCause.class);
        Set<Integer> pinned = new HashSet<>();                                                     //@12
        List<RemovalEvent<Integer, Integer>> events = new ArrayList<>();                           //@10
        builder.listener(event -> {
            told.merge(event.cause, 1L, Long::sum);
            events.add(event);                                                                     //@10
            //@12{
            if (event.cause == RemovalCause.EVICTED && pinned.contains(event.key)) {
                fail("stack", seed, "I20 pinned " + event.key + " was evicted");
            }
            if (event.cause != RemovalCause.REPLACED) pinned.remove(event.key);
            //@}
        });
        //@}
        builder.weigher((key, value) -> 1 + Math.floorMod(value, 4));                              //@6
        builder.loader(RandomOps::loaded);                                                         //@7-7
        //@8{
        MapStore<Integer, Integer> store = new MapStore<>();
        builder.store(store).writeBehind(3).rememberAbsent(4);
        //@}
        if (seed % 2 == 0) builder.recomputeDependents();                                          //@9
        //@10{
        builder.cost((key, value) -> 1 + key % 3);
        boolean skip = seed % 3 == 0;
        if (skip) builder.skipParents();
        if (seed % 3 == 1) builder.leastImpact();
        //@}
        //@12{
        if (seed % 2 == 1) builder.admission();
        builder.pinning();
        //@}
        Cache<Integer, Integer> cache = builder.build();                                           //@3
        for (int i = 0; i < OPS; i++) {
            int key = random.nextInt(KEYS);
            int value = random.nextInt(1000);
            int op = random.nextInt(100);
            String at = "op " + i + " ";
            Audit<Integer> before = cache.audit();                                                 //@6
            long rejected = before.stats.rejected;                                                 //@6
            events.clear();                                                                        //@10
            if (op < 35) {
                operations++;
                Integer got = cache.get(key);
                Integer want = model.get(key);
                boolean right = got == null || got.equals(want);                                   //@1-6
                boolean right = got != null && (got.equals(want)    //@7-7
                        || got.equals(loaded(key)));    //@7-7
                boolean right = Objects.equals(got, want);                                         //@8
                if (!right) {
                    fail("stack", seed, at + "get " + key + " gave " + got
                            + ", last written " + want);
                }
            }
            if (op >= 35 && op < 65) {
                operations++;
                cache.put(key, value);                                                             //@1-2
                cache.put(key, value, random.nextInt(4) == 0 ? 1    //@3
                        + random.nextInt(20) : Cache.NO_TTL);    //@3
                model.put(key, value);                                                             //@1-5
                //@6{
                Audit<Integer> after = cache.audit();
                if (after.stats.rejected == rejected) {
                    model.put(key, value);
                } else if (!live(before).equals(live(after))) {
                    fail("stack", seed, at + "I21 a refused put changed the cache: "
                            + live(before) + " -> " + live(after));
                }
                //@}
            }
            //@2{
            if (op >= 65 && op < 67) {
                operations++;
                cache.setPolicy(Policies.byName(RULES[random.nextInt(
                        RULES.length)]));
            }
            //@}
            //@3{
            if (op >= 67 && op < 71) {
                operations++;
                clock.advance(1 + random.nextInt(5));
            }
            if (op >= 71 && op < 73) {
                operations++;
                cache.sweep(1 + random.nextInt(4));
            }
            //@}
            //@4{
            if (op >= 73 && op < 76) {
                operations++;
                Integer there = cache.putIfAbsent(key, value);
                if (there == null) model.put(key, value);                                          //@4-5
                if (there == null && cache.stats().rejected == rejected) {    //@6
                    model.put(key, value);    //@6
                }    //@6
            }
            if (op >= 76 && op < 78) {
                operations++;
                if (cache.replace(key, value)) model.put(key, value);
            }
            if (op >= 78 && op < 80) {
                operations++;
                Integer next = cache.compute(key, (k, old) -> old == null ? 0 : old
                        + 1);
                model.put(key, next);                                                              //@4-5
                if (cache.stats().rejected == rejected) model.put(key, next);                      //@6
            }
            //@}
            //@5{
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
                model.clear();                                                                     //@5-7
            }
            //@}
            //@8{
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
            //@}
            //@9{
            if (op >= 89 && op < 94) {
                operations++;
                try {
                    cache.addDependency(key, random.nextInt(KEYS));
                } catch (IllegalStateException refused) {
                    // a cycle, or an entry that is not there: refused, and the
                    // sheet below checks nothing changed for the worse
                }
            }
            //@}
            //@12{
            if (op >= 94 && op < 97) {
                operations++;
                if (cache.pin(key)) pinned.add(key);
            }
            if (op >= 97 && op < 99) {
                operations++;
                if (cache.unpin(key)) pinned.remove(key);
            }
            //@}
            Audit<Integer> audit = cache.audit();
            sheet("stack", seed, audit);
            //@5{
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
            //@}
            //@10{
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
            //@}
        }
    }

    //@6{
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
    //@}

    //@4{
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
        //@5{
        AtomicLong told = new AtomicLong();
        builder.listener(event -> told.incrementAndGet());
        //@}
        builder.weigher((key, value) -> 1 + Math.floorMod(value, 4));                              //@6
        builder.loader(RandomOps::loaded);                                                         //@7-7
        //@8{
        MapStore<Integer, Integer> store = new MapStore<>();
        builder.store(store).writeBehind(4);
        //@}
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
                    if (op == 18) cache.remove(key);                                               //@5
                    if (op == 19) cache.invalidate(key);                                           //@8
                }
            }, seed);
            operations += 6 * 1500;
            cache.flush();                                                                         //@8
            Audit<Integer> audit = cache.audit();
            sheet("threads", seed, audit);
            //@5{
            long counted = 0;
            for (RemovalCause cause : RemovalCause.values()) {
                counted += audit.stats.exits(cause);
            }
            if (told.get() != counted || audit.undelivered != 0) {
                fail("threads", seed, "I7 told " + told.get() + ", counted "
                        + counted + ", undelivered " + audit.undelivered);
            }
            //@}
            //@8{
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
            //@}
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
    //@}

    //@11{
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
    //@}

    //@14{
    /**
     * The model of the committed store: plain maps, and the same rules the cache
     * states for a write-set.
     */
    private static final class Committed {
        final Map<String, Write<String>> values = new HashMap<>();
        final Map<String, Long> versions = new HashMap<>();
        long seq;

        String value(String key, long now) {
            Write<String> write = values.get(key);
            return write == null || write.expiresAt <= now ? null : write.value;
        }

        long version(String key, long now) {
            return value(key, now) == null ? 0 : versions.get(key);
        }

        /**
         * Null if the set is refused. Otherwise what it overwrote, with the
         * versions it left.
         */
        WriteLayer<String, String> apply(WriteLayer<String, String> set, long now) {
            for (Map.Entry<String, Long> saw : set.seen().entrySet()) {
                if (version(saw.getKey(), now) != saw.getValue()) return null;
            }
            WriteLayer<String, String> before = new WriteLayer<>();
            for (Map.Entry<String, Write<String>> e : set.writes().entrySet()) {
                String key = e.getKey();
                Write<String> write = e.getValue();
                String old = value(key, now);
                before.put(key, old == null ? Write.delete() : new Write<>(old,    //@14-14
                        values.get(key).expiresAt));    //@14-14
                before.put(key, old == null ? Write.delete() : new Write<>(old,    //@15
                        values.get(key).expiresAt, versions.get(key)));    //@15
                if (write.isDelete() || write.expiresAt <= now) {
                    values.remove(key);
                    before.saw(key, 0);
                } else {
                    values.put(key, write);
                    versions.put(key, ++seq);                                                      //@14-14
                    versions.put(key, write.version != 0 ? write.version : ++seq);                 //@15
                    before.saw(key, versions.get(key));
                }
            }
            return before;
        }
    }

    /**
     * One client in the model: its open layers, and what it has done and undone.
     */
    private static final class Client {
        final Deque<WriteLayer<String, String>> layers = new ArrayDeque<>();
        final Deque<WriteLayer<String, String>[]> done = new ArrayDeque<>();        //@15
        final Deque<WriteLayer<String, String>[]> undone = new ArrayDeque<>();      //@15
    }

    /**
     * Three sessions on one store with no capacity, against the model. Every get is
     * compared;
     * after every operation the committed values are compared key by key (I22:
     * nothing uncommitted
     * is visible; I23: a rollback leaves the store as it was; I24: a commit is all
     * or nothing).
     * Undo and redo are compared the same way (I25, I26).                                         //@15
     */
    @SuppressWarnings("unchecked")
    private static void sessions(long seed) {
        Random random = new Random(seed);
        ManualClock clock = new ManualClock();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .clock(clock).build();
        Committed model = new Committed();
        List<Session<String, String>> sessions = new ArrayList<>();
        List<Client> clients = new ArrayList<>();
        for (int s = 0; s < 3; s++) {
            sessions.add(new Session<>(cache));
            clients.add(new Client());
        }
        for (int i = 0; i < OPS; i++) {
            int who = random.nextInt(3);
            Session<String, String> session = sessions.get(who);
            Client client = clients.get(who);
            String key = "k" + random.nextInt(8);
            int op = random.nextInt(100);
            long now = clock.now();
            String at = "op " + i + " ";
            operations++;
            if (op < 30) {
                String want = null;
                boolean own = false;
                for (WriteLayer<String, String> layer : client.layers) {
                    if (!layer.contains(key)) continue;
                    Write<String> write = layer.get(key);
                    want = write.expiresAt <= now ? null : write.value;
                    own = true;
                    break;
                }
                if (!own) {
                    if (!client.layers.isEmpty()) {
                        client.layers.peek().saw(key, model.version(key, now));
                    }
                    want = model.value(key, now);
                }
                String got = session.get(key);
                if (!Objects.equals(got, want)) {
                    fail("sessions", seed, at + "session " + who + " get " + key
                            + " gave " + got + ", the model says " + want);
                }
            } else if (op < 65) {
                boolean delete = op >= 55;
                long ttl = random.nextInt(4) == 0 ? 1 + random.nextInt(15) : 0;
                String value = "v" + i;
                Write<String> write = delete ? Write.delete() : new Write<>(value,
                        ttl <= 0 ? Write.NEVER : now + ttl);
                if (client.layers.isEmpty()) {
                    WriteLayer<String, String> single = new WriteLayer<>();
                    single.put(key, write);
                    WriteLayer<String, String> before = model.apply(single, now);
                    client.done.push(new WriteLayer[] {single, before});       //@15
                    client.undone.clear();                                     //@15
                } else {
                    client.layers.peek().saw(key, model.version(key, now));
                    client.layers.peek().put(key, write);
                }
                if (delete) {
                    session.delete(key);
                } else {
                    session.set(key, value, ttl);
                }
            } else if (op < 75) {
                if (client.layers.size() < 3) {
                    client.layers.push(new WriteLayer<>());
                    session.begin();
                }
            } else if (op < 85) {
                if (!client.layers.isEmpty()) {
                    WriteLayer<String, String> top = client.layers.pop();
                    boolean wantConflict = false;
                    if (!client.layers.isEmpty()) {
                        client.layers.peek().absorb(top);
                    } else if (!top.isEmpty()) {
                        WriteLayer<String, String> before = model.apply(top, now);
                        wantConflict = before == null;
                        //@15{
                        if (before != null) {
                            client.done.push(new WriteLayer[] {top, before});
                            client.undone.clear();
                        }
                        //@}
                    }
                    boolean conflict = false;
                    try {
                        session.commit();
                    } catch (ConflictException refused) {
                        conflict = true;
                    }
                    if (conflict != wantConflict) {
                        fail("sessions", seed, at + "session " + who
                                + " commit: conflict " + conflict
                                + ", the model says " + wantConflict);
                    }
                }
            } else if (op < 90) {
                if (!client.layers.isEmpty()) {
                    client.layers.pop();
                    session.rollback();
                }
            } else if (op < 94) {
                clock.advance(1 + random.nextInt(4));
            }
            //@15{
            if (op >= 94 && client.layers.isEmpty()) {
                boolean undo = op < 97;
                Deque<WriteLayer<String, String>[]> from = undo ? client.done
                        : client.undone;
                Deque<WriteLayer<String, String>[]> to = undo ? client.undone
                        : client.done;
                boolean want = false;
                boolean wantConflict = false;
                if (!from.isEmpty()) {
                    WriteLayer<String, String>[] command = from.peek();
                    WriteLayer<String, String> result = model.apply(command[undo ? 1
                            : 0], now);
                    wantConflict = result == null;
                    if (result != null) {
                        command[undo ? 0 : 1] = result;
                        to.push(from.pop());
                        want = true;
                    }
                }
                boolean got = false;
                boolean conflict = false;
                try {
                    got = undo ? session.undo() : session.redo();
                } catch (ConflictException refused) {
                    conflict = true;
                }
                if (got != want || conflict != wantConflict) {
                    fail("sessions", seed, at + (undo ? "undo" : "redo") + " gave "
                            + got + "/" + conflict + ", the model says " + want
                            + "/" + wantConflict);
                }
            }
            //@}
            checks++;
            for (int k = 0; k < 8; k++) {
                String name = "k" + k;
                String held = cache.peek(name);
                if (!Objects.equals(held, model.value(name, clock.now()))) {
                    fail("sessions", seed, at + "committed " + name + " is " + held
                            + ", the model says " + model.value(name, clock.now()));
                }
            }
            sheet("sessions", seed, cache.audit());
        }
    }
    //@}

    //@16{
    /**
     * I27: the store is written to, saved, killed at a random operation (sometimes
     * in the middle
     * of a record) and rebuilt from its directory; what comes back must be what was
     * committed.
     */
    private static void restarts(long seed) throws Exception {
        Random random = new Random(seed);
        ManualClock clock = new ManualClock();
        Path dir = Files.createTempDirectory("cache-spine-oracle");
        List<Cache<String, String>> opened = new ArrayList<>();
        Map<String, Write<String>> model = new HashMap<>();
        try {
            Cache<String, String> cache = open(dir, clock, opened);
            Session<String, String> session = new Session<>(cache);
            for (int i = 0; i < 400; i++) {
                int op = random.nextInt(100);
                long now = clock.now();
                operations++;
                if (op < 55) {
                    String key = "k" + random.nextInt(8);
                    long ttl = random.nextInt(4) == 0 ? 1 + random.nextInt(15) : 0;
                    session.set(key, "v" + i, ttl);
                    model.put(key, new Write<>("v" + i, ttl <= 0 ? Write.NEVER : now
                            + ttl));
                } else if (op < 70) {
                    String key = "k" + random.nextInt(8);
                    session.delete(key);
                    model.remove(key);
                } else if (op < 82) {
                    session.begin();
                    for (int w = 0; w < 3; w++) {
                        String key = "k" + random.nextInt(8);
                        session.set(key, "t" + i + w);
                        model.put(key, new Write<>("t" + i + w, Write.NEVER));
                    }
                    session.commit();
                } else if (op < 86) {
                    cache.save();
                } else if (op < 90) {
                    clock.advance(1 + random.nextInt(5));
                } else {
                    if (random.nextBoolean()) {
                        Files.writeString(log(dir), "1a2b S dG9ybg half",
                                StandardCharsets.UTF_8, StandardOpenOption.APPEND);
                    }
                    cache = open(dir, clock, opened);
                    session = new Session<>(cache);
                    checks++;
                    for (int k = 0; k < 8; k++) {
                        String name = "k" + k;
                        Write<String> write = model.get(name);
                        String want = write == null
                                || write.expiresAt <= clock.now() ? null
                                : write.value;
                        if (!Objects.equals(cache.peek(name), want)) {
                            fail("restarts", seed, "op " + i
                                    + " I27 after the restart " + name + " is "
                                    + cache.peek(name) + ", committed was " + want);
                        }
                    }
                    sheet("restarts", seed, cache.audit());
                }
            }
        } finally {
            for (Cache<String, String> cache : opened) cache.close();
            try (Stream<Path> files = Files.walk(dir)) {
                files.sorted(Comparator.reverseOrder())
                        .forEach(path -> path.toFile().delete());
            }
        }
    }

    private static Cache<String, String> open(Path dir, ManualClock clock,
            List<Cache<String, String>> opened) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .clock(clock).durable(dir, Codec.STRING, Codec.STRING).build();
        opened.add(cache);
        return cache;
    }

    private static Path log(Path dir) throws Exception {
        try (Stream<Path> files = Files.list(dir)) {
            return files.filter(p -> p.getFileName().toString().startsWith("log-"))
                    .max(Comparator.comparingLong(p -> Long.parseLong(
                    p.getFileName().toString().substring(4)))).get();
        }
    }
    //@}
}
