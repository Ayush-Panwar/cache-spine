package lab.u12.steps.s5;

import lab.u12.steps.Out;
import java.util.ArrayList;
import java.util.List;
import models.FrequencySketch;

/**
 * Step 5: the counts move into a sketch of fixed size, and CacheBuilder gains
 * admission(). The sketch by itself first: what it gets right, what it gets wrong
 * and in which direction, and how an old count fades. Then step 4's run on it.
 */
public class Run {
    public static void main(String[] args) {
        Out.line("a sketch of 4 rows of 256 counters; 300 keys, key i asked for "
                + "(i mod 7) + 1 times");
        FrequencySketch sketch = new FrequencySketch(256);
        int total = 0;
        for (int i = 0; i < 300; i++) {
            for (int j = 0; j <= i % 7; j++) {
                sketch.increment("key-" + i);
                total++;
            }
        }
        int exact = 0;
        int over = 0;
        int under = 0;
        int worst = 0;
        for (int i = 0; i < 300; i++) {
            int truth = i % 7 + 1;
            int estimate = sketch.estimate("key-" + i);
            if (estimate == truth) exact++;
            if (estimate > truth) over++;
            if (estimate < truth) under++;
            worst = Math.max(worst, estimate - truth);
        }
        Out.line("  " + total + " asks counted in 1024 counters: " + exact
                + " estimates exact, " + over + " too high (by at most " + worst
                + "), " + under + " too low");
        boolean oneSided = under == 0 && exact + over == 300;

        Out.line("an old favourite: asked for 100 times, then 2460 asks for other "
                + "keys");
        FrequencySketch fading = new FrequencySketch(256);
        for (int i = 0; i < 100; i++) fading.increment("old");
        int fresh = fading.estimate("old");
        for (int i = 0; i < 2459; i++) fading.increment("other-" + i);
        int late = fading.estimate("old");
        fading.increment("other-last");
        int halved = fading.estimate("old");
        Out.line("  estimate of old: " + fresh + " at once, " + late
                + " after 2559 asks in all, " + halved + " after ask 2560");
        boolean fades = fresh == 100 && late >= 100 && halved == late / 2;

        Out.line("admission(): step 4's run, the counts in the sketch");
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(2)
                .admission().listener(event -> heard.add(event.toString())).build();
        cache.put("a", "1");
        cache.put("b", "2");
        for (int i = 0; i < 5; i++) {
            cache.get("a");
            cache.get("b");
        }
        cache.put("n", "9");
        Out.line("  put n, its 1st ask        coldest first " + cache.keys()
                + "   rejected " + cache.stats().rejected);
        int asks = 1;
        while (cache.peek("n") == null && asks < 20) {
            cache.put("n", "9");
            asks++;
        }
        Out.line("  put n again and again     coldest first " + cache.keys()
                + "   admitted at its ask number " + asks + "   heard " + heard);
        boolean same = asks == 7 && heard.equals(List.of("EVICTED a=1"));

        Out.line("100000 keys, each put once, into a cache of 2 with admission()");
        Cache<String, String> small = new CacheBuilder<String, String>().capacity(2)
                .admission().build();
        small.put("a", "1");
        small.put("b", "2");
        for (int i = 0; i < 5; i++) {
            small.get("a");
            small.get("b");
        }
        for (int i = 0; i < 100000; i++) small.put("once-" + i, "9");
        long admitted = 100000 - small.stats().rejected;
        Out.line("  counters 1024, whatever arrives   rejected "
                + small.stats().rejected + "   admitted " + admitted
                + "   coldest first " + small.keys());

        Out.line(oneSided && fades && same
                ? "VERDICT: PASS  0 estimates too low; 100 faded to " + halved
                        + " at ask 2560; n admitted at ask 7 again"
                : "VERDICT: FAIL  one-sided " + oneSided + ", fades " + fades
                        + ", same as step 4 " + same);
    }
}
