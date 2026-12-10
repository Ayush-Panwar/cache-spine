//@file 12
import java.util.ArrayList;
import java.util.List;
import services.Cache;
import services.CacheBuilder;
import strategies.PinningPolicy;
import strategies.TinyLfuPolicy;

/**
 * Wrappers on the rule: pinning, admission, the two together, and the same result
 * in either order.
 */
public class WrappersMain {
    public static void main(String[] args) {
        System.out.println("a pinned entry is never a victim");
        Cache<String, String> pinned = new CacheBuilder<String, String>()
                .capacity(2).pinning().build();
        pinned.put("a", "1");
        pinned.put("b", "2");
        pinned.pin("a");
        pinned.put("c", "3");
        System.out.println("  pin a, put c          keys " + pinned.keys()
                + "   a is the coldest and stays");
        pinned.pin("c");
        pinned.put("d", "4");
        System.out.println("  pin c too, put d      keys " + pinned.keys()
                + "   nothing may leave: refused, rejected = "
                + pinned.stats().rejected);
        pinned.unpin("a");
        pinned.put("d", "4");
        System.out.println("  unpin a, put d        keys " + pinned.keys());

        System.out.println("pinned bytes can make a budget impossible");
        Cache<String, String> bytes = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length()).pinning()
                .build();
        bytes.put("a", "aaaaaaaa");
        bytes.pin("a");
        bytes.put("b", "bbbbb");
        System.out.println("  a pinned at 8 of 10, put b of 5: keys " + bytes.keys()
                + ", weight " + bytes.audit().weight + ", rejected "
                + bytes.stats().rejected);

        System.out.println("admission: a new key must have been asked for more "
                + "than what it would push out");
        Cache<String, String> admit = new CacheBuilder<String, String>().capacity(2)
                .admission().build();
        admit.put("a", "1");
        admit.put("b", "2");
        for (int i = 0; i < 5; i++) {
            admit.get("a");
            admit.get("b");
        }
        admit.put("n", "9");
        System.out.println("  a and b read 5 times each, put n once      keys "
                + admit.keys() + "   n lost");
        for (int i = 0; i < 6; i++) admit.put("n", "9");
        System.out.println("  n put 6 more times                         keys "
                + admit.keys() + "   n has now been asked for more than a");

        System.out.println("room to spare: nobody leaves, so there is nothing to "
                + "beat");
        Cache<String, String> roomy = new CacheBuilder<String, String>().capacity(5)
                .admission().build();
        roomy.put("x", "1");
        System.out.println("  keys " + roomy.keys());

        System.out.println("one heavy newcomer against several small entries");
        Cache<String, String> heavy = new CacheBuilder<String, String>().capacity(6)
                .weigher((key, value) -> value.length()).admission().build();
        heavy.put("a", "aa");
        heavy.put("b", "bb");
        heavy.put("c", "cc");
        for (int i = 0; i < 3; i++) heavy.put("big", "xxxxxx");
        System.out.println("  big (6 bytes) asked for 3 times against a, b, c "
                + "asked once each: keys " + heavy.keys()
                + "   it must beat their sum, 3, not one of them");
        heavy.put("big", "xxxxxx");
        System.out.println("  a 4th time                                 keys "
                + heavy.keys());

        System.out.println("the two wrappers in both orders, one trace");
        List<String> results = new ArrayList<>();
        for (boolean pinOutside : new boolean[] {true, false}) {
            CacheBuilder<String, String> builder =
                    new CacheBuilder<String, String>().capacity(2);
            if (pinOutside) {
                builder.admission().pinning();
            } else {
                builder.pinning().admission();
            }
            Cache<String, String> cache = builder.build();
            cache.put("hot", "1");
            cache.put("cold", "2");
            for (int i = 0; i < 5; i++) cache.get("hot");
            cache.pin("cold");
            cache.put("n", "9");
            cache.put("n", "9");
            cache.put("n", "9");
            results.add((pinOutside ? "Pinning(TinyLfu(LRU))"
                    : "TinyLfu(Pinning(LRU))") + " keys " + cache.keys()
                    + " rejected " + cache.stats().rejected);
        }
        for (String result : results) System.out.println("  " + result);
        System.out.println("  the cache hands the contest the real victims, so the "
                + "order of the wrappers does not change the result");

        System.out.println("no wrapper: pin is refused, not ignored");
        try {
            new Cache<String, String>(2).pin("a");
        } catch (IllegalStateException refused) {
            System.out.println("  " + refused.getMessage());
        }
    }
}
