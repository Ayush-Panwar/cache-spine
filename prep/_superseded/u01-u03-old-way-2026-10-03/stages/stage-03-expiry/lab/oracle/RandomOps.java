package lab.oracle;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;
import services.Cache;
import strategies.AfterAccess;
import strategies.AfterWrite;
import strategies.EvictionPolicy;
import strategies.Policies;

/**
 * The oracle. It drives the cache through named edges, then through thousands of
 * random operations from fixed seeds, under every rule and across changes of rule.
 * After EVERY operation it checks the invariant sheet, and compares the cache with
 * a slow model that is easy to believe: a plain list of keys, searched on every
 * use, with a few lines per rule. It ends in one VERDICT line.
 *
 *   java lab.oracle.RandomOps                 every rule the stage has
 *   java lab.oracle.RandomOps lru fifo        only the rules named
 *
 * stage.sh records what this prints as lab/entries/oracle.txt.
 */
public class RandomOps {

    /** The slow model. `order` is the keys as they were stored or last used. */
    static class Model {
        final int capacity;
        String rule;
        final List<Integer> order = new ArrayList<>();
        final Map<Integer, Integer> values = new HashMap<>();
        final Map<Integer, Integer> counts = new HashMap<>();   // lfu: uses so far
        final Set<Integer> bits = new HashSet<>();              // clock: bits set

        // stage 3: time. The model has no heap. It looks at every key, every time.
        long ttl = 0;               // the cache's own time to live; 0: never
        boolean access = false;     // true: a read moves the deadline too
        final Map<Integer, Long> ttls = new HashMap<>();        // of each held key
        final Map<Integer, Long> deadlines = new TreeMap<>();   // only real ones

        Model(int capacity, String rule) {
            this.capacity = capacity;
            this.rule = rule;
        }

        Integer get(int key) {
            if (!values.containsKey(key)) return null;
            if (dead(key)) {
                drop(key);
                return null;
            }
            used(key);
            if (access) arm(key);
            return values.get(key);
        }

        void put(int key, int value) {
            put(key, value, ttl);
        }

        void put(int key, int value, long ttl) {
            for (Integer gone : theDead()) drop(gone);
            if (values.containsKey(key)) {
                used(key);
            } else {
                if (values.size() == capacity) forget(evict());
                order.add(key);
                counts.put(key, 1);
            }
            values.put(key, value);
            ttls.put(key, ttl);
            arm(key);
        }

        /** The deadline of a key, counted from now. */
        void arm(Integer key) {
            long ttl = ttls.get(key);
            if (ttl == 0) deadlines.remove(key);
            else deadlines.put(key, now + ttl);
        }

        boolean dead(Integer key) {
            Long deadline = deadlines.get(key);
            return deadline != null && now >= deadline;
        }

        List<Integer> theDead() {
            List<Integer> dead = new ArrayList<>();
            for (Integer key : values.keySet()) {
                if (dead(key)) dead.add(key);
            }
            return dead;
        }

        void forget(Integer key) {
            values.remove(key);
            ttls.remove(key);
            deadlines.remove(key);
        }

        /** A key leaves that the rule did not choose. Its count and bit go too. */
        void drop(Integer key) {
            order.remove(key);
            counts.remove(key);
            bits.remove(key);
            forget(key);
        }

        /** What one use does, rule by rule. */
        void used(Integer key) {
            switch (rule) {
                case "lru":
                case "mru":
                    order.remove(key);
                    order.add(key);
                    break;
                case "lfu":
                    counts.put(key, counts.get(key) + 1);
                    order.remove(key);
                    order.add(key);
                    break;
                case "clock":
                    bits.add(key);
                    break;
                default:
                    break;   // fifo: a use changes nothing
            }
        }

        /** The keys in the order they would leave. Both sorts keep ties in place. */
        List<Integer> coldFirst() {
            List<Integer> out = new ArrayList<>(order);
            switch (rule) {
                case "mru":
                    Collections.reverse(out);
                    break;
                case "lfu":
                    out.sort((a, b) -> counts.get(a) - counts.get(b));
                    break;
                case "clock":
                    out.sort((a, b) -> Boolean.compare(bits.contains(a),
                        bits.contains(b)));
                    break;
                default:
                    break;   // lru and fifo: the order as it stands
            }
            return out;
        }

