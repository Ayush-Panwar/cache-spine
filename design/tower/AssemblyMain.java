//@file 13
import java.util.ArrayList;
import java.util.List;
import models.ManualClock;
import repository.MapStore;
import services.Cache;
import services.CacheBuilder;
import services.CacheManager;
import services.CommandLoop;

/**
 * Everything on one cache, built by one builder; a manager of named caches; a
 * command line in front.
 */
public class AssemblyMain {
    public static void main(String[] args) {
        System.out.println("one cache, every concern on");
        ManualClock clock = new ManualClock();
        MapStore<String, String> store = new MapStore<>();
        store.write("cfg", "cfg");
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(12)
                .policy("LFU")
                .clock(clock)
                .expireAfterWrite(100)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .store(store)
                .writeBehind(2)
                .rememberAbsent(5)
                .skipParents()
                .admission()
                .pinning()
                .build();
        cache.put("a", "aaaa");
        cache.put("b", "bbbb");
        System.out.println("  put a, put b              keys " + cache.keys()
                + "  weight " + cache.audit().weight + "  store " + store.rows());
        System.out.println("  get cfg -> " + cache.get("cfg")
                + "            read through the store on the miss");
        System.out.println("  get none -> " + cache.get("none") + ", again -> "
                + cache.get("none") + "   store reads: " + store.reads.get()
                + " (the absence is remembered, and weighs 1)");
        cache.pin("a");
        cache.addDependency("b", "a");
        System.out.println("  pin a; b depends on a     keys " + cache.keys()
                + "  weight " + cache.audit().weight + " of 12");
        cache.put("c", "cccc");
        System.out.println("  put c (4 bytes)           keys " + cache.keys()
                + "  rejected " + cache.stats().rejected
                + "   a is pinned, so b would leave; c has not been asked for more "
                + "than b");
        cache.put("c", "cccc");
        System.out.println("  put c again               keys " + cache.keys()
                + "  weight " + cache.audit().weight + "   now it has");
        clock.advance(100);
        System.out.println("  100 ticks later           swept " + cache.sweep(100)
                + ", keys " + cache.keys());
        cache.flush();
        System.out.println("  heard: " + heard);
        System.out.println("  store: " + store.rows());

        System.out.println("configurations that mean nothing are refused before a "
                + "cache exists");
        refuse("write-behind, no store", new CacheBuilder<String, String>()
                .capacity(2).writeBehind(3));
        refuse("recompute, no loader", new CacheBuilder<String, String>()
                .capacity(2).recomputeDependents());
        refuse("pinning, no capacity", new CacheBuilder<String, String>()
                .pinning());

        System.out.println("named caches from one manager");
        CacheManager manager = new CacheManager();
        Cache<String, String> users = manager.cache("users",
                () -> new CacheBuilder<String, String>().capacity(2));
        Cache<String, String> again = manager.cache("users",
                () -> new CacheBuilder<String, String>().capacity(99));
        manager.cache("sessions", () -> new CacheBuilder<String, String>()
                .capacity(5).policy("FIFO"));
        System.out.println("  names " + manager.names()
                + ", the second request for users got the same cache: "
                + (users == again));

        System.out.println("a command line in front");
        CommandLoop loop = new CommandLoop(new CacheBuilder<String, String>()
                .capacity(2).build());
        for (String line : new String[] {"SET a 1", "SET b 2", "GET a", "SET c 3",
                "GET b", "KEYS", "DEL a", "DEL a", "GET", "FLY "
                + "away", "CLEAR", "KEYS"}) {
            System.out.printf("  %-10s %s%n", line, loop.run(line));
        }
    }

    private static void refuse(String what, CacheBuilder<String, String> builder) {
        try {
            builder.build();
            System.out.println("  " + what + ": built (it should not have been)");
        } catch (IllegalStateException refused) {
            System.out.println("  " + what + ": " + refused.getMessage());
        }
    }
}
