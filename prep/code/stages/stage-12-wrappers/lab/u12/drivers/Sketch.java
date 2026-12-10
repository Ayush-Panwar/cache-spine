package lab.u12.drivers;

import lab.u12.steps.Out;
import models.FrequencySketch;

/**
 * What the sketch costs and what its width buys. Memory is 4 rows of `width`
 * counters, fixed. The error is counted: after `seen` keys asked for once each,
 * what does the sketch say about 1000 keys that were NEVER asked for?
 */
public final class Sketch {
    public static void main(String[] args) {
        int[] widths = {256, 1024, 4096};
        int[] seenCounts = {200, 2000};
        boolean right = true;
        Out.line("  width   counters   bytes   keys seen   unseen keys counted "
                + "above 0   their mean");
        long worstNarrow = 0;
        long worstWide = 0;
        for (int width : widths) {
            for (int seen : seenCounts) {
                FrequencySketch sketch = new FrequencySketch(width);
                for (int i = 0; i < seen; i++) sketch.increment("seen-" + i);
                int above = 0;
                long sum = 0;
                for (int i = 0; i < 1000; i++) {
                    int estimate = sketch.estimate("never-" + i);
                    if (estimate > 0) above++;
                    sum += estimate;
                }
                Out.line(String.format("  %5d   %8d   %5d   %9d   %12d of 1000"
                        + "   %10.2f", width, 4 * width, 16 * width, seen, above,
                        sum / 1000.0));
                if (width == 256 && seen == 2000) worstNarrow = above;
                if (width == 4096 && seen == 2000) worstWide = above;
            }
        }
        right = worstNarrow > 900 && worstWide < 100;
        Out.line(right
                ? "VERDICT: PASS  2000 keys seen: of 1000 unseen keys, width 256 "
                        + "counts " + worstNarrow + ", width 4096 counts "
                        + worstWide
                : "VERDICT: FAIL  narrow " + worstNarrow + ", wide " + worstWide);
    }
}