        int evict() {
            if (rule.equals("clock")) {
                // the hand: a key with its bit set loses the bit and goes to the back
                while (bits.remove(order.get(0))) order.add(order.remove(0));
            }
            Integer victim = coldFirst().get(0);
            order.remove(victim);
            counts.remove(victim);
            bits.remove(victim);
            return victim;
        }

        /** A new rule starts from the order the old one held, and nothing else. */
        void switchTo(String next) {
            for (Integer gone : theDead()) drop(gone);
            List<Integer> held = coldFirst();
            order.clear();
            order.addAll(held);
            bits.clear();
            for (Integer key : held) counts.put(key, 1);
            rule = next;
        }

        List<Integer> hottestFirst() {
            List<Integer> out = coldFirst();
            Collections.reverse(out);
            return out;
        }
    }

    /** Where it broke (which edge or seed, after which call) and what was wrong. */
    static class Broken extends RuntimeException {
        final String where;

        Broken(String where, String what) {
            super(what);
            this.where = where;
        }
    }

    static long operations = 0;
    static long now = 0;   // the clock every cache here reads, and the model too

    /** The sheet, the size and the order, after the operation named `op`. */
    static void check(Cache<Integer, Integer> cache, Model model, String op) {
        Map<String, Object> audit = cache.audit();
        String sheet = Invariants.check(audit);
        if (sheet != null) throw new Broken("after " + op, sheet);
        if (cache.size() != model.values.size()) {
            throw new Broken("after " + op, "size() is " + cache.size()
                + " and the model holds " + model.values.size());
        }
        if (!model.hottestFirst().equals(audit.get("listKeys"))) {
            throw new Broken("after " + op, "the order is " + audit.get("listKeys")
                + " and the model says " + model.hottestFirst());
        }
        Object deadlines = audit.get("deadlines");
        if (deadlines != null && !model.deadlines.equals(deadlines)) {
            throw new Broken("after " + op, "the deadlines are " + deadlines
                + " and the model says " + model.deadlines);
        }
    }

    /** One operation on both, then every check. `value` null means the op is a get. */
    static void step(Cache<Integer, Integer> cache, Model model, int key, Integer value) {
        String op = value == null ? "get(" + key + ")" : "put(" + key + ", " + value + ")";
        operations++;
        if (value == null) {
            Map<String, Object> before = cache.audit();
            Integer got = cache.get(key);
            String i4 = Invariants.checkGet(before, key, got);
            if (i4 != null) throw new Broken("after " + op, i4);
            Integer want = model.get(key);
            if (got == null ? want != null : !got.equals(want)) {
                throw new Broken("after " + op, "it returned " + got
                    + " and the model says " + want);
            }
        } else {
            cache.put(key, value);
            model.put(key, value);
        }
        check(cache, model, op);
    }

    /** The rule of a live cache is changed, on both, then every check. */
    static void switchTo(Cache<Integer, Integer> cache, Model model, String next) {
        operations++;
        cache.setPolicy(Policies.byName(next));
        model.switchTo(next);
        check(cache, model, "the switch to " + next);
    }

    static Cache<Integer, Integer> cacheWith(int capacity, String rule) {
        return new Cache<>(capacity, Policies.byName(rule));
    }

    // ------------------------------------------------ stage 3: time as operations

    static Model modelWith(int capacity, String rule, long ttl, boolean access) {
        Model model = new Model(capacity, rule);
        model.ttl = ttl;
        model.access = access;
        return model;
    }

    /** A cache made as the model says, reading the clock of this file. */
    static Cache<Integer, Integer> cacheFor(Model model) {
        now = 0;
        return new Cache<>(model.capacity, Policies.byName(model.rule), () -> now,
            model.ttl, model.access ? new AfterAccess() : new AfterWrite());
    }

    /** A put that names its own time to live. */
    static void putFor(Cache<Integer, Integer> cache, Model model, int key, int value,
            long ttl) {
        operations++;
        cache.put(key, value, ttl);
        model.put(key, value, ttl);
        check(cache, model, "put(" + key + ", " + value + ", ttl " + ttl + ")");
    }

    /** The clock moves. Nothing in the cache may change because of that alone. */
    static void tick(Cache<Integer, Integer> cache, Model model, long ticks) {
        operations++;
        now += ticks;
        check(cache, model, "the tick to " + now);
    }

