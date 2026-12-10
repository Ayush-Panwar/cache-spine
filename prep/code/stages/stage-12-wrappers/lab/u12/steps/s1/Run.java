package lab.u12.steps.s1;

import lab.u12.steps.Out;
import java.util.ArrayList;
import java.util.List;

/**
 * Step 1: the cache of unit eleven as it stands, asked for two things it cannot do.
 * "Never evict this key", and "a key asked for once must not push out a key asked
 * for often".
 */
public class Run {
    public static void main(String[] args) {
        Out.line("\"never evict config\": capacity 2, least recently used");
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(2)
                .listener(event -> heard.add(event.toString())).build();
        cache.put("config", "1");
        cache.put("a", "2");
        cache.put("b", "3");
        Out.line("  put config, put a, put b      coldest first " + cache.keys()
                + "   heard " + heard);
        boolean lost = heard.equals(List.of("EVICTED config=1"));

        Out.line("two keys asked for often, then two keys asked for once");
        Cache<String, String> hot = new CacheBuilder<String, String>().capacity(2)
                .build();
        hot.put("a", "1");
        hot.put("b", "2");
        for (int i = 0; i < 5; i++) {
            hot.get("a");
            hot.get("b");
        }
        Out.line("  put a, put b, read each 5 times   coldest first " + hot.keys()
                + "   hits " + hot.stats().hits);
        hot.put("n1", "9");
        hot.put("n2", "9");
        Out.line("  put n1, put n2, once each         coldest first " + hot.keys());
        long before = hot.stats().misses;
        hot.get("a");
        hot.get("b");
        long misses = hot.stats().misses - before;
        Out.line("  get a, get b                      misses " + misses
                + " of 2");
        boolean flushed = hot.keys().equals(List.of("n1", "n2")) && misses == 2;

        Out.line(lost && flushed
                ? "VERDICT: PASS  config was evicted; 2 keys asked for once pushed "
                        + "out 2 keys read 5 times each"
                : "VERDICT: FAIL  config lost " + lost + ", hot keys flushed "
                        + flushed);
    }
}
