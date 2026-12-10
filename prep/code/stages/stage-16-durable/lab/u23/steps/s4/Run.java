package lab.u23.steps.s4;

import java.nio.file.Path;
import lab.u23.steps.Kv;
import lab.u23.steps.Lab;
import models.ManualClock;

/**
 * Step 4: the journal wired into the cache. The operations of step 1 again, then the
 * process dies with nothing closed, and a new one starts on the same directory.
 */
public class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Path dir = Lab.dir("s4");
        Kv first = Open.at(dir, clock);
        first.set("a", "1");
        first.set("b", "2");
        first.set("t", "short", 10);
        first.begin();
        first.set("a", "10");
        first.delete("b");
        first.set("c", "3");
        first.commit();
        Lab.line("the same three sets and the same transaction, with a directory given "
                + "to the builder");
        Lab.line("  live:    " + first.contents());
        Lab.line("  the log, " + Lab.records(dir).size() + " records:");
        Lab.show(dir);

        Lab.line("the process dies here (nothing is closed), and a new one starts on "
                + "the same directory");
        Kv second = Open.at(dir, clock);
        Lab.line("  rebuilt: " + second.contents());
        int afterReplay = Lab.records(dir).size();
        Lab.line("  the log after the rebuild: " + afterReplay + " records. Replaying "
                + "wrote none: the cache has no journal until it has replayed");

        Lab.line("ten ticks pass. t expires in the running process");
        clock.advance(10);
        Lab.line("  live:    " + second.contents());
        int afterExpiry = Lab.records(dir).size();
        Lab.line("  the log: " + afterExpiry + " records. Expiry wrote none: the record "
                + "of the set already says \"until tick 10\"");
        Kv third = Open.at(dir, clock);
        Lab.line("  a process started at tick 10 rebuilds " + third.contents()
                + ": the set of t is read, found past its deadline, and skipped");

        boolean ok = first.contents().equals("{a=10, c=3}")
                && second.contents().equals("{a=10, c=3}")
                && third.contents().equals("{a=10, c=3}")
                && afterReplay == 6 && afterExpiry == 6;
        Lab.done();
        System.out.println(ok
                ? "VERDICT: PASS  6 records for 6 changes; the rebuild equals the dead "
                + "store; replay wrote 0"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
