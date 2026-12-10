package lab.u03.drivers;

import java.util.List;
import java.util.TreeSet;
import lab.u03.steps.Peek;
import lab.u03.steps.Spy;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.LfuPolicy;
import strategies.Policies;

/**
 * Forces, on the finished cache, each meeting of expiry with a concern that was
 * already there: every eviction rule, LFU's use count, and the heap's own pairs
 * when a deadline moves.
 */
public final class Interactions {
    private static final String[] RULES = {"LRU", "LFU", "FIFO", "CLOCK"};

    public static void main(String[] args) {
        boolean right = true;

        System.out.println("1. an expired entry is read");
        System.out.println("   capacity 3: put a for 5, put b, put c, get a, get a; 5 "
                + "ticks pass; get a; put d");
        for (String rule : RULES) {
            ManualClock clock = new ManualClock();
            Spy<String, String> spy = new Spy<>(Policies.byName(rule));
            Cache<String, String> cache = new CacheBuilder<String, String>()
                    .capacity(3).clock(clock).policy(() -> spy).build();
            cache.put("a", "1", 5);
            cache.put("b", "2");
            cache.put("c", "3");
            cache.get("a");
            cache.get("a");
            clock.advance(5);
            spy.sinceLast();
            String got = cache.get("a");
            String onRead = spy.sinceLast();
            cache.put("d", "4");
            String onPut = spy.sinceLast();
            System.out.println("  " + pad(rule) + "get a -> " + got
                    + ", rule heard " + onRead + "; put d, rule heard " + onPut
                    + "; held " + new TreeSet<>(cache.audit().index));
            right &= got == null && onRead.equals("onRemove(a)")
                    && onPut.equals("onInsert(d)");
        }

        System.out.println("2. an expired entry nobody reads, in a full cache");
        System.out.println("   put a, put b for 5, put c, get b; 5 ticks pass; put d");
        for (String rule : RULES) {
            ManualClock clock = new ManualClock();
            Spy<String, String> spy = new Spy<>(Policies.byName(rule));
            Cache<String, String> cache = new CacheBuilder<String, String>()
                    .capacity(3).clock(clock).policy(() -> spy).build();
            cache.put("a", "1");
            cache.put("b", "2", 5);
            cache.put("c", "3");
            cache.get("b");
            clock.advance(5);
            spy.sinceLast();
            cache.put("d", "4");
            String onPut = spy.sinceLast();
            System.out.println("  " + pad(rule) + "put d, rule heard " + onPut
                    + "; held " + new TreeSet<>(cache.audit().index));
            right &= onPut.equals("onRemove(b), onInsert(d)");
        }

        System.out.println("3. LFU's count");
        System.out.println("   put a for 5, read it 4 times; put b, get b; 5 ticks "
                + "pass; put a again; put c; put d");
        ManualClock clock = new ManualClock();
        Spy<String, String> spy = new Spy<>(new LfuPolicy<>());
        Cache<String, String> lfu = new CacheBuilder<String, String>().capacity(3)
                .clock(clock).policy(() -> spy).build();
        lfu.put("a", "1", 5);
        for (int i = 0; i < 4; i++) lfu.get("a");
        int earned = spy.nodes.get("a").freq;
        lfu.put("b", "2");
        lfu.get("b");
        clock.advance(5);
        lfu.put("a", "again");
        int restarted = spy.nodes.get("a").freq;
        lfu.put("c", "3");
        lfu.put("d", "4");
        String left = spy.removed.get(spy.removed.size() - 1);
        System.out.println("  a's count before it expired " + earned
                + "; after it was put again " + restarted);
        System.out.println("  on put d, " + left + " leaves; b, used twice, stays");
        right &= earned == 5 && restarted == 1 && left.equals("a");

        System.out.println("4. a pair left stale by an update (expire after write)");
        System.out.println("   put x for 10 at tick 0, again at tick 8; put y at tick "
                + "12");
        clock = new ManualClock();
        Cache<String, String> write = new CacheBuilder<String, String>().capacity(3)
                .clock(clock).build();
        write.put("x", "1", 10);
        clock.advance(8);
        write.put("x", "2", 10);
        List<String> staleW = Peek.list(write);
        clock.advance(4);
        write.put("y", "9");
        List<String> pairedW = Peek.list(write);
        String x = write.get("x");
        System.out.println("  after the update: pairs " + staleW
                + ", x is good until 18");
        System.out.println("  after put y: pairs " + pairedW + ", get x -> " + x);
        right &= staleW.equals(List.of("10:x")) && pairedW.equals(List.of("18:x"))
                && "2".equals(x);

        System.out.println("5. a pair left stale by a read (expire after access, 10 "
                + "ticks)");
        System.out.println("   put s at tick 0, get s at tick 8; put t at tick 12");
        clock = new ManualClock();
        Cache<String, String> access = new CacheBuilder<String, String>().capacity(3)
                .clock(clock).expireAfterAccess(10).build();
        access.put("s", "1");
        clock.advance(8);
        access.get("s");
        List<String> staleA = Peek.list(access);
        clock.advance(4);
        access.put("t", "9");
        List<String> pairedA = Peek.list(access);
        String s = access.get("s");
        System.out.println("  after the read: pairs " + staleA
                + ", s is good until 18");
        System.out.println("  after put t: pairs " + pairedA + ", get s -> " + s);
        right &= staleA.equals(List.of("10:s"))
                && pairedA.equals(List.of("18:s", "22:t")) && "1".equals(s);

        System.out.println(right
                ? "VERDICT: PASS  4 rules, 5 meetings: never promoted, never kept past "
                        + "a live entry, pairs repaired"
                : "VERDICT: FAIL  an interaction did not go the way the page says");
    }

    private static String pad(String rule) {
        return (rule + "      ").substring(0, 7);
    }
}
