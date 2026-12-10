package lab.u22.steps.s3;

import lab.u22.steps.Show;
import lab.u22.steps.s1.Cache;
import lab.u22.steps.s1.CacheBuilder;
import models.ConflictException;
import models.Write;
import models.WriteLayer;

/**
 * Step 3: a pile of what each change overwrote, still on unit twenty-one's cache.
 * The first undo works. The second is refused by the session's own first undo.
 */
public class Run {
    public static void main(String[] args) {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> s = new Session<>(store);
        System.out.println("step 3: a pile, on unit twenty-one's cache");
        s.set("x", "1");
        System.out.println("  SET x 1        x = " + store.get("x") + "      x is "
                + "at write " + store.version("x"));
        s.set("x", "2");
        System.out.println("  SET x 2        x = " + store.get("x") + "      x is "
                + "at write " + store.version("x"));
        boolean first = s.undo();
        long after = store.version("x");
        System.out.println("  undo -> " + first + "   x = " + store.get("x")
                + "      x is at write " + after);
        String second;
        try {
            second = String.valueOf(s.undo());
        } catch (ConflictException refused) {
            second = refused.getMessage();
        }
        String end = store.get("x");
        System.out.println("  undo -> " + second);
        System.out.println("                 x = " + end + "      the client "
                + "wanted x gone");

        System.out.println("the same thing by hand: what does applyAll return for "
                + "SET y 1?");
        WriteLayer<String, String> set = new WriteLayer<>();
        set.put("y", new Write<>("1", Write.NEVER));
        WriteLayer<String, String> back = store.applyAll(set);
        System.out.println("  " + Show.of(back));
        System.out.println("  it expects y where SET y 1 left it. An undo above it "
                + "that puts a value back is");
        System.out.println("  a new write with a new number, and this set is then "
                + "refused.");

        boolean ok = first && after == 3 && second.startsWith("conflict on x")
                && "1".equals(end);
        System.out.println(ok
                ? "VERDICT: PASS  the first undo left x at write " + after + ", "
                        + "the second was refused: conflict on x"
                : "VERDICT: FAIL  step 3 did not show what the page says");
    }
}
