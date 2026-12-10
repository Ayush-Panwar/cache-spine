//@file 14
import java.util.ArrayList;
import java.util.List;
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;
import services.Session;
import strategies.CommitAll;

/**
 * Transactions on the same core, with no capacity set: layers, nesting, two commit
 * rules, a conflict, a deadline.
 */
public class TransactMain {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).listener(event -> heard.add(event.toString()))
                .build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);

        System.out.println("a transaction's writes are its own until COMMIT");
        ann.set("x", "1");
        ann.begin();
        ann.set("x", "2");
        ann.set("y", "9");
        System.out.println("  ann, inside: x = " + ann.get("x") + ", y = "
                + ann.get("y") + "    bob: x = " + bob.get("x") + ", y = "
                + bob.get("y") + "    the listener heard: " + heard);
        ann.commit();
        System.out.println("  after COMMIT, bob: x = " + bob.get("x") + ", y = "
                + bob.get("y") + "    the listener heard: " + heard);

        System.out.println("ROLLBACK leaves the store as it was at BEGIN");
        ann.begin();
        ann.set("x", "gone");
        ann.delete("y");
        ann.rollback();
        System.out.println("  x = " + bob.get("x") + ", y = " + bob.get("y"));

        System.out.println("nested: an inner COMMIT goes to the transaction around "
                + "it");
        ann.begin();
        ann.set("a", "outer");
        ann.begin();
        ann.set("a", "inner");
        ann.set("b", "inner");
        ann.commit();
        System.out.println("  inner COMMIT: depth " + ann.depth()
                + ", ann sees a = " + ann.get("a") + ", bob sees a = "
                + bob.get("a"));
        ann.begin();
        ann.set("b", "dropped");
        ann.rollback();
        ann.commit();
        System.out.println("  inner ROLLBACK, outer COMMIT: a = " + bob.get("a")
                + ", b = " + bob.get("b"));

        System.out.println("the other rule: one COMMIT saves every open "
                + "transaction");
        Session<String, String> all = new Session<>(store, new CommitAll<>());
        all.begin();
        all.set("m", "1");
        all.begin();
        all.set("n", "2");
        all.begin();
        all.set("o", "dropped");
        all.rollback();
        System.out.println("  three BEGINs, one ROLLBACK: depth " + all.depth()
                + ", count " + all.count());
        all.commit();
        System.out.println("  one COMMIT: depth " + all.depth() + ", m = "
                + bob.get("m") + ", n = " + bob.get("n") + ", o = " + bob.get("o")
                + ", count " + all.count());
        try {
            all.rollback();
        } catch (IllegalStateException refused) {
            System.out.println("  ROLLBACK with nothing open: "
                    + refused.getMessage());
        }

        System.out.println("two sessions change the same key: the first COMMIT "
                + "wins, the second is refused whole");
        ann.begin();
        bob.begin();
        ann.set("x", "ann");
        bob.set("x", "bob");
        bob.set("z", "bob");
        ann.commit();
        try {
            bob.commit();
        } catch (ConflictException refused) {
            System.out.println("  bob's COMMIT: " + refused.getMessage());
        }
        System.out.println("  x = " + store.get("x") + ", z = " + store.get("z")
                + "   none of bob's writes went in");

        System.out.println("a time to live set inside a transaction counts from "
                + "the SET");
        ann.begin();
        ann.set("t", "short", 10);
        clock.advance(6);
        ann.commit();
        clock.advance(4);
        System.out.println("  SET at tick 0 for 10, COMMIT at 6: at tick 10, t = "
                + store.get("t"));

        System.out.println("the same sessions on a cache WITH a capacity: an entry "
                + "can be evicted under an open transaction");
        Cache<String, String> small = new CacheBuilder<String, String>().capacity(2)
                .build();
        Session<String, String> s = new Session<>(small);
        s.set("k", "1");
        s.begin();
        s.set("k", "2");
        small.put("p", "1");
        small.put("q", "1");
        System.out.println("  k was evicted by other writes: " + small.keys());
        try {
            s.commit();
        } catch (ConflictException refused) {
            System.out.println("  COMMIT: " + refused.getMessage());
        }

        System.out.println("sessions on the command line");
        CommandLoop loop = new CommandLoop(new CacheBuilder<String, String>()
                .build());
        for (String line : new String[] {"SET a 1", "BEGIN", "SET a 2", "GET a",
                "ROLLBACK", "GET a", "COMMIT"}) {
            System.out.printf("  %-10s %s%n", line, loop.run(line));
        }
    }
}
