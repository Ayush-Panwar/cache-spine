package lab.u05.steps.s7;

import java.util.ArrayList;
import java.util.List;
import models.ManualClock;

/**
 * Step 7. A listener that throws. On step 6's cache the exception comes out of the
 * operation that happened to deliver, and the events behind it are lost. Here each
 * call is caught and counted. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("step 6's cache: a listener that throws on the first"
                + " event it is given");
        ManualClock clock6 = new ManualClock();
        List<String> heard6 = new ArrayList<>();
        int[] calls6 = {0};
        lab.u05.steps.s6.Cache<String, String> old =
                new lab.u05.steps.s6.CacheBuilder<String, String>()
                        .capacity(5).clock(clock6)
                        .listener(event -> {
                            if (calls6[0]++ == 0) {
                                throw new IllegalStateException("listener failed");
                            }
                            heard6.add(event.toString());
                        })
                        .build();
        old.put("t1", "1", 5);
        old.put("t2", "2", 6);
        old.put("t3", "3", 7);
        clock6.advance(10);
        String thrown6 = "nothing";
        try {
            old.sweep(10);
        } catch (RuntimeException thrown) {
            thrown6 = thrown.toString();
        }
        long left6 = old.stats().left();
        System.out.println("  3 entries expire; sweep threw: " + thrown6);
        System.out.println("  the sweep itself worked: size " + old.size() + ", "
                + left6 + " entries left");
        System.out.println("  the listener was called " + calls6[0]
                + " time, and heard " + heard6 + ": "
                + (left6 - calls6[0]) + " exits were never told");

        System.out.println("step 7: each call caught, the failures counted");
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        int[] calls = {0};
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(5).clock(clock)
                .listener(event -> {
                    if (calls[0]++ == 0) {
                        throw new IllegalStateException("listener failed");
                    }
                    heard.add(event.toString());
                })
                .build();
        cache.put("t1", "1", 5);
        cache.put("t2", "2", 6);
        cache.put("t3", "3", 7);
        clock.advance(10);
        String thrown7 = "nothing";
        int swept = 0;
        try {
            swept = cache.sweep(10);
        } catch (RuntimeException thrown) {
            thrown7 = thrown.toString();
        }
        long failures = cache.stats().listenerFailures;
        System.out.println("  3 entries expire; sweep returned " + swept
                + " and threw: " + thrown7);
        System.out.println("  the listener was called " + calls[0]
                + " times, and heard " + heard);
        System.out.println("  listenerFailures: " + failures);

        boolean right = thrown6.contains("listener failed") && calls6[0] == 1
                && heard6.isEmpty() && left6 == 3 && thrown7.equals("nothing")
                && swept == 3 && calls[0] == 3 && failures == 1
                && heard.toString().equals("[EXPIRED t2=2, EXPIRED t3=3]");
        System.out.println(right
                ? "VERDICT: PASS  uncaught: sweep threw, 2 of 3 never told; caught:"
                        + " 3 calls, 1 failure counted"
                : "VERDICT: FAIL  step 7 did not behave as the page says");
    }
}
