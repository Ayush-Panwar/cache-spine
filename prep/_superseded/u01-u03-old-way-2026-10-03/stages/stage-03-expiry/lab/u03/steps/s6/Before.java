package lab.u03.steps.s6;

import services.Cache;
import strategies.LruPolicy;

/** A session with a fixed time to live of 5, read every 4 ticks. Step 4's cache. */
public class Before {
    static long now = 0;

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3, new LruPolicy<>(), () -> now);
        cache.put("session", 1, 5);
        System.out.println("tick 0: put session, time to live 5");
        boolean goneAtEight = false;
        for (now = 4; now <= 12; now += 4) {
            Integer got = cache.get("session");
            if (now == 8) goneAtEight = got == null;
            System.out.println("tick " + now + ": get(session) = " + got);
        }
        System.out.println("VERDICT: " + (goneAtEight
            ? "PASS the session was read at tick 4 and was gone at tick 8"
            : "FAIL the session was still there at tick 8"));
    }
}
