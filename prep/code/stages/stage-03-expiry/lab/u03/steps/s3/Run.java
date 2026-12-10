package lab.u03.steps.s3;

import models.ManualClock;
import strategies.LruPolicy;

/**
 * Step 3. A full cache holds a dead entry that nobody reads. Step 2's put evicts
 * the coldest entry, which is alive. Step 3's put first clears what the heap says is
 * due. The second block counts how much one write clears.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("capacity 3, least recently used");
        System.out.println("put a, put b for 5 ticks, put c, get b; 5 ticks pass, so "
                + "b is dead; put d");

        ManualClock clock2 = new ManualClock();
        lab.u03.steps.s2.Cache<String, String> two =
                new lab.u03.steps.s2.Cache<>(3, new LruPolicy<>(), clock2);
        two.put("a", "1");
        two.put("b", "2", 5);
        two.put("c", "3");
        two.get("b");
        clock2.advance(5);
        String before2 = String.valueOf(two.keys());
        two.put("d", "4");
        String after2 = String.valueOf(two.keys());
        System.out.println("  step 2   keys " + before2 + " -> " + after2);
        System.out.println("           a left, and a was alive; b, dead, is still "
                + "held");

        ManualClock clock3 = new ManualClock();
        Cache<String, String> three = new Cache<>(3, new LruPolicy<>(), clock3);
        three.put("a", "1");
        three.put("b", "2", 5);
        three.put("c", "3");
        three.get("b");
        clock3.advance(5);
        String before3 = String.valueOf(three.keys());
        three.put("d", "4");
        String after3 = String.valueOf(three.keys());
        System.out.println("  step 3   keys " + before3 + " -> " + after3);
        System.out.println("           b left at the start of the put; nothing alive "
                + "left");

        System.out.println("one write clears a bounded number");
        System.out.println("capacity 200, 100 entries put for 5 ticks, 5 ticks pass");
        ManualClock clock = new ManualClock();
        Cache<String, String> many = new Cache<>(200, new LruPolicy<>(), clock);
        for (int i = 0; i < 100; i++) many.put("k" + i, "v", 5);
        clock.advance(5);
        int dead = 100;
        int puts = 0;
        int first = 0;
        while (dead > 0) {
            int before = many.size();
            many.put("n" + puts, "v");
            int cleared = before + 1 - many.size();
            if (puts == 0) {
                first = cleared;
                System.out.println("  the first put: size " + before + " -> "
                        + many.size() + "   it cleared " + cleared);
            }
            dead -= cleared;
            puts++;
        }
        System.out.println("  puts until none of the 100 is left: " + puts);

        boolean right = after2.equals("[c, b, d]") && after3.equals("[a, c, d]")
                && first == 16 && puts == 7;
        System.out.println(right
                ? "VERDICT: PASS  step 2 evicted a live entry past a dead one; step 3 "
                        + "did not; " + first + " per write"
                : "VERDICT: FAIL  the purge did not do what the page says");
    }
}
