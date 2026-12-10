//@file 3
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Entries that expire, on the same cache: the lazy check on a read, the heap on a
 * write, the sweep by a call.
 */
public class ExpiryMain {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(3)
                .clock(clock).build();

        System.out.println("a time to live per entry (capacity 3, the clock moved "
                + "by hand)");
        cache.put("a", "1", 10);
        cache.put("b", "2", 30);
        cache.put("c", "3");
        clock.advance(10);
        System.out.println("  tick 10: get a -> " + cache.get("a")
                + "   expired entries are never returned");
        System.out.println("  tick 10: get b -> " + cache.get("b") + ", get c -> "
                + cache.get("c"));

        System.out.println("an expired entry leaves before any live one");
        cache.put("d", "4", 5);
        clock.advance(5);
        cache.put("e", "5");
        System.out.println("  tick 15: d expired, put e   keys " + cache.keys()
                + "   d left, not the coldest live entry");

        System.out.println("the sweep clears what nobody reads");
        clock.advance(20);
        System.out.println("  tick 35: size before the sweep " + cache.size()
                + ", swept " + cache.sweep(10) + ", size after " + cache.size());

        System.out.println("an update moves the deadline");
        cache.put("x", "1", 10);
        clock.advance(8);
        cache.put("x", "2", 10);
        clock.advance(8);
        System.out.println("  put x at 35 and again at 43, both for 10: at 51 get "
                + "x -> " + cache.get("x"));

        System.out.println("a deadline that counts from the last use");
        ManualClock clock2 = new ManualClock();
        Cache<String, String> sliding = new CacheBuilder<String, String>()
                .capacity(3).clock(clock2).expireAfterAccess(10).build();
        sliding.put("s", "1");
        clock2.advance(8);
        System.out.println("  tick 8:  get s -> " + sliding.get("s")
                + "   the read starts the 10 ticks again");
        clock2.advance(8);
        System.out.println("  tick 16: get s -> " + sliding.get("s"));
        clock2.advance(10);
        System.out.println("  tick 26: get s -> " + sliding.get("s"));

        System.out.println("no time to live given: the entry never expires");
        Cache<String, String> plain = new CacheBuilder<String, String>().capacity(2)
                .clock(clock2).build();
        plain.put("p", "1");
        clock2.advance(1_000_000);
        System.out.println("  a million ticks later: get p -> " + plain.get("p"));
    }
}
