package lab.u07.steps.s7;

import java.util.concurrent.atomic.AtomicInteger;
import models.ManualClock;

/**
 * Step 7. The loader finds nothing: it returns null. On step 6's cache every get of
 * that key asks the loader again. On this step's cache the builder can be told to
 * remember the absence for a number of ticks. One thread, a clock moved by hand.
 * Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("step 6's cache: the loader finds nothing for ghost");
        AtomicInteger calls6 = new AtomicInteger();
        lab.u07.steps.s6.Cache<String, String> asks =
                new lab.u07.steps.s6.CacheBuilder<String, String>()
                        .capacity(10)
                        .loader(key -> {
                            calls6.incrementAndGet();
                            return null;
                        })
                        .build();
        for (int i = 0; i < 3; i++) asks.get("ghost");
        System.out.println("  3 gets of ghost: loader calls " + calls6.get()
                + ", stored " + asks.size());

        System.out.println("this step's cache, nothing new set");
        AtomicInteger callsPlain = new AtomicInteger();
        Cache<String, String> plain = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    callsPlain.incrementAndGet();
                    return null;
                })
                .build();
        for (int i = 0; i < 3; i++) plain.get("ghost");
        System.out.println("  3 gets of ghost: loader calls " + callsPlain.get()
                + ", stored " + plain.size());

        System.out.println("this step's cache, rememberAbsent(10)");
        ManualClock clock = new ManualClock();
        AtomicInteger calls7 = new AtomicInteger();
        Cache<String, String> remembers = new CacheBuilder<String, String>()
                .capacity(10).clock(clock).rememberAbsent(10)
                .loader(key -> {
                    calls7.incrementAndGet();
                    return null;
                })
                .build();
        String last = null;
        for (int i = 0; i < 3; i++) last = remembers.get("ghost");
        int forThree = calls7.get();
        System.out.println("  3 gets of ghost: loader calls " + forThree
                + ", each returned " + last);
        boolean contains = remembers.containsKey("ghost");
        boolean replaced = remembers.replace("ghost", "x");
        System.out.println("  containsKey ghost -> " + contains
                + "; replace ghost -> " + replaced + "; peek ghost -> "
                + remembers.peek("ghost"));
        System.out.println("  size " + remembers.size() + "; hits "
                + remembers.stats().hits + ", misses " + remembers.stats().misses);
        clock.advance(9);
        remembers.get("ghost");
        int atNine = calls7.get();
        clock.advance(1);
        remembers.get("ghost");
        int atTen = calls7.get();
        System.out.println("  9 ticks later, get ghost: loader calls " + atNine);
        System.out.println("  1 tick more,   get ghost: loader calls " + atTen);
        String earlier = remembers.putIfAbsent("ghost", "real");
        System.out.println("  putIfAbsent ghost=real -> " + earlier
                + "; get ghost -> " + remembers.get("ghost") + "; containsKey -> "
                + remembers.containsKey("ghost") + "; loader calls "
                + calls7.get());

        boolean right = calls6.get() == 3 && callsPlain.get() == 3 && forThree == 1
                && !contains && !replaced && atNine == 1 && atTen == 2
                && earlier == null && "real".equals(remembers.peek("ghost"));
        System.out.println(right
                ? "VERDICT: PASS  3 gets of a missing key: 3 loader calls before,"
                + " 1 remembered, 2 after 10 ticks"
                : "VERDICT: FAIL  the remembered absence did not behave as the page"
                + " says");
    }
}
