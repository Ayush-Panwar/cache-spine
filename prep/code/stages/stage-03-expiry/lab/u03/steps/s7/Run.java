package lab.u03.steps.s7;

import models.ManualClock;
import strategies.ExpireAfterWrite;
import strategies.LruPolicy;

/**
 * Step 7. Step 6's widest constructor takes five things in a fixed order, and two
 * of them are whole numbers. A caller who swaps them gets no error. Step 7 names
 * every option in a builder. The last blocks: the two old constructors still work,
 * one builder gives each cache its own rule, and a rule name nobody wrote is
 * refused before any cache exists.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("wanted: capacity 3, every entry good for 10 ticks. Four "
                + "puts, then 3 ticks pass.");
        ManualClock clock6 = new ManualClock();
        lab.u03.steps.s6.Cache<String, String> six = new lab.u03.steps.s6.Cache<>(
                10, new LruPolicy<>(), clock6, 3, new ExpireAfterWrite());
        for (String key : new String[] {"k1", "k2", "k3", "k4"}) six.put(key, "v");
        int size6 = six.size();
        clock6.advance(3);
        String got6 = six.get("k4");
        System.out.println("  step 6   new Cache<>(10, rule, clock, 3, policy): it "
                + "compiled");
        System.out.println("           size " + size6 + ", and at tick 3 get k4 -> "
                + got6);

        ManualClock clock7 = new ManualClock();
        Cache<String, String> seven = new CacheBuilder<String, String>().capacity(3)
                .clock(clock7).expireAfterWrite(10).build();
        for (String key : new String[] {"k1", "k2", "k3", "k4"}) seven.put(key, "v");
        int size7 = seven.size();
        clock7.advance(3);
        String got7 = seven.get("k4");
        System.out.println("  step 7   capacity(3).clock(clock).expireAfterWrite(10)");
        System.out.println("           size " + size7 + ", and at tick 3 get k4 -> "
                + got7);

        System.out.println("the constructors of unit one and unit two, on step 7's "
                + "cache");
        Cache<String, String> plain = new Cache<>(2);
        plain.put("a", "1");
        plain.put("b", "2");
        plain.get("a");
        plain.put("c", "3");
        Cache<String, String> ruled = new Cache<>(2, new LruPolicy<>());
        ruled.put("a", "1");
        ruled.put("b", "2");
        ruled.get("a");
        ruled.put("c", "3");
        System.out.println("  new Cache<>(2) keys " + plain.keys()
                + "   new Cache<>(2, new LruPolicy<>()) keys " + ruled.keys());

        System.out.println("one builder, two caches, the rule given by name");
        CacheBuilder<String, String> builder = new CacheBuilder<String, String>()
                .capacity(2).policy("LFU");
        Cache<String, String> first = builder.build();
        Cache<String, String> second = builder.build();
        first.put("a", "1");
        first.put("b", "2");
        second.put("x", "9");
        System.out.println("  first keys " + first.keys() + "   second keys "
                + second.keys() + "   each has a rule of its own");

        String refused;
        try {
            new CacheBuilder<String, String>().capacity(2).policy("NEWEST");
            refused = "not refused";
        } catch (IllegalArgumentException thrown) {
            refused = "refused: " + thrown.getMessage();
        }
        System.out.println("  policy(\"NEWEST\")   " + refused
                + "   before build() was called");

        boolean right = size6 == 4 && got6 == null && size7 == 3 && "v".equals(got7)
                && plain.keys().equals(ruled.keys())
                && String.valueOf(plain.keys()).equals("[a, c]")
                && String.valueOf(first.keys()).equals("[a, b]")
                && String.valueOf(second.keys()).equals("[x]")
                && refused.startsWith("refused");
        System.out.println(right
                ? "VERDICT: PASS  two swapped numbers compiled: size " + size6
                        + ", dead at tick 3; the builder: size " + size7 + ", alive"
                : "VERDICT: FAIL  the builder did not do what the page says");
    }
}
