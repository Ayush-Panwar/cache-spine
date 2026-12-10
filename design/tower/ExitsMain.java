//@file 5
import java.util.ArrayList;
import java.util.List;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Every entry that leaves goes through one method and is told once, with its cause.
 */
public class ExitsMain {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2)
                .clock(clock)
                .listener(event -> heard.add(event.toString()))
                .build();

        System.out.println("five ways to leave, one listener (capacity 2)");
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        show("put c into a full cache", heard);
        cache.put("b", "20");
        show("put b again", heard);
        cache.remove("b");
        show("remove b", heard);
        cache.put("t", "9", 5);
        clock.advance(5);
        cache.sweep(10);
        show("t expires, nobody reads it, sweep", heard);
        cache.clear();
        show("clear", heard);

        System.out.println("reads that are not a use");
        cache.put("a", "1");
        cache.put("b", "2");
        System.out.println("  peek a -> " + cache.peek("a") + ", containsKey z -> "
                + cache.containsKey("z") + ", keys " + cache.keys()
                + "   a is still the coldest");

        cache.get("a");
        cache.get("z");
        System.out.println("the counters");
        System.out.println("  " + cache.stats());
        System.out.println("  inserts = live + entries that left: "
                + cache.stats().inserts + " = " + cache.size() + " + "
                + cache.stats().left());

        System.out.println("a listener that calls the cache back");
        List<Cache<String, String>> self = new ArrayList<>();
        Cache<String, String> echo = new CacheBuilder<String, String>()
                .capacity(1)
                .listener(event -> heard.add(event + ", and the cache now has "
                        + self.get(0).size()))
                .build();
        self.add(echo);
        echo.put("a", "1");
        echo.put("b", "2");
        show("put b evicts a; the listener reads the size", heard);

        System.out.println("a listener that throws");
        Cache<String, String> rude = new CacheBuilder<String, String>()
                .capacity(1)
                .listener(event -> {
                    throw new IllegalStateException("listener failed");
                })
                .build();
        rude.put("a", "1");
        rude.put("b", "2");
        System.out.println("  the put returned, the cache has " + rude.keys()
                + ", failures counted: " + rude.stats().listenerFailures);
    }

    private static void show(String what, List<String> heard) {
        System.out.println("  " + what + ": " + heard);
        heard.clear();
    }
}
