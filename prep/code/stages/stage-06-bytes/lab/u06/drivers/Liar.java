package lab.u06.drivers;

import java.util.List;
import lab.oracle.Invariants;
import services.Cache;
import services.CacheBuilder;

/**
 * A weigher that lies, four ways, on the finished stage. The cache believes its
 * weigher: it weighs a value once, when it is written, and keeps that number.
 * Each case prints what the cache says it holds beside what it really holds,
 * and what the invariant sheet says.
 */
public final class Liar {
    public static void main(String[] args) {
        boolean all = true;

        Cache<String, StringBuilder> grows =
                new CacheBuilder<String, StringBuilder>()
                        .capacity(10)
                        .weigher((key, value) -> value.length())
                        .build();
        for (String key : new String[] {"a", "b", "c"}) {
            grows.put(key, new StringBuilder("xxx"));
        }
        for (String key : new String[] {"a", "b", "c"}) {
            grows.get(key).append("x".repeat(100));
        }
        int real = 0;
        for (String key : grows.keys()) real += grows.peek(key).length();
        List<String> sheet = Invariants.check(grows.audit());
        System.out.println("1. the value grows after it was weighed. budget 10");
        System.out.println("   the cache says weight " + grows.audit().weight
                + "; the three values now hold " + real + " characters; the "
                + "sheet: " + sheet);
        all &= grows.audit().weight == 9 && real == 309 && sheet.isEmpty();
        grows.put("a", grows.peek("a"));
        System.out.println("   put a again, the same object: keys " + grows.keys()
                + "   rejected " + grows.stats().rejected);
        System.out.println("   (it is weighed again, at "
                + grows.peek("a").length() + ", and no longer fits)");
        all &= grows.stats().rejected == 1;

        Cache<Integer, String> zero = new CacheBuilder<Integer, String>()
                .capacity(10)
                .weigher((key, value) -> 0)
                .build();
        for (int i = 0; i < 1000; i++) zero.put(i, "a value of some size");
        sheet = Invariants.check(zero.audit());
        System.out.println("2. the weigher says 0. budget 10, 1,000 puts");
        System.out.println("   the cache says weight " + zero.audit().weight
                + "; it holds " + zero.size() + " entries; the sheet: " + sheet);
        all &= zero.size() == 1000 && sheet.isEmpty();

        Cache<String, String> negative = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> key.equals("liar") ? -5
                        : value.length())
                .build();
        negative.put("liar", "anything");
        negative.put("a", "aaaaa");
        negative.put("b", "bbbbb");
        negative.put("c", "ccccc");
        sheet = Invariants.check(negative.audit());
        System.out.println("3. the weigher says -5 for one key. budget 10");
        System.out.println("   the cache says weight " + negative.audit().weight
                + "; beside the liar it holds 15 bytes in " + negative.keys());
        System.out.println("   the sheet: " + sheet);
        all &= negative.size() == 4 && negative.audit().weight == 10
                && sheet.isEmpty();

        Cache<String, String> thrower = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> {
                    if (value.isEmpty()) {
                        throw new IllegalStateException("cannot weigh nothing");
                    }
                    return value.length();
                })
                .build();
        thrower.put("a", "aaa");
        String thrown = "nothing";
        try {
            thrower.put("b", "");
        } catch (RuntimeException e) {
            thrown = e.getClass().getSimpleName();
        }
        sheet = Invariants.check(thrower.audit());
        System.out.println("4. the weigher throws.");
        System.out.println("   put b threw " + thrown + " to the caller; keys "
                + thrower.keys() + "   weight " + thrower.audit().weight);
        System.out.println("   the next put works: " + putWorks(thrower)
                + "   the sheet: " + sheet);
        all &= thrown.equals("IllegalStateException") && sheet.isEmpty();

        System.out.println(all
                ? "VERDICT: PASS  4 lies, and the sheet was clean after every "
                        + "one"
                : "VERDICT: FAIL  a lying weigher did not behave as the page "
                        + "says");
    }

    private static boolean putWorks(Cache<String, String> cache) {
        cache.put("c", "ccc");
        return "ccc".equals(cache.peek("c"));
    }
}
