package lab.u09.steps.s3;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 3. The one way out forgets the entry's edges and takes its dependents
 * with it. The two runs of step 2 again, and then the two loops of the cache
 * that call exit on a list they made earlier: clear, and a put that needs two
 * victims.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = family(heard);
        cache.put("price", 200);
        Out.line("a value changes");
        Out.line("  put price=200         keys " + cache.keys() + "   "
                + heard);
        List<String> afterPut = Invariants.check(cache.audit());
        Out.line("  the graph holds " + cache.audit().parents
                + "   the sheet: " + afterPut);

        heard.clear();
        Cache<String, Integer> second = family(heard);
        second.remove("tax");
        Out.line("an entry is removed");
        Out.line("  remove tax            keys " + second.keys() + "   "
                + heard);
        List<String> afterRemove = Invariants.check(second.audit());
        Out.line("  the graph holds " + second.audit().parents
                + "   the sheet: " + afterRemove);
        boolean cascades = afterPut.isEmpty() && afterRemove.isEmpty()
                && second.keys().equals(List.of("price"));

        heard.clear();
        Cache<String, Integer> third = family(heard);
        Out.line("clear, on the same four entries");
        String cleared = "returned";
        try {
            third.clear();
        } catch (RuntimeException thrown) {
            cleared = "threw " + thrown.getClass().getSimpleName();
        }
        Out.line("  clear                 " + cleared + "   keys "
                + third.keys() + "   weight " + third.audit().weight);
        Out.line("  told " + heard.size() + " times for 4 entries: "
                + heard);
        long toldTotal = heard.stream().filter(e -> e.contains("total=")).count();

        heard.clear();
        Cache<String, String> weighed = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();
        weighed.put("price", "ppp");
        weighed.put("total", "ttt");
        weighed.put("other", "oooo");
        weighed.addDependency("total", "price");
        Out.line("a budget of 10 bytes: price 3, total 3 (from price), "
                + "other 4; put big, 5 bytes");
        String put = "returned";
        try {
            weighed.put("big", "bbbbb");
        } catch (RuntimeException thrown) {
            put = "threw " + thrown.getClass().getSimpleName();
        }
        Out.line("  put big               " + put + "   keys "
                + weighed.keys() + "   weight " + weighed.audit().weight);
        Out.line("  told " + heard);
        long toldTwice = heard.stream().filter(e -> e.contains("total=")).count();

        boolean shown = cascades && (toldTotal > 1 || !cleared.equals("returned"))
                && (toldTwice > 1 || !put.equals("returned"));
        Out.line(shown
                ? "VERDICT: PASS  an exit takes its dependents; clear and a put "
                        + "each met an entry already gone"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    static Cache<String, Integer> family(List<String> heard) {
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
        return cache;
    }
}
