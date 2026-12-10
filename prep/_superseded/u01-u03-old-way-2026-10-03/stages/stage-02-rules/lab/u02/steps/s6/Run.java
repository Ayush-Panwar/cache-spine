package lab.u02.steps.s6;

import java.util.ArrayList;
import java.util.List;
import services.Cache;
import strategies.ClockPolicy;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/** Step 6: a rule whose read moves nothing, beside the rule it stands in for. */
public class Run {

    static String putAndSeeWhoLeft(Cache<String, Integer> cache, String key) {
        List<?> before = new ArrayList<>((List<?>) cache.audit().get("mapKeys"));
        cache.put(key, 0);
        before.removeAll((List<?>) cache.audit().get("mapKeys"));
        return before.isEmpty() ? "nobody" : String.valueOf(before.get(0));
    }

    static String script(EvictionPolicy<String> rule) {
        Cache<String, Integer> cache = new Cache<>(3, rule);
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        cache.get("B");
        cache.get("A");
        return putAndSeeWhoLeft(cache, "D") + putAndSeeWhoLeft(cache, "E");
    }

    public static void main(String[] args) {
        String lru = script(new LruPolicy<>());
        String clock = script(new ClockPolicy<>());
        System.out.println("capacity 3; put A, B, C; get(B); get(A); put D; put E");
        System.out.println("rule     left for D   left for E");
        System.out.println("lru      " + lru.charAt(0) + "            " + lru.charAt(1));
        System.out.println("clock    " + clock.charAt(0) + "            "
            + clock.charAt(1));
        System.out.println();
        System.out.println("VERDICT: " + (lru.equals("CB") && clock.equals("CA") ? "PASS"
            : "FAIL") + " both let C go first; then lru let B go and clock let A go");
    }
}
