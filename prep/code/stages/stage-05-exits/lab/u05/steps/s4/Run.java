package lab.u05.steps.s4;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;
import models.ManualClock;

/**
 * Step 4. The ways out that step 3's cache does not have: a value written over, a
 * key removed, the cache cleared. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("step 3's cache");
        List<String> heard3 = new ArrayList<>();
        lab.u05.steps.s3.Cache<String, String> old =
                new lab.u05.steps.s3.CacheBuilder<String, String>()
                        .capacity(2)
                        .listener(event -> heard3.add(event.toString()))
                        .build();
        old.put("a", "1");
        old.put("a", "2");
        System.out.println("  put a=1, put a=2: the value 1 is gone; heard "
                + heard3);
        System.out.println("  has a method remove: "
                + has(lab.u05.steps.s3.Cache.class, "remove") + ", clear: "
                + has(lab.u05.steps.s3.Cache.class, "clear"));

        System.out.println("step 4: REPLACED, REMOVED, CLEARED");
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).clock(clock)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("a", "1");
        cache.put("a", "2");
        String replaced = show("put a=1, put a=2", heard);
        String first = cache.remove("a");
        String removed = show("remove a -> " + first, heard);
        String second = cache.remove("a");
        String nothing = show("remove a again -> " + second, heard);
        cache.put("t", "9", 5);
        clock.advance(5);
        String late = cache.remove("t");
        String expired = show("put t to live 5, 5 ticks pass, remove t -> " + late,
                heard);
        cache.put("b", "2");
        cache.put("c", "3");
        cache.clear();
        String cleared = show("put b, put c, clear", heard);
        System.out.println("  size after clear: " + cache.size());

        boolean right = heard3.isEmpty()
                && !has(lab.u05.steps.s3.Cache.class, "remove")
                && replaced.equals("[REPLACED a=1]")
                && removed.equals("[REMOVED a=2]") && "2".equals(first)
                && nothing.equals("[]") && second == null
                && expired.equals("[EXPIRED t=9]") && late == null
                && cleared.equals("[CLEARED b=2, CLEARED c=3]")
                && cache.size() == 0;
        System.out.println(right
                ? "VERDICT: PASS  5 causes heard, each exit once; an expired key is"
                        + " told EXPIRED, not REMOVED"
                : "VERDICT: FAIL  step 4 did not behave as the page says");
    }

    private static boolean has(Class<?> type, String name) {
        for (Method method : type.getDeclaredMethods()) {
            if (method.getName().equals(name)) return true;
        }
        return false;
    }

    private static String show(String what, List<String> heard) {
        String said = heard.toString();
        System.out.println("  " + what + ": heard " + said);
        heard.clear();
        return said;
    }
}
