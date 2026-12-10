package lab.u10.drivers;

import lab.u10.steps.Out;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;
import lab.oracle.Invariants;
import lab.u10.steps.Keeps;
import models.Audit;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.EvictionPolicy;
import strategies.LeastImpactPolicy;
import strategies.LfuPolicy;
import strategies.LruPolicy;

/**
 * Where eviction that knows the graph meets what the cache already had. Seven
 * meetings on the finished stage, one line of result each. Nothing is timed: every
 * result is a count or a comparison, and the one wait has a bound that only a
 * failure would reach.
 */
public final class Interactions {
    private static int failed;

    public static void main(String[] args) throws Exception {
        nothingMayLeave();
        cascadeAndBudget();
        tiesKeepTheOrder();
        orderOfWrapping();
        costAndTheLock();
        protectionAndExpiry();
        guardAndSetPolicy();
        Out.line(failed == 0
                ? "VERDICT: PASS  7 meetings, each as the page says"
                : "VERDICT: FAIL  " + failed + " of 7 meetings went another way");
    }

    private static void line(boolean ok, String name, String text) {
        if (!ok) failed++;
        Out.line((ok ? "ok    " : "WRONG ") + name);
        Out.line("      " + text);
    }

    /** Dependencies and eviction: every entry protected, or being written. */
    private static void nothingMayLeave() {
        List<String> told = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .skipParents()
                .listener(event -> told.add(event.toString()))
                .build();
        cache.put("parent", "ppppp");
        cache.put("child", "ccccc");
        cache.addDependency("child", "parent");
        Audit<String> before = cache.audit();
        cache.put("child", "cccccccc");
        cache.put("third", "tttttt");
        Audit<String> after = cache.audit();
        boolean same = before.order.equals(after.order)
                && before.weights.equals(after.weights)
                && before.parents.equals(after.parents)
                && "ccccc".equals(cache.peek("child"));
        line(same && after.stats.rejected == 2 && told.isEmpty()
                && Invariants.check(after).isEmpty(),
                "skip and a full budget: nobody may leave",
                "2 puts refused (the child growing 5 to 8, and a new key of 6); "
                + "rejected " + after.stats.rejected + ", the listener heard "
                + told.size() + ", keys " + after.order + ", weight "
                + after.weight + " before and after");
    }

    /** Dependencies and the byte budget: a cascade frees more than was asked. */
    private static void cascadeAndBudget() {
        String[] modes = {"cascade", "skip"};
        long[] freed = new long[2];
        int[] exits = new int[2];
        for (int m = 0; m < 2; m++) {
            List<String> told = new ArrayList<>();
            CacheBuilder<String, String> builder = new CacheBuilder<String, String>()
                    .capacity(10)
                    .weigher((key, value) -> value.length())
                    .listener(event -> told.add(event.toString()));
            if (m == 1) builder.skipParents();
            Cache<String, String> cache = builder.build();
            cache.put("base", "bbb");
            cache.put("one", "111");
            cache.put("two", "222");
            cache.addDependency("one", "base");
            cache.addDependency("two", "base");
            long before = cache.audit().weight;
            cache.put("x", "xx");
            freed[m] = before + 2 - cache.audit().weight;
            exits[m] = told.size();
        }
        line(freed[0] == 9 && exits[0] == 3 && freed[1] == 3 && exits[1] == 1,
                "the cascade and the byte budget",
                "9 of 10 bytes held, a put of 2 needs 1 more: " + modes[0]
                + " freed " + freed[0] + " bytes in " + exits[0] + " exits; "
                + modes[1] + " freed " + freed[1] + " in " + exits[1]);
    }

    /** Least impact and the rule's order: with equal impacts, the rule decides. */
    private static void tiesKeepTheOrder() {
        int ops = 20000;
        long differences = 0;
        long evictions = 0;
        for (int rule = 0; rule < 2; rule++) {
            Supplier<EvictionPolicy<Integer, Integer>> supplier = rule == 0
                    ? LruPolicy::new : LfuPolicy::new;
            Cache<Integer, Integer> plain = new CacheBuilder<Integer, Integer>()
                    .capacity(8).policy(supplier).build();
            Cache<Integer, Integer> least = new CacheBuilder<Integer, Integer>()
                    .capacity(8).policy(supplier).leastImpact().build();
            Random random = new Random(10);
            for (int i = 0; i < ops / 2; i++) {
                int key = random.nextInt(24);
                if (random.nextInt(3) == 0) {
                    plain.get(key);
                    least.get(key);
                } else {
                    plain.put(key, i);
                    least.put(key, i);
                }
                if (!plain.keys().equals(least.keys())) differences++;
            }
            evictions += least.stats().exits(models.RemovalCause.EVICTED);
        }
        line(differences == 0 && evictions > 0,
                "least impact with every impact equal, against the rule alone",
                ops + " operations, half on LRU and half on LFU: keys() differed "
                + "after " + differences + " of them; " + evictions
                + " evictions");
    }

