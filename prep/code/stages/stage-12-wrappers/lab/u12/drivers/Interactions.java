package lab.u12.drivers;

import lab.u12.steps.Out;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import lab.oracle.Invariants;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.LruPolicy;
import strategies.TinyLfuPolicy;

/**
 * The stage's two wrappers against what the cache already had: a budget in bytes,
 * expiry, remove, a change of rule, loading, and each other in both orders. One
 * block per meeting, on the finished stage.
 */
public final class Interactions {
    private static boolean all = true;

    private static void met(boolean ok) {
        all = all && ok;
    }

    public static void main(String[] args) {
        // 1. admission x weight
        Out.line("1  admission and a budget in bytes: 6 bytes; a, b, c of 2 each, "
                + "asked for once each");
        List<String> heard = new ArrayList<>();
        Cache<String, String> heavy = new CacheBuilder<String, String>().capacity(6)
                .weigher((key, value) -> value.length()).admission()
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        heavy.put("a", "aa");
        heavy.put("b", "bb");
        heavy.put("c", "cc");
        for (int ask = 1; ask <= 4; ask++) {
            heavy.put("big", "xxxxxx");
            Out.line("   put big (6 bytes), ask " + ask + "   coldest first "
                    + heavy.keys() + "   rejected " + heavy.stats().rejected
                    + "   heard " + heard);
        }
        met(heavy.keys().equals(List.of("big")) && heavy.stats().rejected == 3
                && heard.size() == 3);

        // 2. pinning x byte budget
        Out.line("2  pinning and a budget in bytes: 10 bytes, a (4) and b (4) "
                + "pinned, c (2) not");
        heard.clear();
        Cache<String, String> bytes = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length()).pinning()
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        bytes.put("a", "aaaa");
        bytes.put("b", "bbbb");
        bytes.put("c", "cc");
        bytes.pin("a");
        bytes.pin("b");
        String before = bytes.keys() + " weight " + bytes.audit().weight;
        bytes.put("d", "ddd");
        bytes.put("a", "aaaaaaa");
        String after = bytes.keys() + " weight " + bytes.audit().weight;
        Out.line("   put d (3 bytes), then grow a to 7: " + before + " -> " + after
                + "   rejected " + bytes.stats().rejected + "   heard " + heard
                + "   sheet " + Invariants.check(bytes.audit()));
        boolean stuck = before.equals(after) && bytes.stats().rejected == 2
                && heard.isEmpty();
        bytes.put("d", "dd");
        Out.line("   put d (2 bytes): " + bytes.keys() + " weight "
                + bytes.audit().weight + "   heard " + heard);
        met(stuck && heard.equals(List.of("EVICTED c")));

        // 3. admission x expiry
        Out.line("3  admission and expiry: a and b read 5 times each, both with "
                + "10 ticks to live");
        heard.clear();
        ManualClock clock = new ManualClock();
        Cache<String, String> timed = new CacheBuilder<String, String>().capacity(2)
                .clock(clock).admission()
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        timed.put("a", "1", 10);
        timed.put("b", "2", 10);
        for (int i = 0; i < 5; i++) {
            timed.get("a");
            timed.get("b");
        }
        timed.put("n", "9");
        Out.line("   tick 0, put n once    coldest first " + timed.keys()
                + "   rejected " + timed.stats().rejected);
        clock.advance(10);
        timed.put("n", "9");
        Out.line("   tick 10, put n once   coldest first " + timed.keys()
                + "   rejected " + timed.stats().rejected + "   heard " + heard);
        met(timed.keys().equals(List.of("n")) && timed.stats().rejected == 1
                && heard.equals(List.of("EXPIRED a", "EXPIRED b")));

