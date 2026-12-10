import java.util.ArrayList;
import java.util.List;
import models.ManualClock;
import models.Node;
import services.Cache;
import services.CacheBuilder;
import strategies.EvictionPolicy;
import strategies.FifoPolicy;
import strategies.PolicyWrapper;

/**
 * The checks of the rebuild: pinning and admission as wrappers on the rule, through
 * CacheBuilder (pinning, admission, wrap, capacity, weigher, clock, listener), pin,
 * unpin, put, get, peek, keys, remove, setPolicy and stats only. Each check builds
 * its own cache. Nothing here reads how the counts are kept.
 */
public class Grade {
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
    }

    /** Capacity 2, a and b, each read `reads` times. */
    private static Cache<String, String> warm(CacheBuilder<String, String> b,
            int reads, List<String> heard) {
        Cache<String, String> cache = b.capacity(2)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        cache.put("a", "1");
        cache.put("b", "2");
        for (int i = 0; i < reads; i++) {
            cache.get("a");
            cache.get("b");
        }
        return cache;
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
        Cache<String, String> cache = warm(
                new CacheBuilder<String, String>().pinning(), 0, heard);
        check("1  pin says whether the key was there",
                cache.pin("a") && !cache.pin("nobody"), "");

        cache.put("c", "3");
        check("2  the coldest entry is pinned: the next coldest leaves",
                heard.equals(List.of("EVICTED b")) && cache.peek("a") != null,
                heard.toString());

        heard.clear();
        cache.pin("c");
        cache.put("d", "4");
        check("3  every entry pinned: the put is refused and changes nothing",
                cache.keys().equals(List.of("a", "c"))
                        && cache.stats().rejected == 1 && heard.isEmpty()
                        && cache.peek("d") == null,
                cache.keys() + " rejected " + cache.stats().rejected + " heard "
                        + heard);

        cache.unpin("a");
        cache.put("d", "4");
        check("4  unpinned, it is a victim again",
                heard.equals(List.of("EVICTED a")), heard.toString());

        boolean threw = false;
        try {
            new CacheBuilder<String, String>().capacity(2).build().pin("a");
        } catch (IllegalStateException refused) {
            threw = true;
        }
        check("5  built without pinning(): pin throws IllegalStateException",
                threw, "no exception");

        heard = new ArrayList<>();
        cache = warm(new CacheBuilder<String, String>().pinning(), 0, heard);
        cache.pin("a");
        cache.setPolicy(new FifoPolicy<>());
        cache.put("c", "3");
        check("6  the pin outlives setPolicy",
                cache.peek("a") != null && heard.equals(List.of("EVICTED b")),
                heard.toString());

        Cache<String, String> bytes = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length()).pinning()
                .build();
        bytes.put("a", "aaaaaaaa");
        bytes.pin("a");
        bytes.put("b", "bbbbb");
        check("7  pinned bytes make a put impossible: refused, nothing changed",
                bytes.keys().equals(List.of("a")) && bytes.stats().rejected == 1,
                bytes.keys() + " rejected " + bytes.stats().rejected);

        ManualClock clock = new ManualClock();
        Cache<String, String> timed = new CacheBuilder<String, String>()
                .capacity(2).clock(clock).pinning().build();
        timed.put("t", "1", 5);
        timed.pin("t");
        clock.advance(5);
        boolean expired = timed.get("t") == null;
        timed.put("r", "2");
        timed.pin("r");
        check("8  a pinned entry still expires and can be removed",
                expired && "2".equals(timed.remove("r")) && timed.size() == 0,
                "expired " + expired + ", size " + timed.size());

        heard = new ArrayList<>();
        cache = warm(new CacheBuilder<String, String>().admission(), 5, heard);
        cache.put("n", "9");
        check("9  admission: a key asked for once loses to keys read 5 times",
                cache.keys().equals(List.of("a", "b"))
                        && cache.stats().rejected == 1 && heard.isEmpty(),
                cache.keys() + " rejected " + cache.stats().rejected + " heard "
                        + heard);

        int asks = 1;
        while (cache.peek("n") == null && asks < 20) {
            cache.put("n", "9");
            asks++;
        }
        check("10 it gets in when it has been asked for more than its victim",
                asks == 7 && heard.equals(List.of("EVICTED a")),
                "admitted at ask " + asks + ", heard " + heard);

        Cache<String, String> roomy = new CacheBuilder<String, String>()
                .capacity(5).admission().build();
        roomy.put("x", "1");
        roomy.put("x", "2");
        check("11 nobody leaves, or the key is held already: no contest",
                "2".equals(roomy.peek("x")) && roomy.stats().rejected == 0,
                roomy.peek("x") + " rejected " + roomy.stats().rejected);

        Cache<String, String> heavy = new CacheBuilder<String, String>()
                .capacity(6).weigher((key, value) -> value.length()).admission()
                .build();
        heavy.put("a", "aa");
        heavy.put("b", "bb");
        heavy.put("c", "cc");
        int heavyAsks = 0;
        while (heavy.peek("big") == null && heavyAsks < 20) {
            heavy.put("big", "xxxxxx");
            heavyAsks++;
        }
        check("12 a heavy key must beat the sum of everything it pushes out",
                heavyAsks == 4, "admitted at ask " + heavyAsks);

        ManualClock ticks = new ManualClock();
        Cache<String, String> old = new CacheBuilder<String, String>().capacity(2)
                .clock(ticks).admission().build();
        old.put("a", "1", 10);
        old.put("b", "2", 10);
        for (int i = 0; i < 5; i++) {
            old.get("a");
            old.get("b");
        }
        ticks.advance(10);
        old.put("n", "9");
        check("13 expired entries are not victims: no contest",
                old.keys().equals(List.of("n")) && old.stats().rejected == 0,
                old.keys() + " rejected " + old.stats().rejected);

        List<String> results = new ArrayList<>();
        for (boolean pinOutside : new boolean[] {true, false}) {
            CacheBuilder<String, String> builder =
                    new CacheBuilder<String, String>().capacity(2);
            if (pinOutside) builder.admission().pinning();
            else builder.pinning().admission();
            Cache<String, String> both = builder.build();
            both.put("hot", "1");
            both.put("cold", "2");
            for (int i = 0; i < 5; i++) both.get("hot");
            both.pin("cold");
            for (int i = 0; i < 3; i++) both.put("n", "9");
            results.add(both.keys() + " rejected " + both.stats().rejected);
        }
        check("14 both orders of the two wrappers: the pinned key is not the "
                + "victim that is contested",
                results.get(0).equals("[cold, hot] rejected 3")
                        && results.get(1).equals(results.get(0)),
                results.toString());

        heard = new ArrayList<>();
        Cache<String, String> own = new CacheBuilder<String, String>().capacity(2)
                .wrap(Grade::closed)
                .listener(event -> { }).build();
        own.put("a", "1");
        own.put("b", "2");
        own.put("c", "3");
        own.setPolicy(new FifoPolicy<>());
        own.put("d", "4");
        check("15 wrap(fn): the caller's own wrapper is asked, and outlives "
                + "setPolicy",
                own.keys().equals(List.of("a", "b"))
                        && own.stats().rejected == 2,
                own.keys() + " rejected " + own.stats().rejected);

        heard = new ArrayList<>();
        cache = warm(new CacheBuilder<String, String>(), 5, heard);
        cache.put("n", "9");
        check("16 with no option the cache is unit eleven's",
                cache.keys().equals(List.of("b", "n"))
                        && cache.stats().rejected == 0,
                cache.keys() + " rejected " + cache.stats().rejected);
    }

    /** A caller's wrapper: once the cache is full, no new key gets in. */
    private static EvictionPolicy<String, String> closed(
            EvictionPolicy<String, String> rule) {
        return new PolicyWrapper<String, String>(rule) {
            @Override
            public boolean admit(String key, List<Node<String, String>> victims) {
                return victims.isEmpty();
            }
        };
    }
}
