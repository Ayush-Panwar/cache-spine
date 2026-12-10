package lab.u06.steps.s3;

import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 3. The single eviction became a loop: while there is not room, the coldest
 * entry leaves. First the case it serves, one put that needs two entries gone.
 * Then the two it does not: a value heavier than the whole budget, and an update
 * that grows the coldest entry.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = build(heard);
        System.out.println("budget 10, three entries of 3: weight "
                + cache.audit().weight);
        cache.put("d", "ddddd");
        System.out.println("  put d, 5 bytes       keys " + cache.keys()
                + "   weight " + cache.audit().weight);
        System.out.println("                       told: " + heard);
        boolean twoExits = heard.size() == 2 && cache.audit().weight == 8;

        heard.clear();
        System.out.println("a value heavier than the whole budget");
        String thrown = "nothing";
        try {
            cache.put("big", "xxxxxxxxxxx");
        } catch (RuntimeException e) {
            thrown = e.getClass().getSimpleName();
        }
        System.out.println("  put big, 11 bytes    threw " + thrown + "   keys "
                + cache.keys() + "   weight " + cache.audit().weight);
        System.out.println("                       told: " + heard);
        boolean emptied = cache.size() == 0 && !thrown.equals("nothing");

        heard.clear();
        Cache<String, String> second = build(heard);
        System.out.println("an update that grows the coldest entry: a from 3 "
                + "bytes to 8");
        thrown = "nothing";
        try {
            second.put("a", "aaaaaaaa");
        } catch (RuntimeException e) {
            thrown = e.getClass().getSimpleName();
        }
        System.out.println("  put a, 8 bytes       threw " + thrown + "   keys "
                + second.keys() + "   weight " + second.audit().weight);
        System.out.println("                       told: " + heard);
        boolean selfEvicted = heard.contains("EVICTED a=aaa");
        System.out.println("  get a                " + second.get("a"));
        System.out.println("  the sheet: " + Invariants.check(second.audit()));

        System.out.println(twoExits && emptied && selfEvicted
                ? "VERDICT: PASS  one put, two exits; oversized emptied the "
                        + "cache; "
                        + "a growing update evicted itself"
                : "VERDICT: FAIL  the loop did not behave as the page says");
    }

    private static Cache<String, String> build(List<String> heard) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("c", "ccc");
        return cache;
    }
}
