package lab.u06.steps.s4;

import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import lab.u06.steps.Withholds;

/**
 * Step 4. Two guards: a value heavier than the budget is refused before anything
 * leaves, and the loop never picks the entry being written. The two failures of
 * step 3 are run again. Then a put that only finds out half way that it cannot
 * fit: the rule keeps one entry back, so the loop runs out of victims after it
 * has already evicted two.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = build(heard, new Withholds<>());
        System.out.println("budget 10, a, b, c of 3 bytes: weight "
                + cache.audit().weight);
        System.out.println("a value heavier than the whole budget");
        cache.put("big", "xxxxxxxxxxx");
        System.out.println("  put big, 11 bytes    keys " + cache.keys()
                + "   weight " + cache.audit().weight + "   rejected "
                + cache.stats().rejected + "   told: " + heard);
        boolean refused = cache.size() == 3 && heard.isEmpty()
                && cache.stats().rejected == 1;

        System.out.println("an update that grows the coldest entry: a from 3 "
                + "bytes to 8");
        cache.put("a", "aaaaaaaa");
        System.out.println("  put a, 8 bytes       keys " + cache.keys()
                + "   weight " + cache.audit().weight);
        System.out.println("                       told: " + heard);
        System.out.println("  get a                " + cache.get("a"));
        System.out.println("  the sheet: " + Invariants.check(cache.audit()));
        boolean grew = "aaaaaaaa".equals(cache.peek("a"))
                && Invariants.check(cache.audit()).isEmpty();

        heard.clear();
        Cache<String, String> held = build(heard, new Withholds<>("c"));
        System.out.println("a rule that will not give up c; put d, 8 bytes");
        String before = holds(held) + " weight " + held.audit().weight;
        held.put("d", "dddddddd");
        String after = holds(held) + " weight " + held.audit().weight;
        System.out.println("  before               holds " + before);
        System.out.println("  after                holds " + after
                + "   rejected " + held.stats().rejected);
        System.out.println("                       told: " + heard);
        System.out.println("  get d                " + held.get("d"));
        boolean halfDone = held.stats().rejected == 1 && heard.size() == 2
                && held.get("d") == null;

        System.out.println(refused && grew && halfDone
                ? "VERDICT: PASS  both guards hold; but a put refused half "
                        + "way had already evicted " + heard.size() + " entries"
                : "VERDICT: FAIL  step 4 did not behave as the page says");
    }

    private static List<String> holds(Cache<String, String> cache) {
        return Withholds.held(cache::peek, "a", "b", "c", "d");
    }

    private static Cache<String, String> build(List<String> heard,
            Withholds<String, String> rule) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .policy(() -> rule)
                .build();
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("c", "ccc");
        return cache;
    }
}
