package lab.u02.steps.s5;

import java.util.ArrayList;
import java.util.List;
import services.Cache;
import strategies.EvictionPolicy;
import strategies.LfuPolicy;
import strategies.LruPolicy;

/** Step 5: what least-recently-used gets wrong, and a rule that counts uses. */
public class Run {

    /** Stores a new key into a full cache and says which key left to make room. */
    static String putAndSeeWhoLeft(Cache<String, Integer> cache, String key) {
        List<?> before = new ArrayList<>((List<?>) cache.audit().get("mapKeys"));
        cache.put(key, 0);
        before.removeAll((List<?>) cache.audit().get("mapKeys"));
        return before.isEmpty() ? "nobody" : String.valueOf(before.get(0));
    }

    /** One key read often, then a burst of keys nobody reads. */
    static String burst(EvictionPolicy<String> rule) {
        Cache<String, Integer> cache = new Cache<>(3, rule);
        cache.put("A", 1);
        for (int i = 0; i < 3; i++) cache.get("A");
        cache.put("B", 2);
        cache.put("C", 3);
        return putAndSeeWhoLeft(cache, "D");
    }

    /** Every old key has been read once. Then two new keys arrive. */
    static String newcomer(EvictionPolicy<String> rule) {
        Cache<String, Integer> cache = new Cache<>(3, rule);
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        cache.get("A");
        cache.get("B");
        cache.get("C");
        return putAndSeeWhoLeft(cache, "D") + putAndSeeWhoLeft(cache, "E");
    }

    /** B and C end on the same count. B was used longer ago. */
    static String tie(EvictionPolicy<String> rule) {
        Cache<String, Integer> cache = new Cache<>(3, rule);
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        cache.get("A");
        cache.get("A");
        cache.get("B");
        cache.get("C");
        return putAndSeeWhoLeft(cache, "D");
    }

    public static void main(String[] args) {
        String lruBurst = burst(new LruPolicy<>());
        String lfuBurst = burst(new LfuPolicy<>());
        String lfuTie = tie(new LfuPolicy<>());
        String lfuNew = newcomer(new LfuPolicy<>());
        System.out.println("script 1: capacity 3; put A; get(A) three times; put B; "
            + "put C; put D");
        System.out.println("  lru: " + lruBurst + " left");
        System.out.println("  lfu: " + lfuBurst + " left");
        System.out.println("script 2: capacity 3; put A, B, C; get(A); get(A); get(B); "
            + "get(C); put D");
        System.out.println("  lfu: " + lfuTie + " left");
        System.out.println("script 3: capacity 3; put A, B, C; get(A); get(B); get(C); "
            + "put D; put E");
        System.out.println("  lfu: " + lfuNew.charAt(0) + " left for D, then "
            + lfuNew.charAt(1) + " left for E");
        System.out.println();
        boolean ok = (lruBurst + lfuBurst + lfuTie + lfuNew).equals("ABBAD");
        System.out.println("VERDICT: " + (ok ? "PASS" : "FAIL") + " lru lost the key "
            + "read most; lfu kept it, and let a newcomer go first");
    }
}
