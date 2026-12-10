package lab.u23.steps.s8;

import java.nio.file.Path;
import lab.u23.steps.Kv;
import lab.u23.steps.Lab;
import models.ManualClock;

/**
 * Step 8: three keys written three hundred times. First on step 7's code, where the
 * log is all there is; then on the stage's own, where SAVE writes a snapshot and
 * starts a new log.
 */
public class Run {
    private static final int WRITES = 300;

    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Lab.line("with step 7's code: the log is all there is");
        Path dir = Lab.dir("s8a");
        Kv store = lab.u23.steps.s7.Open.at(dir, clock);
        for (int i = 0; i < WRITES; i++) store.set("k" + i % 3, "v" + i);
        int grown = Lab.records(dir).size();
        Kv again = lab.u23.steps.s7.Open.at(dir, clock);
        Lab.line("  " + WRITES + " sets over 3 keys: " + grown + " records in the "
                + "log. The next start reads all " + grown + " to rebuild "
                + again.contents());
        String answer = store.command("SAVE");
        Lab.line("  SAVE on the command line: " + answer);

        Lab.line("with the stage's code: SAVE writes a snapshot and starts a new log");
        dir = Lab.dir("s8b");
        store = Open.at(dir, clock);
        for (int i = 0; i < WRITES; i++) store.set("k" + i % 3, "v" + i);
        Lab.line("  " + WRITES + " sets over 3 keys. On disk: " + Lab.files(dir));
        String saved = store.command("SAVE");
        Lab.line("  SAVE on the command line: " + saved + ". On disk: "
                + Lab.files(dir));
        Lab.line("  the snapshot's first line is the number of the log that follows "
                + "it; then one record per live entry");
        store.set("k0", "after");
        store.delete("k1");
        Lab.line("  set k0, delete k1. On disk: " + Lab.files(dir));
        String live = store.contents();
        String rebuilt = Open.at(dir, clock).contents();
        int after = Lab.records(dir).size();
        Lab.line("  the next start reads 3 entries and " + after + " records to "
                + "rebuild " + rebuilt);
        boolean ok = grown == WRITES && answer.startsWith("ERR") && saved.equals("OK")
                && after == 2 && rebuilt.equals(live)
                && rebuilt.equals("{k0=after, k2=v299}");
        Lab.done();
        System.out.println(ok
                ? "VERDICT: PASS  300 records rebuilt 3 entries; after SAVE, 3 entries "
                + "and 2 records did"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
