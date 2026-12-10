package lab.u05.steps.s2;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import models.ManualClock;

/**
 * Step 2. The three removals written by hand become one method, exit(node, cause),
 * and the listener is called there. The operations of step 1, again. Run from the
 * stage root.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("step 2: one way out, and the cause");
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).clock(clock)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        System.out.println("  put a, put b, put c           heard " + heard);
        cache.put("t", "9", 5);
        System.out.println("  put t, to live 5 ticks        heard " + heard);
        clock.advance(5);
        cache.get("t");
        System.out.println("  5 ticks pass, get t           heard so far "
                + heard.size());
        cache.put("u", "9", 5);
        clock.advance(5);
        cache.sweep(10);
        System.out.println("  put u, 5 ticks pass, sweep    heard so far "
                + heard.size());
        System.out.println("  all of it: " + heard);
        int left = 5 - cache.size();
        System.out.println("  entries that left: " + left + ", told: "
                + heard.size());

        int byHand = 0;
        int funnel = 0;
        for (String line : Files.readAllLines(
                Paths.get("lab/u05/steps/s2/Cache.java"))) {
            if (line.contains("map.remove(")) byHand++;
            if (line.trim().startsWith("exit(")) funnel++;
        }
        System.out.println("  places in Cache.java that take an entry out of the"
                + " map: " + byHand);
        System.out.println("  calls to exit(node, cause): " + funnel);

        boolean right = left == 4 && byHand == 1 && funnel == 3
                && heard.toString().equals(
                        "[EVICTED a=1, EVICTED b=2, EXPIRED t=9, EXPIRED u=9]");
        System.out.println(right
                ? "VERDICT: PASS  4 left, 4 told, each once with its cause; 1 place"
                        + " removes, 3 call it"
                : "VERDICT: FAIL  step 2 did not behave as the page says");
    }
}
