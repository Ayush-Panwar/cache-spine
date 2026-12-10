package lab.u05.steps.s5;

import java.util.ArrayList;
import java.util.List;
import models.ManualClock;

/**
 * Step 5. Asking "is it there?" with get is a use, and changes who is evicted.
 * peek and containsKey ask without being a use. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("step 4's cache, capacity 2: \"is a there?\" asked with"
                + " get");
        List<String> heard4 = new ArrayList<>();
        lab.u05.steps.s4.Cache<String, String> old =
                new lab.u05.steps.s4.CacheBuilder<String, String>()
                        .capacity(2)
                        .listener(event -> heard4.add(event.toString()))
                        .build();
        old.put("a", "1");
        old.put("b", "2");
        System.out.println("  put a, put b                  coldest first "
                + old.keys());
        boolean there = old.get("a") != null;
        System.out.println("  get a != null -> " + there + "          coldest first "
                + old.keys());
        old.put("c", "3");
        System.out.println("  put c                         heard " + heard4);

        System.out.println("step 5: the same question asked with containsKey");
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).clock(clock)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("a", "1");
        cache.put("b", "2");
        boolean has = cache.containsKey("a");
        String peeked = cache.peek("a");
        System.out.println("  containsKey a -> " + has + ", peek a -> " + peeked
                + "   coldest first " + cache.keys());
        cache.put("c", "3");
        String evicted = heard.toString();
        System.out.println("  put c                         heard " + evicted);
        heard.clear();

        cache.put("t", "9", 5);
        heard.clear();
        clock.advance(5);
        String late = cache.peek("t");
        String told = heard.toString();
        System.out.println("  put t to live 5, 5 ticks pass, peek t -> " + late
                + ": heard " + told);

        boolean right = heard4.toString().equals("[EVICTED b=2]")
                && evicted.equals("[EVICTED a=1]") && has && "1".equals(peeked)
                && late == null && told.equals("[EXPIRED t=9]");
        System.out.println(right
                ? "VERDICT: PASS  asked with get, b was evicted; with containsKey, a;"
                        + " a peek told an expiry"
                : "VERDICT: FAIL  step 5 did not behave as the page says");
    }
}
