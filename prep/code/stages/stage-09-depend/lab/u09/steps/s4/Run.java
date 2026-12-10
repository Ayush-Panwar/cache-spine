package lab.u09.steps.s4;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 4. clear and the victim loop check that an entry is still in the map
 * before they let it go. The two runs that broke in step 3 again, and then two
 * puts under a budget where the decision does not know that a victim takes its
 * dependents with it.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("price", 100);
        cache.put("tax", 18);
        cache.put("total", 118);
        cache.put("invoice", 118);
        cache.addDependency("total", "price");
        cache.addDependency("total", "tax");
        cache.addDependency("invoice", "total");
        cache.clear();
        Out.line("clear, on four entries with three edges");
        Out.line("  clear                 keys " + cache.keys()
                + "   weight " + cache.audit().weight + "   told " + heard.size()
                + " times: " + heard);
        boolean clearOk = heard.size() == 4 && cache.audit().weight == 0
                && Invariants.check(cache.audit()).isEmpty();

        Out.line("a budget of 10 bytes: price 3, total 3 (from price), "
                + "other 4");
        Cache<String, String> first = weighed(heard, "price", "total", "other");
        first.put("big", "bbbbb");
        Out.line("  put big, 5 bytes      keys " + first.keys()
                + "   weight " + first.audit().weight + "   told " + heard);
        boolean twoOk = heard.size() == 2
                && Invariants.check(first.audit()).isEmpty();

        Out.line("the same three, but other is colder than total: "
                + "coldest first is price, other, total");
        Cache<String, String> second = weighed(heard, "price", "other", "total");
        second.put("big", "bbbbb");
        Out.line("  put big, 5 bytes      keys " + second.keys()
                + "   weight " + second.audit().weight + "   told " + heard);
        int left = heard.size();
        Out.line("  5 bytes were needed; " + left + " entries left, "
                + (10 - (second.audit().weight - 5)) + " bytes");

        Out.line("price 3, total 3 (from price), other 4; total grows "
                + "to 6 bytes");
        Cache<String, String> third = weighed(heard, "price", "total", "other");
        String put = "returned";
        try {
            third.put("total", "tttttt");
        } catch (RuntimeException thrown) {
            put = "threw " + thrown.getClass().getSimpleName();
        }
        Out.line("  put total, 6 bytes    " + put + "   told " + heard);
        String keys;
        try {
            keys = third.keys().toString();
        } catch (RuntimeException thrown) {
            keys = "keys() threw " + thrown.getClass().getSimpleName();
        }
        Out.line("  " + keys + "   total reads as "
                + third.peek("total") + "   weight " + third.audit().weight);
        List<String> sheet = Invariants.check(third.audit());
        for (String line : sheet) Out.line("  the sheet: " + line);
        boolean selfGone = third.peek("total") == null;

        boolean shown = clearOk && twoOk && left == 3 && selfGone;
        Out.line(shown
                ? "VERDICT: PASS  clear told 4 once; a put needing 5 bytes freed "
                        + "10; a put of total evicted total"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    /** Three entries put in this order, coldest first; total depends on price. */
    static Cache<String, String> weighed(List<String> heard, String... order) {
        heard.clear();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();
        for (String key : order) {
            cache.put(key, key.equals("other") ? "oooo"
                    : key.substring(0, 1).repeat(3));
        }
        cache.addDependency("total", "price");
        return cache;
    }
}
