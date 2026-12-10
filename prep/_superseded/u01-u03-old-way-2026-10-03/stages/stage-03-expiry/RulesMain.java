import java.util.ArrayList;
import java.util.List;
import services.Cache;
import strategies.EvictionPolicy;
import strategies.Policies;

/*
 * THE RULES (stage 2). The entry file for one concern: who leaves, and changing
 * that on a running cache. It checks R6 and R7 of Main.java and nothing else.
 */
public class RulesMain {
    static int failed = 0;

    static void check(String requirement, boolean held, String what) {
        if (!held) failed++;
        System.out.printf("   %s %-6s %s%n", requirement, held ? "ok" : "BROKEN",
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

    static Object order(Cache<String, Integer> cache) {
        return cache.audit().get("listKeys");
    }

    /** Stores a new key into a full cache and says which key left to make room. */
    static String putAndSeeWhoLeft(Cache<String, Integer> cache, String key) {
        List<?> before = new ArrayList<>((List<?>) cache.audit().get("mapKeys"));
        cache.put(key, 0);
        before.removeAll((List<?>) cache.audit().get("mapKeys"));
        return before.isEmpty() ? "nobody" : String.valueOf(before.get(0));
    }

    /** One script for every rule: who leaves for D, and who leaves for E? */
    static String script(String rule) {
        Cache<String, Integer> cache = new Cache<>(3, Policies.byName(rule));
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        cache.get("B");
        cache.get("A");
        cache.get("A");
        String forD = putAndSeeWhoLeft(cache, "D");
        String forE = putAndSeeWhoLeft(cache, "E");
        System.out.printf("%-6s put D: %s left    put E: %s left    then held, "
            + "next to leave last: %s%n", rule, forD, forE, order(cache));
        return forD + forE;
    }

    public static void main(String[] args) {
        System.out.println("capacity 3; put A, B, C; get B; get A; get A; put D; "
            + "put E");
        check("R6", script("lru").equals("CB"), "lru: C, never used, then B");
        check("R6", script("fifo").equals("AB"),
            "fifo: A then B, the order they came");
        check("R6", script("lfu").equals("CD"),
            "lfu: C, used least; then D, because a new key has the lowest count");
        check("R6", script("clock").equals("CA"),
            "clock: C, the first clear bit; then A: the hand had cleared its bit");
        check("R6", refuses(() -> Policies.byName("random")),
            "the name \"random\" is refused: no such rule here");
        check("R6",
            "LruPolicy".equals(new Cache<String, Integer>(3).audit().get("rule")),
            "with no rule given, the rule is LruPolicy");

        System.out.println();
        Cache<String, Integer> cache = new Cache<>(3, Policies.byName("lfu"));
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        for (int i = 0; i < 4; i++) cache.get("A");
        cache.get("C");
        System.out.println("lfu; put A, B, C; get A four times; get C     "
            + order(cache));
        cache.setPolicy(Policies.byName("lru"));
        System.out.println("setPolicy(lru)                                "
            + order(cache));
        check("R7",
            cache.size() == 3 && "[A, C, B]".equals(String.valueOf(order(cache))),
            "all three entries stayed, in the order lfu held them");
        check("R7", "B".equals(putAndSeeWhoLeft(cache, "D")),
            "put D: B left, the key lfu would have let go");
        cache.setPolicy(Policies.byName("lfu"));
        System.out.println("setPolicy(lfu)                                "
            + order(cache));
        cache.get("C");
        check("R7", "A".equals(putAndSeeWhoLeft(cache, "E")),
            "get C; put E: A left. Its five uses were not carried, only its place");

        EvictionPolicy<String> used = Policies.byName("fifo");
        used.onInsert("Z");
        check("R7", refuses(() -> cache.setPolicy(used)) && cache.size() == 3,
            "a rule that already holds a key is refused, and nothing changed");

        System.out.println();
        System.out.println("VERDICT: " + (failed == 0 ? "PASS" : "FAIL")
            + " the demo checked R6 and R7; " + failed + " checks broken");
    }
}
