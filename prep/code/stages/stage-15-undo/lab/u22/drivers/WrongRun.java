package lab.u22.drivers;

import lab.u22.wrong.InverseSession;
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * The hand-written inverse (lab/u22/wrong/InverseSession.java) beside the stage's
 * session, on the same three scripts: a deadline, another client's write, and the
 * check and the act as two calls. Nothing is timed.
 */
public class WrongRun {
    public static void main(String[] args) {
        System.out.println("1. SET t v to live 10 at tick 0; DEL t at tick 4; undo."
                + " What is t at tick 50?");
        ManualClock clockA = new ManualClock();
        Cache<String, String> a = new CacheBuilder<String, String>().clock(clockA)
                .build();
        InverseSession<String, String> wrongA = new InverseSession<>(a);
        wrongA.set("t", "v", 10);
        clockA.advance(4);
        wrongA.delete("t");
        wrongA.undo();
        clockA.advance(46);
        String wrongT = a.get("t");
        ManualClock clockB = new ManualClock();
        Cache<String, String> b = new CacheBuilder<String, String>().clock(clockB)
                .build();
        Session<String, String> rightB = new Session<>(b);
        rightB.set("t", "v", 10);
        clockB.advance(4);
        rightB.delete("t");
        rightB.undo();
        clockB.advance(46);
        String rightT = b.get("t");
        System.out.println("   the hand-written inverse:  t = " + wrongT
                + "      it put back a value and lost the deadline");
        System.out.println("   the stage's session:       t = " + rightT);

        System.out.println("2. ann: SET shared mine. bob: SET shared theirs. ann: "
                + "undo. What is shared?");
        Cache<String, String> c = new CacheBuilder<String, String>().build();
        InverseSession<String, String> wrongC = new InverseSession<>(c);
        wrongC.set("shared", "mine", Cache.NO_TTL);
        c.put("shared", "theirs");
        wrongC.undo();
        String wrongShared = c.get("shared");
        Cache<String, String> d = new CacheBuilder<String, String>().build();
        Session<String, String> rightD = new Session<>(d);
        rightD.set("shared", "mine");
        new Session<>(d).set("shared", "theirs");
        String refused;
        try {
            refused = "" + rightD.undo();
        } catch (ConflictException conflict) {
            refused = "refused";
        }
        String rightShared = d.get("shared");
        System.out.println("   the hand-written inverse:  shared = " + wrongShared
                + "    bob's write is gone and nobody was told why");
        System.out.println("   the stage's session:       shared = " + rightShared
                + "  the undo was " + refused);

        System.out.println("3. how many times does one SET take the cache's lock?");
        System.out.println("   the hand-written inverse:  2 calls, peek and then "
                + "put: a write can land between,");
        System.out.println("                              and the remembered old "
                + "value is then not what the put overwrote");
        System.out.println("   the stage's session:       1 call, applyAll, which "
                + "returns what it overwrote, under one lock");

        boolean ok = "v".equals(wrongT) && rightT == null && wrongShared == null
                && "theirs".equals(rightShared) && refused.equals("refused");
        System.out.println(ok
                ? "VERDICT: PASS  the inverse kept an expired value "
                        + "alive and erased another client's write"
                : "VERDICT: FAIL  the wrong version did not fail the way the page "
                        + "says");
    }
}
