package lab.u21.steps.s4;

import lab.u21.steps.Out;
import models.ManualClock;

/**
 * Step 4: the write carries a deadline, fixed at the SET. Then the gap: two
 * sessions each read a counter and write it back plus one; both commits go in and
 * one of the two increments is lost.
 */
public class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);

        Out.line("SET t short, to live 10 ticks, at tick 0; COMMIT at tick 6");
        ann.begin();
        ann.set("t", "short", 10);
        clock.advance(6);
        ann.commit();
        clock.advance(3);
        String atNine = store.get("t");
        clock.advance(1);
        String atTen = store.get("t");
        Out.line("  tick 9: t = " + atNine + "; tick 10: t = " + atTen);

        Out.line("SET u short, to live 10 ticks, at tick 10; still open at tick 22");
        ann.begin();
        ann.set("u", "short", 10);
        clock.advance(12);
        String own = ann.get("u");
        ann.commit();
        Out.line("  ann reads u = " + own + "; after the COMMIT the store holds "
                + "u = " + store.get("u") + ", keys " + store.keys());
        boolean deadline = "short".equals(atNine) && atTen == null && own == null
                && store.keys().isEmpty();

        Out.line("a counter: ann and bob each read it and write back one more");
        ann.set("hits", "10");
        ann.begin();
        bob.begin();
        int a = Integer.parseInt(ann.get("hits"));
        int b = Integer.parseInt(bob.get("hits"));
        ann.set("hits", String.valueOf(a + 1));
        bob.set("hits", String.valueOf(b + 1));
        bob.set("seen-by", "bob");
        ann.commit();
        String second;
        try {
            bob.commit();
            second = "accepted";
        } catch (RuntimeException refused) {
            second = "refused: " + refused.getMessage();
        }
        Out.line("  both read " + a + "; ann's COMMIT accepted, bob's COMMIT "
                + second);
        Out.line("  hits = " + store.get("hits") + " after two increments of 10");
        boolean lost = "11".equals(store.get("hits")) && second.equals("accepted");
        Out.line(deadline && lost
                ? "VERDICT: PASS  t lived 10 ticks from its SET; but two "
                        + "increments of 10 left 11"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