        // 4. the two wrappers in both orders
        Out.line("4  the two wrappers in both orders, through the same random operations; a "
                + "sketch 16 wide, so counts fade every 160 asks");
        Cache<Integer, Integer> pinOut = new CacheBuilder<Integer, Integer>()
                .capacity(8).wrap(rule -> new TinyLfuPolicy<>(rule, 16)).pinning().build();
        Cache<Integer, Integer> pinIn = new CacheBuilder<Integer, Integer>()
                .capacity(8).pinning().wrap(rule -> new TinyLfuPolicy<>(rule, 16)).build();
        Random random = new Random(12);
        int differed = 0;
        int operations = 20000;
        for (int i = 0; i < operations; i++) {
            int key = (random.nextInt(12) + i / 500) % 40;
            int op = random.nextInt(100);
            if (op < 35) {
                pinOut.get(key);
                pinIn.get(key);
            } else if (op < 90) {
                pinOut.put(key, i);
                pinIn.put(key, i);
            } else if (op < 92) {
                pinOut.pin(key);
                pinIn.pin(key);
            } else {
                pinOut.unpin(key);
                pinIn.unpin(key);
            }
            if (!pinOut.keys().equals(pinIn.keys())
                    || !pinOut.audit().pinned.equals(pinIn.audit().pinned)) {
                differed++;
            }
        }
        Out.line("   " + operations + " operations: the two caches differed after "
                + differed + " of them; evictions "
                + pinOut.stats().exits(models.RemovalCause.EVICTED) + " and "
                + pinIn.stats().exits(models.RemovalCause.EVICTED)
                + ", refusals " + pinOut.stats().rejected + " and "
                + pinIn.stats().rejected);
        met(differed == 0 && pinOut.stats().rejected > 0
                && pinOut.stats().rejected == pinIn.stats().rejected);

        // 5. a pin against expiry, remove and a second put
        Out.line("5  a pin protects from eviction only");
        heard.clear();
        ManualClock tick = new ManualClock();
        Cache<String, String> pins = new CacheBuilder<String, String>().capacity(2)
                .clock(tick).pinning()
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        pins.put("t", "1", 5);
        pins.put("r", "2");
        pins.pin("t");
        pins.pin("r");
        pins.put("r", "3");
        tick.advance(5);
        pins.remove("r");
        pins.get("t");
        Out.line("   t pinned, 5 ticks to live; r pinned, written again, removed: "
                + "heard " + heard + "   keys " + pins.keys());
        boolean left = heard.equals(List.of("REPLACED r", "REMOVED r",
                "EXPIRED t")) || heard.equals(List.of("REPLACED r", "EXPIRED t",
                "REMOVED r"));
        boolean absent = !pins.pin("r");
        pins.put("r", "4");
        pins.put("x", "5");
        pins.put("y", "6");
        Out.line("   pin r while it is gone said " + !absent + "; r put again, "
                + "then x and y: keys " + pins.keys()
                + "   the new r is not pinned");
        met(left && absent && pins.peek("r") == null);

        // 6. a change of rule
        Out.line("6  a change of rule: a and b read 5 times, a pinned, then "
                + "setPolicy(new LruPolicy<>())");
        Cache<String, String> swapped = new CacheBuilder<String, String>()
                .capacity(2).admission().pinning().build();
        swapped.put("a", "1");
        swapped.put("b", "2");
        for (int i = 0; i < 5; i++) {
            swapped.get("a");
            swapped.get("b");
        }
        swapped.pin("a");
        swapped.setPolicy(new LruPolicy<>());
        swapped.put("n", "9");
        Out.line("   put n once   coldest first " + swapped.keys()
                + "   rejected " + swapped.stats().rejected
                + "   the pin held; b, read 5 times, lost to one ask");
        met(swapped.keys().equals(List.of("a", "n")));

        // 7. a get that loads
        Out.line("7  admission and a get that loads: a and b read 5 times each, "
                + "the loader knows n");
        Cache<String, String> loading = new CacheBuilder<String, String>()
                .capacity(2).admission().loader(key -> "loaded-" + key).build();
        loading.put("a", "1");
        loading.put("b", "2");
        for (int i = 0; i < 5; i++) {
            loading.get("a");
            loading.get("b");
        }
        String got = loading.get("n");
        Out.line("   get n -> " + got + "   coldest first " + loading.keys()
                + "   loads " + loading.stats().loads + "   rejected "
                + loading.stats().rejected);
        String again = loading.get("n");
        Out.line("   get n -> " + again + "   loads " + loading.stats().loads
                + "   the caller is answered; the value is not kept");
        met("loaded-n".equals(got) && loading.stats().loads == 2
                && loading.keys().equals(List.of("a", "b")));

        Out.line(all
                ? "VERDICT: PASS  7 meetings; both orders agreed after all "
                        + operations + " operations"
                : "VERDICT: FAIL  a meeting did not go as the page says");
    }
}
