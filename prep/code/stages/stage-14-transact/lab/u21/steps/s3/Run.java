package lab.u21.steps.s3;

import java.util.ArrayList;
import java.util.List;
import lab.u21.steps.Out;
import models.ManualClock;

/**
 * Step 3: COMMIT is one call, applyAll, under the one lock. The listener of step 2
 * now sees the whole commit both times. Then the gap: a time to live set inside a
 * transaction is kept as a length, so it starts counting at the COMMIT.
 */
public class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        List<String> during = new ArrayList<>();
        List<Cache<String, String>> ref = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock)
                .listener(event -> {
                    heard.add(event.toString());
                    Cache<String, String> c = ref.get(0);
                    during.add("from = " + c.peek("from") + ", to = "
                            + c.peek("to"));
                }).build();
        ref.add(store);
        Session<String, String> ann = new Session<>(store);
        ann.set("from", "100");
        ann.set("to", "0");

        Out.line("ann: BEGIN, SET from 70, SET to 30, COMMIT");
        ann.begin();
        ann.set("from", "70");
        ann.set("to", "30");
        ann.commit();
        Out.line("  the listener heard  " + heard);
        Out.line("  what the store held each time the listener was told:");
        for (String seen : during) Out.line("    " + seen);
        boolean whole = during.size() == 2
                && during.get(0).equals("from = 70, to = 30")
                && during.get(1).equals("from = 70, to = 30");

        Out.line("a time to live inside a transaction: SET t short, to live 10 "
                + "ticks, at tick 0");
        ann.begin();
        ann.set("t", "short", 10);
        clock.advance(12);
        String own = ann.get("t");
        Out.line("  tick 12, still open: ann reads t = " + own
                + "   (two ticks past the life it asked for)");
        ann.rollback();
        ann.begin();
        ann.set("t", "short", 10);
        clock.advance(6);
        ann.commit();
        long start = clock.now() - 6;
        Out.line("  ROLLBACK, and again: SET at tick " + start + ", COMMIT at tick "
                + clock.now());
        clock.advance(4);
        String atTen = store.get("t");
        Out.line("  10 ticks after the SET: t = " + atTen);
        clock.advance(5);
        String atFifteen = store.get("t");
        clock.advance(1);
        String atSixteen = store.get("t");
        Out.line("  15 ticks after the SET: t = " + atFifteen
                + "; 16 ticks after: t = " + atSixteen);
        boolean late = "short".equals(own) && "short".equals(atTen)
                && "short".equals(atFifteen) && atSixteen == null && start == 12;
        Out.line(whole && late
                ? "VERDICT: PASS  the commit was seen whole; but t "
                        + "lived 16 ticks from its SET, not 10"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
