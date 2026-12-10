import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * The checks of the first-user-seen-once card. FirstOnce is the class you write,
 * in the default package:
 *
 *   new FirstOnce()
 *   void visit(String user)
 *   String firstOnce()
 *   List<String> waiting()
 *
 * The cache in this folder has one method the final cache does not: eldest().
 */
public class Grade {
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
    }

    public static void main(String[] args) {
        try {
            run();
        } catch (RuntimeException e) {
            failed++;
            System.out.println("FAIL  a check threw " + e);
        }
        System.out.println(failed == 0
                ? "VERDICT: PASS  " + passed + " of " + passed + " checks"
                : "VERDICT: FAIL  " + failed + " of " + (passed + failed)
                        + " checks failed");
    }

    private static void run() {
        FirstOnce visits = new FirstOnce();
        check("1  nobody has visited: null", visits.firstOnce() == null,
                "" + visits.firstOnce());
        visits.visit("ann");
        visits.visit("bob");
        visits.visit("cy");
        check("2  three visitors, each once: the earliest",
                "ann".equals(visits.firstOnce()), "" + visits.firstOnce());
        visits.visit("ann");
        check("3  the earliest comes back: the next one is first",
                "bob".equals(visits.firstOnce()), "" + visits.firstOnce());
        visits.visit("cy");
        check("4  one taken from the middle: the order of the rest holds",
                visits.waiting().equals(List.of("bob")), "" + visits.waiting());
        visits.visit("ann");
        check("5  a third visit does not bring a user back",
                "bob".equals(visits.firstOnce())
                        && visits.waiting().equals(List.of("bob")),
                "" + visits.waiting());
        visits.visit("bob");
        check("6  everybody has come back: null", visits.firstOnce() == null,
                "" + visits.firstOnce());
        visits.visit("ann");
        visits.visit("ann");
        visits.visit("dee");
        check("7  a fourth and fifth visit change nothing; a new user is first",
                visits.waiting().equals(List.of("dee")), "" + visits.waiting());

        // the same thing, counted the slow way, on 20,000 seeded visits
        Random random = new Random(16);
        FirstOnce big = new FirstOnce();
        Map<String, Integer> counts = new LinkedHashMap<>();
        boolean agree = true;
        String first = "";
        for (int i = 0; i < 20000 && agree; i++) {
            String user = "u" + random.nextInt(600);
            big.visit(user);
            counts.merge(user, 1, Integer::sum);
            if (i % 50 != 0) continue;
            List<String> expected = new ArrayList<>();
            for (Map.Entry<String, Integer> e : counts.entrySet()) {
                if (e.getValue() == 1) expected.add(e.getKey());
            }
            String want = expected.isEmpty() ? null : expected.get(0);
            String got = big.firstOnce();
            agree = expected.equals(big.waiting())
                    && (want == null ? got == null : want.equals(got));
            if (!agree) {
                first = "visit " + (i + 1) + ": " + big.waiting().size()
                        + " waiting, not " + expected.size();
            }
        }
        check("8  20,000 seeded visits agree with a plain count",
                agree, first);
    }
}
