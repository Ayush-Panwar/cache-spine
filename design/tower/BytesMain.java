//@file 6
import java.util.ArrayList;
import java.util.List;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * The capacity as a budget in bytes: a put first decides whether it can fit, and
 * only then changes anything.
 */
public class BytesMain {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .clock(clock)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();

        System.out.println("a budget of 10 bytes; an entry weighs the length of "
                + "its value");
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("c", "ccc");
        System.out.println("  three entries of 3    keys " + cache.keys()
                + "  weight " + cache.audit().weight);

        cache.put("d", "ddddd");
        System.out.println("  put d, 5 bytes        keys " + cache.keys()
                + "  weight " + cache.audit().weight + "   one put, two exits: "
                + heard);
        heard.clear();

        System.out.println("a value heavier than the whole budget");
        cache.put("big", "xxxxxxxxxxx");
        System.out.println("  put big, 11 bytes     keys " + cache.keys()
                + "  weight " + cache.audit().weight
                + "   refused, nothing changed; rejected = "
                + cache.stats().rejected + ", told: " + heard);

        System.out.println("an update that grows");
        cache.put("c", "cccccccc");
        System.out.println("  c from 3 to 8 bytes   keys " + cache.keys()
                + "  weight " + cache.audit().weight + "   " + heard);
        heard.clear();

        System.out.println("the expired give their bytes back before any live "
                + "entry is evicted");
        cache.put("t", "tt", 5);
        clock.advance(5);
        cache.put("e", "ee");
        System.out.println("  t expired, put e      keys " + cache.keys()
                + "  weight " + cache.audit().weight + "   " + heard);

        System.out.println("no weigher: every entry weighs 1 and the capacity is a "
                + "count");
        Cache<String, String> plain = new Cache<>(2);
        plain.put("a", "a long value");
        plain.put("b", "another long value");
        plain.put("c", "c");
        System.out.println("  keys " + plain.keys() + "  weight "
                + plain.audit().weight);
    }
}