    /** Two wrappers: which is outside does not change who leaves. */
    private static void orderOfWrapping() {
        int ops = 20000;
        long differences = 0;
        long refused = 0;
        Cache<Integer, Integer> a = new CacheBuilder<Integer, Integer>()
                .capacity(8).cost((key, value) -> 1 + key % 3)
                .policy(() -> new Keeps<>(new LeastImpactPolicy<>(
                        new LruPolicy<Integer, Integer>(), node -> node.cost),
                        0, 1, 2))
                .build();
        Cache<Integer, Integer> b = new CacheBuilder<Integer, Integer>()
                .capacity(8).cost((key, value) -> 1 + key % 3)
                .policy(() -> new LeastImpactPolicy<>(new Keeps<>(
                        new LruPolicy<Integer, Integer>(), 0, 1, 2),
                        node -> node.cost))
                .build();
        Random random = new Random(10);
        for (int i = 0; i < ops; i++) {
            int key = random.nextInt(24);
            if (random.nextInt(3) == 0) {
                a.get(key);
                b.get(key);
            } else {
                a.put(key, i);
                b.put(key, i);
            }
            if (!a.keys().equals(b.keys())) differences++;
        }
        refused = a.stats().rejected + b.stats().rejected;
        line(differences == 0 && a.peek(0) != null && a.peek(1) != null
                && a.peek(2) != null,
                "two wrappers, in both orders",
                ops + " operations on Keeps(LeastImpact(LRU)) and on "
                + "LeastImpact(Keeps(LRU)): keys() differed after " + differences
                + "; the 3 kept keys are held in both; " + refused + " refusals");
    }

    /** The cost function is the caller's code: it runs with the lock free. */
    private static void costAndTheLock() throws Exception {
        Cache<String, Integer>[] box = newBox();
        boolean[] answered = new boolean[1];
        box[0] = new CacheBuilder<String, Integer>()
                .capacity(3)
                .cost((key, value) -> {
                    if (!key.equals("slow")) return 1;
                    CountDownLatch done = new CountDownLatch(1);
                    Thread other = new Thread(() -> {
                        box[0].get("held");
                        done.countDown();
                    });
                    other.start();
                    try {
                        answered[0] = done.await(5, TimeUnit.SECONDS);
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                    return 7;
                })
                .leastImpact()
                .build();
        box[0].put("held", 1);
        box[0].put("slow", 2);
        line(answered[0] && box[0].peek("slow") != null,
                "the cost function and the lock",
                "while cost() was running for one put, another thread's get "
                + (answered[0] ? "was answered" : "was NOT answered")
                + ": the lock was free");
    }

    @SuppressWarnings("unchecked")
    private static Cache<String, Integer>[] newBox() {
        return new Cache[1];
    }

    /** Protection is from eviction only: a protected parent still expires. */
    private static void protectionAndExpiry() {
        ManualClock clock = new ManualClock();
        List<String> told = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(3).clock(clock).skipParents()
                .listener(event -> told.add(event.toString()))
                .build();
        cache.put("parent", 1, 5);
        cache.put("child", 2);
        cache.addDependency("child", "parent");
        clock.advance(5);
        Integer got = cache.get("parent");
        List<String> expired = new ArrayList<>(told);
        told.clear();
        cache.put("parent", 1);
        cache.put("child", 2);
        cache.addDependency("child", "parent");
        cache.remove("parent");
        line(got == null && expired.equals(List.of("EXPIRED parent=1",
                "DEPENDENCY child=2")) && told.equals(List.of("REMOVED parent=1",
                "DEPENDENCY child=2")) && Invariants.check(cache.audit()).isEmpty(),
                "skip, against expiry and remove",
                "a protected parent whose time ran out: " + expired
                + "; removed by hand: " + told + ". Only eviction asks protects");
    }

    /** The guard and a change of rule: both install sites wrap. */
    private static void guardAndSetPolicy() {
        int changes = 0;
        Cache<Integer, Integer> cache = new CacheBuilder<Integer, Integer>()
                .capacity(4).skipParents().build();
        cache.put(0, 0);
        cache.put(1, 1);
        cache.addDependency(1, 0);
        cache.get(1);
        Random random = new Random(10);
        boolean held = true;
        for (int i = 2; i < 2002; i++) {
            if (i % 100 == 0) {
                cache.setPolicy(i % 200 == 0 ? new LruPolicy<>()
                        : new LfuPolicy<>());
                changes++;
            }
            cache.get(1);
            cache.put(2 + random.nextInt(50), i);
            held = held && cache.peek(0) != null;
        }
        line(held && cache.peek(1) != null,
                "the guard and a change of rule",
                "2000 puts into a cache of 4 across " + changes + " calls of "
                + "setPolicy: the parent, never read, was held after every one; "
                + cache.stats().exits(models.RemovalCause.EVICTED)
                + " evictions");
    }
}
