package lab.u07.drivers;

import java.util.ArrayList;
import java.util.List;
import models.ManualClock;
import models.RemovalCause;
import strategies.RemovalListener;

/**
 * The wrong version (lab/u07/wrong/Cache.java) beside the finished cache. The wrong
 * one sees the miss in one hold of the lock and registers the load in a second.
 * Between the two the lock is free, and the listener of unit five runs exactly
 * there. A listener that writes a key back when it expires is ordinary code; here
 * its write lands after the miss was seen and before the load is registered. One
 * thread, a clock moved by hand, nothing timed. Run from the stage root.
 */
public final class WrongRun {
    public static void main(String[] args) {
        ManualClock clockW = new ManualClock();
        List<lab.u07.wrong.Cache<String, String>> selfW = new ArrayList<>();
        RemovalListener<String, String> writeBackW = event -> {
            if (event.cause == RemovalCause.EXPIRED) {
                selfW.get(0).put(event.key, "written back by the listener");
            }
        };
        lab.u07.wrong.Cache<String, String> wrong =
                new lab.u07.wrong.CacheBuilder<String, String>()
                        .capacity(10).clock(clockW).listener(writeBackW)
                        .loader(key -> "loaded")
                        .build();
        selfW.add(wrong);
        wrong.put("k", "first", 5);
        clockW.advance(5);
        String gotW = wrong.get("k");
        String holdsW = wrong.peek("k");

        ManualClock clockF = new ManualClock();
        List<services.Cache<String, String>> selfF = new ArrayList<>();
        RemovalListener<String, String> writeBackF = event -> {
            if (event.cause == RemovalCause.EXPIRED) {
                selfF.get(0).put(event.key, "written back by the listener");
            }
        };
        services.Cache<String, String> fixed =
                new services.CacheBuilder<String, String>()
                        .capacity(10).clock(clockF).listener(writeBackF)
                        .loader(key -> "loaded")
                        .build();
        selfF.add(fixed);
        fixed.put("k", "first", 5);
        clockF.advance(5);
        String gotF = fixed.get("k");
        String holdsF = fixed.peek("k");

        System.out.println("k was put to live 5 ticks; 5 ticks pass; get k. The"
                + " listener writes an expired key back.");
        System.out.println("the order of events, in both: the miss is seen, the"
                + " lock is released,");
        System.out.println("the listener's put lands, the loader runs");
        System.out.println("  wrong (the load is registered after the listener's"
                + " put):");
        System.out.println("    get k returned: " + gotW + ";  the cache holds: "
                + holdsW);
        System.out.println("  finished (registered in the hold that saw the"
                + " miss):");
        System.out.println("    get k returned: " + gotF + ";  the cache holds: "
                + holdsF);
        boolean right = "loaded".equals(holdsW)
                && "written back by the listener".equals(holdsF)
                && "written back by the listener".equals(gotF);
        System.out.println(right
                ? "VERDICT: PASS  wrong: the load stored over a later write (I11"
                + " broken); finished: it did not"
                : "VERDICT: FAIL  the two versions did not differ as the page says");
    }
}
