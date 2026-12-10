package lab.u06.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import lab.oracle.Invariants;
import models.ManualClock;
import models.RemovalCause;
import services.Cache;
import services.CacheBuilder;

/**
 * The byte budget forced against the concerns already in the cache, on the
 * finished stage: expiry (the expired give their bytes back first, and where
 * that stops), the listener (one put, many exits, each told once), the lock (the
 * weigher is the caller's code and runs outside it), and the count (with no
 * weigher this stage evicts exactly what the previous stage evicted).
 */
public final class Interactions {
    private static boolean all = true;

    public static void main(String[] args) throws Exception {
        expiry();
        expiryLimit();
        listener();
        outsideTheLock();
        sameAsTheCount();
        System.out.println(all
                ? "VERDICT: PASS  5 of 5 interactions behaved as printed above"
                : "VERDICT: FAIL  an interaction did not behave as the page says");
    }

    private static void expect(boolean holds) {
        all &= holds;
    }

    private static void expiry() {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10).clock(clock)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("t", "tttt", 5);
        System.out.println("1. weight x expiry. budget 10: a and b of 3, then t "
                + "of 4 with a time to live of 5");
        System.out.println("   coldest first " + cache.keys() + "   weight "
                + cache.audit().weight);
        clock.advance(5);
        cache.put("e", "eeee");
        System.out.println("   5 ticks later, put e of 4:   keys " + cache.keys()
                + "   weight " + cache.audit().weight + "   told: " + heard);
        expect(heard.size() == 1 && heard.get(0).equals("EXPIRED t=tttt")
                && cache.keys().toString().equals("[a, b, e]"));
    }

    private static void expiryLimit() {
        ManualClock clock = new ManualClock();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(40).clock(clock)
                .weigher((key, value) -> value.length())
                .build();
        for (int i = 0; i < 10; i++) cache.put("live" + i, "ll");
        for (int i = 0; i < 20; i++) cache.put("old" + i, "o", 5);
        clock.advance(5);
        System.out.println("2. where that stops. budget 40: 10 live entries of "
                + "2, then 20 of 1 that have all expired");
        cache.put("n", "nnnnnnnnnnnnnnnnnnnn");
        long expired = cache.stats().exits(RemovalCause.EXPIRED);
        long evicted = cache.stats().exits(RemovalCause.EVICTED);
        int stillOld = 0;
        for (int w : cache.audit().weights.values()) if (w == 1) stillOld++;
        System.out.println("   put n of 20:   EXPIRED " + expired + "   EVICTED "
                + evicted + " live entries   expired entries still held "
                + stillOld + "   weight " + cache.audit().weight);
        expect(expired == 16 && evicted == 2 && stillOld == 4);
    }

    private static void listener() {
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key + key);
        }
        cache.put("n", "nnnnnnnnn");
        System.out.println("3. weight x listener. budget 10, five entries of 2, "
                + "put n of 9");
        System.out.println("   keys " + cache.keys() + "   weight "
                + cache.audit().weight + "   exits counted "
                + cache.stats().exits(RemovalCause.EVICTED) + "   told "
                + heard.size());
        System.out.println("   told: " + heard);
        expect(heard.size() == 5 && cache.audit().undelivered == 0
                && cache.stats().exits(RemovalCause.EVICTED) == 5
                && heard.stream().distinct().count() == 5);
    }

    private static void outsideTheLock() throws Exception {
        boolean[] gotIn = new boolean[1];
        Cache<String, String>[] box = newBox();
        box[0] = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> {
                    Thread other = new Thread(() -> {
                        box[0].size();
                        gotIn[0] = true;
                    });
                    other.start();
                    try {
                        other.join(2000);
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                    return value.length();
                })
                .build();
        box[0].put("a", "aaa");
        System.out.println("4. weight x lock. while the weigher ran, another "
                + "thread asked the cache for its size");
        System.out.println("   and was answered: " + gotIn[0]);
        expect(gotIn[0]);
    }

    @SuppressWarnings("unchecked")
    private static Cache<String, String>[] newBox() {
        return new Cache[1];
    }

    private static void sameAsTheCount() {
        lab.u06.steps.s1.Cache<Integer, Integer> counted =
                new lab.u06.steps.s1.Cache<>(8);
        Cache<Integer, Integer> weighed = new Cache<>(8);
        Random random = new Random(6);
        int differ = 0;
        int ops = 20000;
        for (int i = 0; i < ops; i++) {
            int key = random.nextInt(40);
            int kind = random.nextInt(10);
            if (kind < 5) {
                counted.put(key, i);
                weighed.put(key, i);
            } else if (kind < 9) {
                counted.get(key);
                weighed.get(key);
            } else {
                counted.remove(key);
                weighed.remove(key);
            }
            if (!counted.keys().equals(weighed.keys())) differ++;
            if (!Invariants.check(weighed.audit()).isEmpty()) differ++;
        }
        System.out.println("5. the count. " + ops + " random operations on "
                + "the previous stage's cache and on this one");
        System.out.println("   with no weigher, capacity 8: the keys differed "
                + "after " + differ + " of them");
        System.out.println("   this stage evicted "
                + weighed.stats().exits(RemovalCause.EVICTED) + ", the previous "
                + counted.stats().exits(RemovalCause.EVICTED));
        expect(differ == 0 && weighed.stats().exits(RemovalCause.EVICTED)
                == counted.stats().exits(RemovalCause.EVICTED));
    }
}
