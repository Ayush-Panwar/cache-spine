import java.util.List;
import java.util.TreeSet;
import java.util.function.LongSupplier;
import services.Cache;
import strategies.AfterAccess;
import strategies.AfterWrite;
import strategies.ExpiryPolicy;
import strategies.Policies;

/*
 * ENTRIES THAT EXPIRE (stage 3). The entry file for one concern. It checks R8, R9
 * and R10 of Main.java and nothing else. Time is a number this file moves by hand:
 * the cache is given a clock that reads it.
 */
public class ExpiryMain {
    static int failed = 0;
    static long now = 0;
    static final LongSupplier CLOCK = () -> now;

    static void check(String requirement, boolean held, String what) {
        if (!held) failed++;
        System.out.printf("   %-3s %-6s %s%n", requirement, held ? "ok" : "BROKEN",
            what);
    }

    static boolean refuses(Runnable action) {
        try {
            action.run();
            return false;
        } catch (RuntimeException e) {
            return true;
        }
    }

    static Cache<String, Integer> cache(int capacity, String rule, long ttl,
            ExpiryPolicy expiry) {
        now = 0;
        return new Cache<>(capacity, Policies.byName(rule), CLOCK, ttl, expiry);
    }

    static void tickTo(long tick) {
        now = tick;
        System.out.println("tick " + tick);
    }

    static String held(Cache<String, Integer> cache) {
        return new TreeSet<>((List<?>) cache.audit().get("mapKeys")).toString();
    }

    public static void main(String[] args) {
        System.out.println("time to live 5 for the cache; put A; put B with 10; "
            + "put C with 0");
        Cache<String, Integer> cache = cache(3, "lru", 5, new AfterWrite());
        cache.put("A", 1);
        cache.put("B", 2, 10);
        cache.put("C", 3, 0);
        tickTo(4);
        check("R8", Integer.valueOf(1).equals(cache.get("A")), "get(A) is 1");
        tickTo(5);
        check("R8", cache.get("A") == null, "get(A) is null: its deadline was 5");
        check("R8", Integer.valueOf(2).equals(cache.get("B")),
            "get(B) is 2: its own time to live was 10");
        tickTo(10);
        check("R8", cache.get("B") == null, "get(B) is null");
        tickTo(1000);
        check("R8", Integer.valueOf(3).equals(cache.get("C")),
            "get(C) is 3: a time to live of 0 means it never expires");
        check("R8", refuses(() -> cache.put("D", 4, -1)) && cache.size() == 1,
            "a negative time to live is refused, and nothing changed");

        System.out.println();
        System.out.println("expire after access, time to live 5; put S");
        Cache<String, Integer> idle = cache(3, "lru", 5, new AfterAccess());
        idle.put("S", 1);
        tickTo(4);
        check("R9", idle.get("S") != null,
            "get(S) hits, and moves its deadline to 9");
        tickTo(8);
        check("R9", idle.get("S") != null,
            "get(S) hits, and moves it to 13");
        tickTo(13);
        check("R9", idle.get("S") == null,
            "get(S) is null: five ticks with no use");
        Cache<String, Integer> fixed = cache(3, "lru", 5, new AfterWrite());
        fixed.put("S", 1);
        now = 4;
        fixed.get("S");
        now = 8;
        check("R9", fixed.get("S") == null,
            "the same reads counted from the write: S was gone at 8");

        System.out.println();
        System.out.println("capacity 3, lru; put L (never expires), D1 and D2 "
            + "(time to live 5)");
        Cache<String, Integer> full = cache(3, "lru", 0, new AfterWrite());
        full.put("L", 1);
        full.put("D1", 2, 5);
        full.put("D2", 3, 5);
        tickTo(6);
        check("R10", full.get("D2") == null
            && "[D1, L]".equals(String.valueOf(full.audit().get("listKeys"))),
            "get(D2) is null, and the rule no longer holds D2: no use was counted");
        full.put("N", 4);
        check("R10", "[L, N]".equals(held(full)),
            "put N: D1 left, expired. L, the least recently used, was not evicted");

        Cache<String, Integer> swept = cache(8, "fifo", 5, new AfterWrite());
        for (String key : new String[] {"A", "B", "C", "D"}) swept.put(key, 0);
        swept.put("L", 0, 0);
        now = 6;
        check("R10", swept.size() == 5,
            "four expired entries nobody read are still held: size() is 5");
        check("R10", swept.sweep(3) == 3 && swept.size() == 2,
            "sweep(3) removed three of them");
        check("R10", swept.sweep(3) == 1 && "[L]".equals(held(swept)),
            "sweep(3) again removed the last one; L stays");

        Cache<String, Integer> again = cache(3, "lru", 0, new AfterWrite());
        again.put("A", 1, 5);
        now = 3;
        again.put("A", 2, 100);
        now = 6;
        check("R10",
            again.sweep(10) == 0 && Integer.valueOf(2).equals(again.get("A")),
            "A was put again at 3 with 100: the old deadline, 5, removes nothing");

        Cache<String, Integer> counted = cache(2, "lfu", 0, new AfterWrite());
        counted.put("A", 1, 5);
        for (int i = 0; i < 4; i++) counted.get("A");
        now = 6;
        counted.put("A", 1);
        counted.put("B", 2);
        counted.get("B");
        counted.put("C", 3);
        check("R10", "[B, C]".equals(held(counted)),
            "lfu: A expired with five uses, came back with one, and left before B");

        System.out.println();
        System.out.println("VERDICT: " + (failed == 0 ? "PASS" : "FAIL")
            + " the demo checked R8, R9 and R10; " + failed + " checks broken");
    }
}