    /**
     * sweep(maxWork). Which expired keys a bounded sweep reaches first is the
     * heap's business, so the model follows the cache here, after checking that
     * every key that left had expired and that the count returned is true.
     */
    static void sweep(Cache<Integer, Integer> cache, Model model, int maxWork) {
        operations++;
        String op = maxWork == Integer.MAX_VALUE ? "sweep(all)" : "sweep(" + maxWork + ")";
        Set<Object> left = new HashSet<>((List<?>) cache.audit().get("mapKeys"));
        int said = cache.sweep(maxWork);
        left.removeAll((List<?>) cache.audit().get("mapKeys"));
        if (said != left.size() || said > maxWork) {
            throw new Broken("after " + op, "it returned " + said + " and " + left
                + " left the map");
        }
        for (Object key : left) {
            if (!model.dead((Integer) key)) {
                throw new Broken("after " + op, "it removed " + key
                    + ", which had not expired");
            }
            model.drop((Integer) key);
        }
        if (maxWork == Integer.MAX_VALUE && !model.theDead().isEmpty()) {
            throw new Broken("after " + op, "expired keys are still held: "
                + model.theDead());
        }
        check(cache, model, op);
    }

    static boolean refuses(Runnable action) {
        try {
            action.run();
            return false;
        } catch (IllegalArgumentException | NullPointerException e) {
            return true;
        }
    }

    static void require(boolean held, String what) {
        if (!held) throw new Broken("", what);
    }

    // ------------------------------------- the named edges of stage 1, default rule

    static void capacityZeroRefused() {
        require(refuses(() -> new Cache<Integer, Integer>(0)), "capacity 0 was accepted");
        require(refuses(() -> new Cache<Integer, Integer>(-1)), "capacity -1 was accepted");
    }

    static void nullRefusedAndNothingChanges() {
        Cache<Integer, Integer> cache = new Cache<>(2);
        Model model = new Model(2, "lru");
        step(cache, model, 1, 10);
        require(refuses(() -> cache.put(null, 5)), "put(null, 5) was accepted");
        require(refuses(() -> cache.put(2, null)), "put(2, null) was accepted");
        require(refuses(() -> cache.get(null)), "get(null) was accepted");
        require(cache.size() == 1, "a refused call changed the size to " + cache.size());
        step(cache, model, 1, null);
    }

