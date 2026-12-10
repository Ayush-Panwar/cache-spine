package lab.u10.steps.s1;

import lab.u10.steps.Out;
import java.util.ArrayList;
import java.util.List;

/** Step 1: unit nine's cache as it stands. The coldest entry has a dependent. */
public class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(3)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("base", 1);
        cache.put("derived", 2);
        cache.put("other", 3);
        cache.addDependency("derived", "base");
        cache.get("derived");
        Out.line("capacity 3, least recently used; derived is computed "
                + "from base");
        Out.line("  three puts, get derived   coldest first "
                + cache.keys());
        cache.put("new", 4);
        Out.line("  put new                   coldest first "
                + cache.keys());
        Out.line("  the listener heard        " + heard);
        long gone = heard.size();
        Out.line("  one slot was needed; " + gone + " entries left, and "
                + "the second was the most recently used entry in the cache");
        boolean shown = cache.keys().equals(List.of("other", "new"))
                && heard.equals(List.of("EVICTED base=1", "DEPENDENCY derived=2"));
        Out.line(shown
                ? "VERDICT: PASS  evicting base took derived with it: " + gone
                        + " exits for 1 slot"
                : "VERDICT: FAIL  the run did not show the cascade the page "
                        + "describes");
    }
}
