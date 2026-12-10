//@file 10
import java.util.ArrayList;
import java.util.List;
import services.Cache;
import services.CacheBuilder;

/**
 * Eviction that knows the graph: cascade, skip, and the victim that costs least to
 * lose.
 */
public class DepEvictMain {
    public static void main(String[] args) {
        System.out.println("cascade (the default): evicting an entry takes what "
                + "was computed from it");
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cascade = new CacheBuilder<String, Integer>()
                .capacity(3)
                .listener(event -> heard.add(event.toString()))
                .build();
        cascade.put("base", 1);
        cascade.put("derived", 2);
        cascade.put("other", 3);
        cascade.addDependency("derived", "base");
        cascade.put("new", 4);
        System.out.println("  put new, full         keys " + cascade.keys() + "   "
                + heard + "   one slot was needed, two came free");

        System.out.println("skip: an entry others are computed from is not a "
                + "victim");
        Cache<String, Integer> skip = new CacheBuilder<String, Integer>()
                .capacity(3).skipParents().build();
        skip.put("base", 1);
        skip.put("derived", 2);
        skip.put("other", 3);
        skip.addDependency("derived", "base");
        skip.put("new", 4);
        System.out.println("  put new, full         keys " + skip.keys()
                + "   base is the coldest and stays; derived left");

        System.out.println("skip, and nothing may leave: the put is refused and "
                + "changes nothing");
        Cache<String, String> stuck = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .skipParents()
                .build();
        stuck.put("parent", "ppppp");
        stuck.put("child", "ccccc");
        stuck.addDependency("child", "parent");
        stuck.put("child", "cccccccc");
        System.out.println("  child grows 5 -> 8    child = " + stuck.peek("child")
                + ", weight " + stuck.audit().weight + ", rejected "
                + stuck.stats().rejected + "   parent is protected, child is the "
                + "entry being written");

        System.out.println("least impact: the victim is the entry that costs least "
                + "to compute again");
        Cache<String, Integer> lru = new CacheBuilder<String, Integer>().capacity(3)
                .cost((key, value) -> value).build();
        Cache<String, Integer> least = new CacheBuilder<String, Integer>()
                .capacity(3).cost((key, value) -> value).leastImpact().build();
        for (Cache<String, Integer> cache : List.of(lru, least)) {
            cache.put("dear", 100);
            cache.put("mid", 10);
            cache.put("cheap", 1);
            cache.put("new", 5);
        }
        System.out.println("  LRU alone             keys " + lru.keys()
                + "   dear was the coldest");
        System.out.println("  least impact          keys " + least.keys()
                + "   cheap cost 1 to lose");

        System.out.println("impact counts what is computed from the entry");
        Cache<String, Integer> graph = new CacheBuilder<String, Integer>()
                .capacity(3).cost((key, value) -> value).leastImpact().build();
        graph.put("base", 1);
        graph.put("report", 50);
        graph.put("mid", 10);
        graph.addDependency("report", "base");
        graph.put("new", 5);
        System.out.println("  base costs 1, but report (50) is computed from it: "
                + "impact 51. keys " + graph.keys() + "   mid (10) left");

        System.out.println("equal impacts: the rule's own order decides");
        Cache<String, Integer> tie = new CacheBuilder<String, Integer>().capacity(2)
                .leastImpact().build();
        tie.put("a", 1);
        tie.put("b", 2);
        tie.get("a");
        tie.put("c", 3);
        System.out.println("  every cost is 1, a was used last: keys "
                + tie.keys());
    }
}
