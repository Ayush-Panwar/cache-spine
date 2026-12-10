package lab.u03.steps.s6;

import java.util.List;
import lab.u03.steps.Peek;
import models.ManualClock;
import strategies.ExpireAfterAccess;
import strategies.ExpireAfterWrite;
import strategies.LruPolicy;

/**
 * Step 6. A session should end ten ticks after it was last USED. Step 5's deadline
 * counts from the write and a read does not move it. Step 6 asks an expiry policy
 * for the new deadline at each of three events; under the second policy a read
 * starts the time again. The last block counts what a thousand reads cost the heap.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("put s for 10 ticks at tick 0; read it at tick 8, at tick "
                + "16 and at tick 26");
        ManualClock clock5 = new ManualClock();
        lab.u03.steps.s5.Cache<String, String> five =
                new lab.u03.steps.s5.Cache<>(3, new LruPolicy<>(), clock5);
        five.put("s", "1", 10);
        clock5.advance(8);
        String five8 = five.get("s");
        clock5.advance(8);
        String five16 = five.get("s");
        System.out.println("  step 5                       tick 8 -> " + five8
                + ", tick 16 -> " + five16);
        System.out.println("                               it was used 8 ticks ago and "
                + "is gone");

        ManualClock clockW = new ManualClock();
        Cache<String, String> write = new Cache<>(3, new LruPolicy<>(), clockW, 10,
                new ExpireAfterWrite());
        write.put("s", "1");
        clockW.advance(8);
        String w8 = write.get("s");
        clockW.advance(8);
        String w16 = write.get("s");
        System.out.println("  step 6, ExpireAfterWrite     tick 8 -> " + w8
                + ", tick 16 -> " + w16 + "   as before");

        ManualClock clockA = new ManualClock();
        Cache<String, String> access = new Cache<>(3, new LruPolicy<>(), clockA, 10,
                new ExpireAfterAccess());
        access.put("s", "1");
        clockA.advance(8);
        String a8 = access.get("s");
        clockA.advance(8);
        String a16 = access.get("s");
        clockA.advance(10);
        String a26 = access.get("s");
        System.out.println("  step 6, ExpireAfterAccess    tick 8 -> " + a8
                + ", tick 16 -> " + a16 + ", tick 26 -> " + a26);
        System.out.println("                               each read started the 10 "
                + "ticks again");

        System.out.println("what a read costs the heap: ExpireAfterAccess, put r for "
                + "10, then 1,000 reads one tick apart");
        ManualClock clock = new ManualClock();
        Cache<String, String> busy = new Cache<>(3, new LruPolicy<>(), clock, 10,
                new ExpireAfterAccess());
        busy.put("r", "1");
        int hits = 0;
        for (int i = 0; i < 1000; i++) {
            clock.advance(1);
            if (busy.get("r") != null) hits++;
        }
        List<String> stale = Peek.list(busy);
        System.out.println("  hits " + hits + "   pairs " + stale
                + "   no read pushed a pair; the one pair is 990 ticks stale");
        busy.put("q", "2", Cache.NO_TTL);
        List<String> paired = Peek.list(busy);
        String still = busy.get("r");
        System.out.println("  put q at tick 1000: pairs " + paired + "   get r -> "
                + still);
        System.out.println("  the stale pair came to the top and r was paired again");

        boolean right = "1".equals(five8) && five16 == null && "1".equals(w8)
                && w16 == null && "1".equals(a8) && "1".equals(a16) && a26 == null
                && hits == 1000 && stale.equals(List.of("10:r"))
                && paired.equals(List.of("1010:r")) && "1".equals(still);
        System.out.println(right
                ? "VERDICT: PASS  write: gone at 16; access: alive at 16, gone at "
                        + "26; " + hits + " reads pushed 0 pairs"
                : "VERDICT: FAIL  the two policies did not differ the way the page "
                        + "says");
    }
}