    static void missChangesNothing() {
        Cache<Integer, Integer> cache = new Cache<>(2);
        Model model = new Model(2, "lru");
        step(cache, model, 9, null);
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 9, null);
        step(cache, model, 3, 30);
        step(cache, model, 1, null);
    }

    static void capacityOne() {
        Cache<Integer, Integer> cache = new Cache<>(1);
        Model model = new Model(1, "lru");
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 1, null);
        step(cache, model, 2, null);
        step(cache, model, 2, 21);
        step(cache, model, 3, 30);
    }

    static void replacingCountsAsUse() {
        Cache<Integer, Integer> cache = new Cache<>(2);
        Model model = new Model(2, "lru");
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 1, 11);
        step(cache, model, 3, 30);
        step(cache, model, 1, null);
        step(cache, model, 2, null);
    }

    static void readSavesTheColdest() {
        Cache<Integer, Integer> cache = new Cache<>(3);
        Model model = new Model(3, "lru");
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 3, 30);
        step(cache, model, 1, null);
        step(cache, model, 4, 40);
        step(cache, model, 1, null);
        step(cache, model, 2, null);
    }

    static void fullCacheLosesExactlyOne() {
        Cache<Integer, Integer> cache = new Cache<>(3);
        Model model = new Model(3, "lru");
        for (int k = 1; k <= 7; k++) step(cache, model, k, k * 10);
        for (int k = 1; k <= 7; k++) step(cache, model, k, null);
    }

    // ------------------------------------------------- the edges stage 2 adds

    /** Stores 1, 2, 3 in a cache of three under `rule`, then reads the keys given. */
    static Cache<Integer, Integer> threeThenRead(Model model, int... reads) {
        Cache<Integer, Integer> cache = cacheWith(3, model.rule);
        for (int k = 1; k <= 3; k++) step(cache, model, k, k * 10);
        for (int k : reads) step(cache, model, k, null);
        return cache;
    }

    static List<Object> held(Cache<Integer, Integer> cache) {
        List<Object> keys = new ArrayList<>((List<?>) cache.audit().get("mapKeys"));
        keys.sort(null);
        return keys;
    }

    static void fifoIgnoresReads() {
        Model model = new Model(3, "fifo");
        Cache<Integer, Integer> cache = threeThenRead(model, 1, 1);
        step(cache, model, 4, 40);
        require(held(cache).equals(List.of(2, 3, 4)), "1 was stored first and read "
            + "twice; fifo should let it go, and the cache holds " + held(cache));
    }

    static void lfuTieLeavesByRecency() {
        Model model = new Model(3, "lfu");
        Cache<Integer, Integer> cache = threeThenRead(model, 1, 1, 2, 3);
        step(cache, model, 4, 40);
        require(held(cache).equals(List.of(1, 3, 4)), "2 and 3 were both used twice "
            + "and 2 longer ago; lfu should let 2 go, and the cache holds " + held(cache));
    }

    static void clockPassesASetBitOnce() {
        Model model = new Model(3, "clock");
        Cache<Integer, Integer> cache = threeThenRead(model, 1);
        step(cache, model, 4, 40);
        step(cache, model, 5, 50);
        require(held(cache).equals(List.of(1, 4, 5)), "1 had its bit set; the hand "
            + "should pass it and take 2, then 3, and the cache holds " + held(cache));
    }

    static void mruLosesTheKeyUsedLast() {
        Model model = new Model(3, "mru");
        Cache<Integer, Integer> cache = threeThenRead(model, 1);
        step(cache, model, 4, 40);
        require(held(cache).equals(List.of(2, 3, 4)), "1 was the key used last; mru "
            + "should let it go, and the cache holds " + held(cache));
    }

    static void switchKeepsEveryKey(List<String> rules) {
        for (String from : rules) {
            for (String to : rules) {
                Model model = new Model(4, from);
                Cache<Integer, Integer> cache = cacheWith(4, from);
                for (int k = 1; k <= 4; k++) step(cache, model, k, k * 10);
                for (int k : new int[] {2, 2, 4}) step(cache, model, k, null);
                List<Object> before = held(cache);
                try {
                    switchTo(cache, model, to);
                } catch (Broken e) {
                    throw new Broken(from + " to " + to + ", " + e.where, e.getMessage());
                }
                require(held(cache).equals(before), from + " to " + to + ": the map "
                    + "held " + before + " and now holds " + held(cache));
                step(cache, model, 5, 50);
                for (int k = 1; k <= 5; k++) step(cache, model, k, null);
            }
        }
    }

    static void usedRuleRefused(List<String> rules) {
        for (String rule : rules) {
            EvictionPolicy<Integer> used = Policies.byName(rule);
            used.onInsert(99);
            Model model = new Model(2, "lru");
            Cache<Integer, Integer> cache = new Cache<>(2);
            step(cache, model, 1, 10);
            require(refuses(() -> cache.setPolicy(used)),
                "a " + rule + " rule that already held a key was accepted by setPolicy");
            require(refuses(() -> new Cache<Integer, Integer>(2, used)),
                "a " + rule + " rule that already held a key was accepted by new Cache");
            require(refuses(() -> cache.setPolicy(null)), "a null rule was accepted");
            check(cache, model, "the refused switch");
            step(cache, model, 1, null);
        }
    }

    static void unknownNameRefused() {
        require(refuses(() -> Policies.byName("no-such-rule")),
            "the name no-such-rule was accepted");
        require(refuses(() -> Policies.byName(null)), "a null name was accepted");
    }

    // ------------------------------------------------- the edges stage 3 adds

    static void expiredIsAMiss(List<String> rules) {
        for (String rule : rules) {
            Model model = modelWith(3, rule, 5, false);
            Cache<Integer, Integer> cache = cacheFor(model);
            step(cache, model, 1, 10);
            step(cache, model, 2, 20);
            tick(cache, model, 4);
            step(cache, model, 1, null);
            tick(cache, model, 1);
            step(cache, model, 1, null);
            step(cache, model, 2, null);
            require(cache.size() == 0, rule + ": both keys expired at 5 and were "
                + "read; the cache still holds " + held(cache));
        }
    }

    static void expiredLeavesBeforeLive(List<String> rules) {
        for (String rule : rules) {
            Model model = modelWith(3, rule, 0, false);
            Cache<Integer, Integer> cache = cacheFor(model);
            step(cache, model, 1, 10);
            putFor(cache, model, 2, 20, 5);
            putFor(cache, model, 3, 30, 5);
            tick(cache, model, 6);
            step(cache, model, 4, 40);
            require(held(cache).equals(List.of(1, 4)), rule + ": 2 and 3 had expired "
                + "and 1 had not; the cache holds " + held(cache));
        }
    }

    static void oldDeadlineRemovesNothing() {
        Model model = modelWith(3, "lru", 0, false);
        Cache<Integer, Integer> cache = cacheFor(model);
        putFor(cache, model, 1, 10, 5);
        tick(cache, model, 3);
        putFor(cache, model, 1, 11, 100);
        tick(cache, model, 3);
        sweep(cache, model, Integer.MAX_VALUE);
        step(cache, model, 2, 20);
        step(cache, model, 1, null);
        require(held(cache).equals(List.of(1, 2)), "1 was put again with a later "
            + "deadline; the cache holds " + held(cache));
    }

    static void readMovesTheDeadline() {
        Model model = modelWith(3, "lru", 5, true);
        Cache<Integer, Integer> cache = cacheFor(model);
        step(cache, model, 1, 10);
        tick(cache, model, 4);
        step(cache, model, 1, null);
        tick(cache, model, 4);
        step(cache, model, 1, null);
        require(cache.size() == 1, "1 was read at 4 and at 8 under expire after "
            + "access, and is gone");
        tick(cache, model, 5);
        step(cache, model, 1, null);
        require(cache.size() == 0, "1 was not used for five ticks and is held");
    }

    static void sweepInSmallSteps() {
        Model model = modelWith(8, "fifo", 5, false);
        Cache<Integer, Integer> cache = cacheFor(model);
        for (int k = 1; k <= 4; k++) step(cache, model, k, k * 10);
        tick(cache, model, 2);
        for (int k = 1; k <= 4; k++) step(cache, model, k, k * 11);   // stale pairs
        putFor(cache, model, 5, 50, 0);
        tick(cache, model, 6);
        for (int i = 0; i < 20; i++) sweep(cache, model, 1);
        require(held(cache).equals(List.of(5)), "after twenty sweeps of one pair "
            + "each, the cache holds " + held(cache));
    }

    static void switchWithExpiredHeld(List<String> rules) {
        for (String from : rules) {
            for (String to : rules) {
                Model model = modelWith(4, from, 0, false);
                Cache<Integer, Integer> cache = cacheFor(model);
                putFor(cache, model, 1, 10, 5);
                putFor(cache, model, 2, 20, 5);
                step(cache, model, 3, 30);
                step(cache, model, 4, 40);
                tick(cache, model, 6);
                switchTo(cache, model, to);
                require(held(cache).equals(List.of(3, 4)), from + " to " + to
                    + ": 1 and 2 had expired; the cache holds " + held(cache));
                step(cache, model, 5, 50);
                for (int k = 1; k <= 5; k++) step(cache, model, k, null);
            }
        }
    }

    static void negativeTtlRefused() {
        Model model = modelWith(2, "lru", 5, false);
        Cache<Integer, Integer> cache = cacheFor(model);
        step(cache, model, 1, 10);
        require(refuses(() -> cache.put(2, 20, -1)), "put with ttl -1 was accepted");
        require(refuses(() -> new Cache<Integer, Integer>(2, Policies.byName("lru"),
            () -> now, -1, new AfterWrite())), "a cache with ttl -1 was accepted");
        check(cache, model, "the refused put");
    }

    static int edges = 0;

    static void edge(String name, Runnable body) {
        now = 0;
        try {
            body.run();
        } catch (Broken e) {
            throw new Broken("edge \"" + name + "\" " + e.where, e.getMessage());
        } catch (RuntimeException e) {
            throw new Broken("edge \"" + name + "\"", "it threw " + e);
        }
        edges++;
        System.out.println("edge  " + name + ": ok");
    }

    // ------------------------------------------------------------ the random runs

    /** 4000 random calls under `rules[0]`; with more rules, it also switches. */
    static void seed(int seed, List<String> rules) {
        int capacity = 1 + seed % 8;
        int keys = capacity * 2 + 1;
        Random random = new Random(seed);
        String rule = rules.get(0);
        // One seed in three has no time to live of its own; odd seeds count it
        // from the last use.
        Model model = modelWith(capacity, rule, seed % 3 == 0 ? 0 : 3 + seed % 7,
            seed % 2 == 1);
        Cache<Integer, Integer> cache = cacheFor(model);
        int gets = 0, puts = 0, switches = 0, ticks = 0, sweeps = 0;
        try {
            for (int i = 0; i < 4000; i++) {
                int key = random.nextInt(keys);
                int dice = random.nextInt(100);
                if (rules.size() > 1 && dice == 99) {
                    switchTo(cache, model, rules.get(random.nextInt(rules.size())));
                    switches++;
                } else if (dice < 45) {
                    step(cache, model, key, null);
                    gets++;
                } else if (dice < 73) {
                    step(cache, model, key, random.nextInt(1000));
                    puts++;
                } else if (dice < 82) {
                    putFor(cache, model, key, random.nextInt(1000), random.nextInt(13));
                    puts++;
                } else if (dice < 95) {
                    tick(cache, model, 1 + random.nextInt(3));
                    ticks++;
                } else {
                    sweep(cache, model, random.nextBoolean() ? Integer.MAX_VALUE
                        : 1 + random.nextInt(3));
                    sweeps++;
                }
            }
        } catch (Broken e) {
            throw new Broken("seed " + seed + " (" + model.rule + ", capacity "
                + capacity + ") " + e.where, e.getMessage());
        } catch (RuntimeException e) {
            throw new Broken("seed " + seed + " (" + model.rule + ", capacity "
                + capacity + ")", "it threw " + e);
        }
        System.out.println("seed  " + seed + " " + (rules.size() > 1 ? "switching"
            : rule) + ": capacity " + capacity + ", " + gets + " gets, " + puts
            + " puts, " + ticks + " ticks, " + sweeps + " sweeps"
            + (rules.size() > 1 ? ", " + switches + " switches" : "") + ": ok");
    }

    public static void main(String[] args) {
        List<String> rules = args.length > 0 ? Arrays.asList(args) : Policies.names();
        int seeds = 0;
        try {
            edge("capacity zero is refused", RandomOps::capacityZeroRefused);
            edge("null is refused and changes nothing",
                RandomOps::nullRefusedAndNothingChanges);
            edge("a full cache loses exactly one", RandomOps::fullCacheLosesExactlyOne);
            edge("a read saves the coldest key", RandomOps::readSavesTheColdest);
            edge("replacing a value counts as a use", RandomOps::replacingCountsAsUse);
            edge("capacity one", RandomOps::capacityOne);
            edge("a miss changes nothing", RandomOps::missChangesNothing);
            if (rules.contains("fifo")) {
                edge("fifo: a read does not save the first key in",
                    RandomOps::fifoIgnoresReads);
            }
            if (rules.contains("lfu")) {
                edge("lfu: a tie on the count leaves by least recent use",
                    RandomOps::lfuTieLeavesByRecency);
            }
            if (rules.contains("clock")) {
                edge("clock: the hand passes a set bit once and takes a clear one",
                    RandomOps::clockPassesASetBitOnce);
            }
            if (rules.contains("mru")) {
                edge("mru: the key used last leaves", RandomOps::mruLosesTheKeyUsedLast);
            }
            edge("a switch keeps every key, " + rules.size() * rules.size()
                + " pairs", () -> switchKeepsEveryKey(rules));
            edge("a rule that already holds keys is refused, and nothing changes",
                () -> usedRuleRefused(rules));
            edge("a rule name nobody knows is refused", RandomOps::unknownNameRefused);
            edge("an expired entry is a miss and leaves, under every rule",
                () -> expiredIsAMiss(rules));
            edge("the expired leave before a live entry is evicted, under every rule",
                () -> expiredLeavesBeforeLive(rules));
            edge("a key put again is not removed by its old deadline",
                RandomOps::oldDeadlineRemovesNothing);
            edge("expire after access: a read moves the deadline",
                RandomOps::readMovesTheDeadline);
            edge("sweep(1), twenty times, clears every expired entry",
                RandomOps::sweepInSmallSteps);
            edge("a switch with expired entries held, " + rules.size() * rules.size()
                + " pairs", () -> switchWithExpiredHeld(rules));
            edge("a negative time to live is refused and changes nothing",
                RandomOps::negativeTtlRefused);
            for (String rule : rules) {
                for (int s = 1; s <= 8; s++) {
                    seed(s, List.of(rule));
                    seeds++;
                }
            }
            if (rules.size() > 1) {
                for (int s = 9; s <= 16; s++) {
                    seed(s, rules);
                    seeds++;
                }
            }
        } catch (Broken e) {
            System.out.println("broken in " + e.where.trim());
            System.out.println("  " + e.getMessage());
            System.out.println("VERDICT: FAIL " + e.where.trim());
            return;
        }
        System.out.println("VERDICT: PASS " + edges + " edges, " + seeds + " seeds, "
            + operations + " operations; the sheet and the model held after each one");
    }
}
