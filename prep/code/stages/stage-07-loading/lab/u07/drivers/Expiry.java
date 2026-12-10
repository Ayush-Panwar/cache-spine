package lab.u07.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * The loader against expiry and against the exits of unit five, on the finished
 * cache. A loaded value lives as long as a put value does. A remembered absence
 * has a time of its own. And a remembered absence is an entry: it takes a place,
 * it can be evicted, and the listener hears of it. One thread, a clock moved by
 * hand. Run from the stage root.
 */
public final class Expiry {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        AtomicInteger calls = new AtomicInteger();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10).clock(clock).expireAfterWrite(5)
                .loader(key -> "load " + calls.incrementAndGet())
                .build();
        System.out.println("every entry lives 5 ticks; no time is given to the"
                + " loader");
        String first = cache.get("k");
        clock.advance(4);
        String second = cache.get("k");
        clock.advance(1);
        String third = cache.get("k");
        System.out.println("  get k -> " + first + ";  4 ticks later -> " + second
                + ";  1 tick more -> " + third);

        ManualClock clock2 = new ManualClock();
        AtomicInteger asked = new AtomicInteger();
        Cache<String, String> two = new CacheBuilder<String, String>()
                .capacity(10).clock(clock2).expireAfterWrite(100)
                .rememberAbsent(10)
                .loader(key -> {
                    asked.incrementAndGet();
                    return key.equals("ghost") ? null : "real";
                })
                .build();
        System.out.println("values live 100 ticks, an absence is remembered for 10");
        two.get("ghost");
        two.get("there");
        clock2.advance(10);
        two.get("ghost");
        two.get("there");
        int afterTen = asked.get();
        System.out.println("  get ghost, get there, 10 ticks, get both again:"
                + " loader calls " + afterTen + " (ghost twice, there once)");

        ManualClock clock3 = new ManualClock();
        List<String> heard = new ArrayList<>();
        List<String> all = new ArrayList<>();
        Cache<String, String> three = new CacheBuilder<String, String>()
                .capacity(2).clock(clock3).rememberAbsent(10)
                .listener(event -> {
                    heard.add(event.toString());
                    all.add(event.toString());
                })
                .loader(key -> null)
                .build();
        System.out.println("capacity 2, an absence remembered for 10, a listener");
        three.get("g1");
        three.get("g2");
        System.out.println("  get g1, get g2 (neither exists): size " + three.size()
                + ", holds " + three.keys());
        three.put("a", "1");
        System.out.println("  put a: holds " + three.keys() + "; the listener"
                + " heard " + heard);
        heard.clear();
        three.put("g2", "now it exists");
        System.out.println("  put g2: the listener heard " + heard);
        heard.clear();
        three.get("g3");
        clock3.advance(10);
        three.sweep(10);
        System.out.println("  get g3, 10 ticks, sweep: the listener heard " + heard);

        boolean right = first.equals("load 1") && second.equals("load 1")
                && third.equals("load 2") && afterTen == 3
                && all.toString().equals("[EVICTED g1=null, REPLACED g2=null,"
                + " EVICTED a=1, EXPIRED g3=null]");
        System.out.println(right
                ? "VERDICT: PASS  a loaded value expired and was loaded again; an"
                + " absence left like any entry"
                : "VERDICT: FAIL  the loader and expiry did not behave as the page"
                + " says: heard " + all);
    }
}
