package lab.u13.drivers;

import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import lab.oracle.Invariants;
import models.Audit;
import models.CacheStats;
import models.ManualClock;
import models.RemovalCause;
import repository.MapStore;
import services.Cache;
import services.CacheBuilder;

/**
 * Every concern on, in one cache, in one run: a byte budget, a rule by name, expiry,
 * a listener, a store written behind, remembered absences, dependencies with parents
 * skipped, admission and pinning. 20,000 seeded operations from one thread, the whole
 * invariant sheet read after each; then four threads on the same cache, and the sheet
 * read once they have stopped. Nothing is timed: every line is a count.
 */
public class AllOn {
    static final int OPS = 20000;
    static final int KEYS = 30;

    public static void main(String[] args) throws Exception {
        ManualClock clock = new ManualClock();
        MapStore<String, String> store = new MapStore<>();
        Map<RemovalCause, Long> heard = Collections.synchronizedMap(
                new EnumMap<>(RemovalCause.class));
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(40)
                .policy("LFU")
                .clock(clock)
                .expireAfterWrite(60)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.merge(event.cause, 1L, Long::sum))
                .store(store)
                .writeBehind(4)
                .rememberAbsent(5)
                .skipParents()
                .admission()
                .pinning()
                .build();

        Random random = new Random(13);
        List<String> broken = new ArrayList<>();
        long checks = 0;
        long cycles = 0;
        long pins = 0;
        for (int i = 0; i < OPS; i++) {
            work(cache, clock, random);
            int op = random.nextInt(100);
            if (op < 6) {
                String child = "k" + random.nextInt(KEYS);
                String parent = "k" + random.nextInt(KEYS);
                try {
                    cache.addDependency(child, parent);
                } catch (IllegalStateException | IllegalArgumentException refused) {
                    cycles++;
                }
            } else if (op < 10) {
                if (cache.pin("k" + random.nextInt(KEYS))) pins++;
            } else if (op < 14) {
                cache.unpin("k" + random.nextInt(KEYS));
            }
            Audit<String> audit = cache.audit();
            List<String> now = Invariants.check(audit);
            checks++;
            if (!now.isEmpty() && broken.size() < 5) broken.add("op " + i + " " + now);
        }
        cache.flush();
        CacheStats one = cache.stats();
        System.out.println("one cache, every concern on, " + OPS
                + " seeded operations from one thread");
        line("the byte budget", "puts refused, nothing changed", one.rejected);
        line("the rule (LFU)", "evicted", one.exits(RemovalCause.EVICTED));
        line("expiry", "expired", one.exits(RemovalCause.EXPIRED));
        line("the caller's remove", "removed", one.exits(RemovalCause.REMOVED));
        line("an update", "old values replaced", one.exits(RemovalCause.REPLACED));
        line("dependencies", "left because a parent changed or left",
                one.exits(RemovalCause.DEPENDENCY));
        line("dependencies", "edges refused (a cycle, or an entry not there)",
                cycles);
        line("pinning", "pins that found their entry", pins);
        line("the store", "reads on a miss", store.reads.get());
        line("the store", "writes and deletes that reached it", store.writes.get());
        line("loading", "loads", one.loads);
        long told = 0;
        for (long count : heard.values()) told += count;
        long counted = one.left() + one.exits(RemovalCause.REPLACED);
        System.out.println("  the one funnel            exits counted " + counted
                + ", events the listener heard " + told);
        System.out.println("  the invariant sheet       read " + checks
                + " times, broken " + broken.size());
        for (String b : broken) System.out.println("    " + b);

        // four threads on the same cache
        Thread[] threads = new Thread[4];
        List<String> thrown = Collections.synchronizedList(new ArrayList<>());
        for (int t = 0; t < threads.length; t++) {
            Random mine = new Random(100 + t);
            threads[t] = new Thread(() -> {
                try {
                    for (int i = 0; i < 5000; i++) work(cache, null, mine);
                } catch (RuntimeException e) {
                    thrown.add(e.toString());
                }
            });
        }
        for (Thread thread : threads) thread.start();
        for (Thread thread : threads) thread.join();
        cache.flush();
        List<String> after = Invariants.check(cache.audit());
        CacheStats two = cache.stats();
        long toldAfter = 0;
        for (long count : heard.values()) toldAfter += count;
        long countedAfter = two.left() + two.exits(RemovalCause.REPLACED);
        System.out.println("then 4 threads, 5000 operations each, on the same cache");
        // how many exits there were depends on how the threads interleaved, so the
        // count is not printed: only whether every one of them was heard
        System.out.println("  thrown " + thrown.size() + ", the sheet afterwards "
                + "broken " + after.size() + ", every exit counted was heard: "
                + (countedAfter == toldAfter));

        boolean every = one.rejected > 0 && one.exits(RemovalCause.EVICTED) > 0
                && one.exits(RemovalCause.EXPIRED) > 0
                && one.exits(RemovalCause.REMOVED) > 0
                && one.exits(RemovalCause.REPLACED) > 0
                && one.exits(RemovalCause.DEPENDENCY) > 0 && pins > 0
                && store.reads.get() > 0 && store.writes.get() > 0;
        boolean ok = every && broken.isEmpty() && after.isEmpty() && thrown.isEmpty()
                && counted == told && countedAfter == toldAfter;
        System.out.println(ok
                ? "VERDICT: PASS  every concern fired; the sheet held at " + checks
                        + " readings; every exit told once"
                : "VERDICT: FAIL  every concern fired: " + every + ", sheet broken "
                        + broken.size() + " then " + after.size() + ", thrown "
                        + thrown.size() + ", exits " + countedAfter + " against "
                        + toldAfter + " heard");
    }

    private static void line(String concern, String what, long count) {
        System.out.printf("  %-25s %s: %d%n", concern, what, count);
    }

    /** One operation. A null clock means another thread owns the time. */
    private static void work(Cache<String, String> cache, ManualClock clock,
            Random random) {
        String key = "k" + random.nextInt(KEYS);
        int op = random.nextInt(100);
        if (op < 40) {
            cache.get(key);
        } else if (op < 78) {
            cache.put(key, "vvvvvv".substring(0, 1 + random.nextInt(6)));
        } else if (op < 86) {
            cache.remove(key);
        } else if (op < 93) {
            if (clock != null) clock.advance(1 + random.nextInt(8));
        } else if (op < 97) {
            cache.sweep(4);
        } else {
            cache.flush();
        }
    }
}
