import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.PriorityPolicy;

/**
 * The checks of the twenty-minute rep: "expired first, then the lowest priority,
 * then least recently used", as one more rule, strategies/PriorityPolicy, built
 * with a function from a key to its priority. Through CacheBuilder, put, get, peek,
 * keys, remove, pin, setPolicy and what the listener hears only.
 */
public class Absorb {
    private static final Map<String, Integer> PRIORITY =
            Map.of("low", 1, "low2", 1, "mid", 5, "high", 9, "high2", 9);
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
    }

    private static PriorityPolicy<String, String> rule() {
        return new PriorityPolicy<>(key -> PRIORITY.getOrDefault(key, 5));
    }

    private static Cache<String, String> cache(CacheBuilder<String, String> b,
            int capacity, List<String> heard) {
        return b.capacity(capacity).policy(Absorb::rule)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
    }

    public static void main(String[] args) {
        try {
            run();
        } catch (RuntimeException e) {
            failed++;
            System.out.println("FAIL  a check threw " + e);
        }
        System.out.println(failed == 0
                ? "VERDICT: PASS  " + passed + " of " + passed + " checks"
                : "VERDICT: FAIL  " + failed + " of " + (passed + failed)
                        + " checks failed");
    }

    private static void run() {
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = cache(new CacheBuilder<>(), 3, heard);
        cache.put("high", "1");
        cache.put("mid", "2");
        cache.put("low", "3");
        cache.get("low");
        check("1  keys() is the eviction order: lowest priority first",
                cache.keys().equals(List.of("low", "mid", "high")),
                cache.keys().toString());

        cache.put("high2", "4");
        check("2  the lowest priority leaves, though it was the last one used",
                heard.equals(List.of("EVICTED low")), heard.toString());

        heard.clear();
        cache = cache(new CacheBuilder<>(), 3, heard);
        cache.put("low", "1");
        cache.put("low2", "2");
        cache.put("high", "3");
        cache.get("low");
        cache.put("mid", "4");
        check("3  equal priorities: the least recently used of them leaves",
                heard.equals(List.of("EVICTED low2")), heard.toString());

        heard.clear();
        cache.put("low", "again");
        cache.put("high2", "5");
        check("4  written again, an entry stays in its priority",
                heard.equals(List.of("REPLACED low", "EVICTED low")),
                heard.toString());

        heard.clear();
        ManualClock clock = new ManualClock();
        cache = cache(new CacheBuilder<String, String>().clock(clock), 3, heard);
        cache.put("high", "1", 5);
        cache.put("mid", "2");
        cache.put("low", "3");
        clock.advance(5);
        cache.put("low2", "4");
        check("5  expired first: the expired entry leaves, whatever its priority,"
                + " and nobody is evicted",
                heard.equals(List.of("EXPIRED high"))
                        && cache.keys().equals(List.of("low", "low2", "mid")),
                heard + " " + cache.keys());

        heard.clear();
        cache.remove("low");
        cache.put("high", "5");
        cache.put("high2", "6");
        check("6  a removed entry is forgotten by the rule",
                heard.equals(List.of("REMOVED low", "EVICTED low2")),
                heard.toString());

        heard.clear();
        Cache<String, String> live = new CacheBuilder<String, String>().capacity(3)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        live.put("low", "1");
        live.put("mid", "2");
        live.put("high", "3");
        live.get("low");
        live.setPolicy(rule());
        live.put("high2", "4");
        check("7  setPolicy on a live cache: the new rule takes over the entries",
                heard.equals(List.of("EVICTED low")), heard.toString());

        heard.clear();
        cache = cache(new CacheBuilder<String, String>().pinning(), 3, heard);
        cache.put("low", "1");
        cache.put("mid", "2");
        cache.put("high", "3");
        cache.pin("low");
        cache.put("high2", "4");
        check("8  under pinning(): the lowest priority is pinned, the next "
                + "lowest leaves",
                heard.equals(List.of("EVICTED mid")), heard.toString());

        heard.clear();
        cache = cache(new CacheBuilder<String, String>()
                .weigher((key, value) -> value.length()), 6, heard);
        cache.put("low", "aa");
        cache.put("mid", "bb");
        cache.put("high", "cc");
        cache.put("high2", "dddd");
        check("9  a budget in bytes: victims are taken in the same order until "
                + "it fits",
                heard.equals(List.of("EVICTED low", "EVICTED mid")),
                heard.toString());
    }
}
