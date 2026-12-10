import java.util.ArrayList;
import java.util.List;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.FifoPolicy;

/**
 * The checks of the ten-minute rep: pin(key) and unpin(key) on stage ten's cache, a
 * second protection beside the parent guard. Through pin, unpin, CacheBuilder, put,
 * get, peek, keys, remove, addDependency, setPolicy and stats only.
 */
public class Absorb {
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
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

    private static Cache<String, Integer> three(CacheBuilder<String, Integer> b,
            List<String> heard) {
        Cache<String, Integer> cache = b.capacity(3)
                .listener(event -> heard.add(event.toString())).build();
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        return cache;
    }

    private static void run() {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = three(new CacheBuilder<>(), heard);
        check("1  pin says whether the key was there",
                cache.pin("a") && !cache.pin("nobody"), "");

        cache.put("d", 4);
        check("2  the coldest entry is pinned: the next coldest leaves",
                heard.equals(List.of("EVICTED b=2")) && cache.peek("a") != null,
                heard.toString());

        heard.clear();
        cache.unpin("a");
        cache.put("e", 5);
        check("3  unpinned, it is a victim again",
                heard.equals(List.of("EVICTED a=1")), heard.toString());

        heard = new ArrayList<>();
        cache = three(new CacheBuilder<>(), heard);
        cache.pin("a");
        cache.pin("b");
        cache.pin("c");
        cache.put("d", 4);
        check("4  every entry pinned: the put is refused and changes nothing",
                cache.keys().equals(List.of("a", "b", "c"))
                        && cache.stats().rejected == 1 && heard.isEmpty()
                        && cache.peek("d") == null,
                cache.keys() + " rejected " + cache.stats().rejected + " heard "
                        + heard);

        cache.put("a", 10);
        check("5  a pinned entry can still be written, and stays pinned",
                Integer.valueOf(10).equals(cache.peek("a"))
                        && cache.stats().rejected == 1, "" + cache.peek("a"));

        heard.clear();
        cache.remove("b");
        cache.put("d", 4);
        cache.put("e", 5);
        check("6  a pinned entry can be removed; the others stay protected",
                heard.equals(List.of("REPLACED a=1", "REMOVED b=2",
                        "EVICTED d=4")) || heard.equals(List.of("REMOVED b=2",
                        "EVICTED d=4")), heard.toString());

        heard = new ArrayList<>();
        cache = new CacheBuilder<String, Integer>().capacity(3)
                .listener(heard2(heard)).build();
        cache.put("base", 1);
        cache.put("derived", 2);
        cache.put("other", 3);
        cache.addDependency("derived", "base");
        cache.pin("derived");
        cache.put("new", 4);
        check("7  a pinned dependent: the entry it is computed from stays too",
                heard.equals(List.of("EVICTED other=3")), heard.toString());

        heard = new ArrayList<>();
        cache = new CacheBuilder<String, Integer>().capacity(3).skipParents()
                .listener(heard2(heard)).build();
        cache.put("base", 1);
        cache.put("pinned", 2);
        cache.put("derived", 3);
        cache.addDependency("derived", "base");
        cache.pin("pinned");
        cache.put("new", 4);
        check("8  both protections at once: the parent and the pinned key stay",
                heard.equals(List.of("EVICTED derived=3")), heard.toString());

        heard = new ArrayList<>();
        cache = three(new CacheBuilder<>(), heard);
        cache.pin("a");
        cache.setPolicy(new FifoPolicy<>());
        cache.put("d", 4);
        check("9  a pin outlives setPolicy",
                cache.peek("a") != null && heard.equals(List.of("EVICTED b=2")),
                heard.toString());

        ManualClock clock = new ManualClock();
        heard = new ArrayList<>();
        cache = new CacheBuilder<String, Integer>().capacity(3).clock(clock)
                .listener(heard2(heard)).build();
        cache.put("a", 1, 5);
        cache.pin("a");
        clock.advance(5);
        check("10 a pinned entry still expires",
                cache.get("a") == null && heard.equals(List.of("EXPIRED a=1")),
                heard.toString());
    }

    private static strategies.RemovalListener<String, Integer> heard2(
            List<String> heard) {
        return event -> heard.add(event.toString());
    }
}
