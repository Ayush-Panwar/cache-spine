import java.util.ArrayList;
import java.util.List;
import services.Cache;
import services.CacheBuilder;
import strategies.FifoPolicy;

/**
 * The checks of the rebuild: eviction that knows the graph, through CacheBuilder
 * (skipParents, leastImpact, cost, capacity, weigher, listener), put, get, peek,
 * keys, remove, addDependency, setPolicy and stats only. Each check builds its own
 * cache. Nothing here reads how the rule was wrapped.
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

    private static Cache<String, Integer> family(CacheBuilder<String, Integer> b,
            List<String> heard) {
        Cache<String, Integer> cache = b.capacity(3)
                .listener(event -> heard.add(event.toString())).build();
        cache.put("base", 1);
        cache.put("derived", 2);
        cache.put("other", 3);
        cache.addDependency("derived", "base");
        cache.get("derived");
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
        Cache<String, Integer> cache = family(new CacheBuilder<>(), heard);
        cache.put("new", 4);
        check("1  no option: evicting a parent still takes its dependent",
                heard.equals(List.of("EVICTED base=1", "DEPENDENCY derived=2")),
                heard.toString());

        heard = new ArrayList<>();
        cache = family(new CacheBuilder<String, Integer>().skipParents(), heard);
        cache.put("new", 4);
        check("2  skipParents: the coldest entry is a parent and stays",
                heard.equals(List.of("EVICTED other=3"))
                        && cache.peek("base") != null, heard.toString());

        cache.remove("derived");
        heard.clear();
        cache.put("newer", 5);
        cache.put("newest", 6);
        check("3 skipParents: with its dependent gone, it is a victim again",
                heard.equals(List.of("EVICTED base=1")), heard.toString());

        List<String> told = new ArrayList<>();
        Cache<String, String> full = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length())
                .skipParents().listener(event -> told.add(event.toString()))
                .build();
        full.put("parent", "pppppppp");
        full.put("child", "cc");
        full.addDependency("child", "parent");
        full.put("big", "xxxxx");
        check("4  nobody may leave: the put is refused and changes nothing",
                full.keys().equals(List.of("parent", "child"))
                        && full.stats().rejected == 1 && told.isEmpty()
                        && full.peek("big") == null,
                full.keys() + " rejected " + full.stats().rejected + " heard "
                        + told);

        full.put("child", "cccc");
        check("5  the only entry that could leave is the one being written",
                "cc".equals(full.peek("child")) && full.stats().rejected == 2
                        && told.isEmpty(),
                full.peek("child") + " rejected " + full.stats().rejected);

        heard = new ArrayList<>();
        cache = family(new CacheBuilder<String, Integer>().skipParents(), heard);
        cache.setPolicy(new FifoPolicy<>());
        cache.put("new", 4);
        check("6  skipParents outlives setPolicy",
                cache.peek("base") != null && heard.size() == 1,
                heard.toString());

        Cache<String, Integer> least = new CacheBuilder<String, Integer>()
                .capacity(3).cost((key, value) -> value).leastImpact().build();
        least.put("dear", 100);
        least.put("mid", 10);
        least.put("cheap", 1);
        least.put("new", 5);
        check("7  leastImpact: the entry that costs least to compute again "
                + "leaves", least.peek("cheap") == null
                && least.peek("dear") != null && least.size() == 3,
                least.keys().toString());

        least.put("new", 500);
        least.put("x", 20);
        check("8  an update takes the new cost",
                least.peek("new") != null && least.peek("mid") == null,
                least.keys().toString());

        List<String> lost = new ArrayList<>();
        Cache<String, Integer> graph = new CacheBuilder<String, Integer>()
                .capacity(3).cost((key, value) -> value).leastImpact()
                .listener(event -> lost.add(event.toString())).build();
        graph.put("base", 1);
        graph.put("report", 50);
        graph.put("mid", 10);
        graph.addDependency("report", "base");
        graph.put("new", 5);
        check("9  impact counts what is computed from the entry",
                lost.equals(List.of("EVICTED mid=10")), lost.toString());

        Cache<String, Integer> tie = new CacheBuilder<String, Integer>()
                .capacity(2).leastImpact().build();
        tie.put("a", 1);
        tie.put("b", 2);
        tie.get("a");
        tie.put("c", 3);
        check("10 equal impacts: the rule's own order decides",
                tie.keys().equals(List.of("a", "c")), tie.keys().toString());

        List<String> both = new ArrayList<>();
        Cache<String, Integer> two = new CacheBuilder<String, Integer>()
                .capacity(3).cost((key, value) -> value).leastImpact()
                .skipParents().listener(event -> both.add(event.toString()))
                .build();
        two.put("base", 1);
        two.put("leaf", 2);
        two.put("mid", 10);
        two.addDependency("leaf", "base");
        two.put("new", 5);
        check("11 both options: least impact among those that may leave",
                both.equals(List.of("EVICTED leaf=2")), both.toString());

        heard = new ArrayList<>();
        cache = family(new CacheBuilder<String, Integer>().skipParents(), heard);
        cache.remove("base");
        check("12 protection is from eviction only: remove still cascades",
                heard.equals(List.of("REMOVED base=1", "DEPENDENCY derived=2")),
                heard.toString());

        Cache<String, Integer> plain = new Cache<>(2);
        plain.put("a", 1);
        plain.put("b", 2);
        plain.get("a");
        plain.put("c", 3);
        check("13 with no option the cache is unit nine's",
                plain.keys().equals(List.of("a", "c")), plain.keys().toString());
    }
}
