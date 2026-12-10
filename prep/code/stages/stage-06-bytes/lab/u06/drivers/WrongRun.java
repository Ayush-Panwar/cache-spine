package lab.u06.drivers;

import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import lab.u06.steps.Withholds;

/**
 * Runs the wrong version (lab/u06/wrong/Cache.java: store the value, then find
 * out whether it fits) beside the finished cache, on the same operations, and
 * reads the invariant sheet. Two refusals. First, with the stage's own rule: a
 * value heavier than the whole budget. Second, the case of the earlier prep: an
 * update that grows, under a rule that will not give up an entry.
 */
public final class WrongRun {
    public static void main(String[] args) {
        System.out.println("1. budget 10, least recently used. a, b, c of 3 "
                + "bytes, then put big, 11 bytes");
        List<String> heardWrong = new ArrayList<>();
        lab.u06.wrong.Cache<String, String> wrong =
                new lab.u06.wrong.CacheBuilder<String, String>()
                        .capacity(10)
                        .weigher((key, value) -> value.length())
                        .listener(event -> heardWrong.add(event.toString()))
                        .build();
        wrong.put("a", "aaa");
        wrong.put("b", "bbb");
        wrong.put("c", "ccc");
        String thrown = "nothing";
        try {
            wrong.put("big", "xxxxxxxxxxx");
        } catch (IllegalStateException e) {
            thrown = e.getMessage();
        }
        List<String> sheet = Invariants.check(wrong.audit());
        System.out.println("  store, then weigh:   threw \"" + thrown + "\"");
        System.out.println("                       keys " + wrong.keys()
                + "   weight " + wrong.audit().weight);
        System.out.println("                       told: " + heardWrong);
        System.out.println("                       the sheet: " + sheet);
        boolean first = !thrown.equals("nothing") && wrong.audit().weight == 11
                && sheet.size() == 1 && sheet.get(0).startsWith("I9");

        List<String> heardRight = new ArrayList<>();
        services.Cache<String, String> right =
                new services.CacheBuilder<String, String>()
                        .capacity(10)
                        .weigher((key, value) -> value.length())
                        .listener(event -> heardRight.add(event.toString()))
                        .build();
        right.put("a", "aaa");
        right.put("b", "bbb");
        right.put("c", "ccc");
        right.put("big", "xxxxxxxxxxx");
        sheet = Invariants.check(right.audit());
        System.out.println("  decide, then mutate: rejected "
                + right.stats().rejected);
        System.out.println("                       keys " + right.keys()
                + "   weight " + right.audit().weight + "   told: " + heardRight);
        System.out.println("                       the sheet: " + sheet);
        first &= right.stats().rejected == 1 && heardRight.isEmpty()
                && sheet.isEmpty() && right.size() == 3;

        System.out.println("2. budget 10, a rule that will not give up c. a, b, "
                + "c of 3 bytes, then put a, now 8 bytes");
        heardWrong.clear();
        lab.u06.wrong.Cache<String, String> wrongKept =
                new lab.u06.wrong.CacheBuilder<String, String>()
                        .capacity(10)
                        .weigher((key, value) -> value.length())
                        .listener(event -> heardWrong.add(event.toString()))
                        .policy(() -> new Withholds<String, String>("c"))
                        .build();
        wrongKept.put("a", "aaa");
        wrongKept.put("b", "bbb");
        wrongKept.put("c", "ccc");
        thrown = "nothing";
        try {
            wrongKept.put("a", "aaaaaaaa");
        } catch (IllegalStateException e) {
            thrown = e.getMessage();
        }
        List<String> budget = Withholds.budgetLines(
                Invariants.check(wrongKept.audit()));
        System.out.println("  store, then weigh:   threw \"" + thrown + "\"");
        System.out.println("                       holds "
                + Withholds.held(wrongKept::peek, "a", "b", "c") + "   a is "
                + wrongKept.peek("a") + "   weight " + wrongKept.audit().weight);
        System.out.println("                       told: " + heardWrong);
        System.out.println("                       the sheet, on the budget: "
                + budget);
        boolean second = !thrown.equals("nothing")
                && wrongKept.audit().weight == 11 && budget.size() == 1
                && "aaaaaaaa".equals(wrongKept.peek("a"));

        heardRight.clear();
        services.Cache<String, String> rightKept =
                new services.CacheBuilder<String, String>()
                        .capacity(10)
                        .weigher((key, value) -> value.length())
                        .listener(event -> heardRight.add(event.toString()))
                        .policy(() -> new Withholds<String, String>("c"))
                        .build();
        rightKept.put("a", "aaa");
        rightKept.put("b", "bbb");
        rightKept.put("c", "ccc");
        rightKept.put("a", "aaaaaaaa");
        budget = Withholds.budgetLines(Invariants.check(rightKept.audit()));
        System.out.println("  decide, then mutate: rejected "
                + rightKept.stats().rejected);
        System.out.println("                       holds "
                + Withholds.held(rightKept::peek, "a", "b", "c") + "   a is "
                + rightKept.peek("a") + "   weight " + rightKept.audit().weight
                + "   told: " + heardRight);
        System.out.println("                       the sheet, on the budget: "
                + budget);
        second &= rightKept.stats().rejected == 1 && heardRight.isEmpty()
                && budget.isEmpty() && "aaa".equals(rightKept.peek("a"));

        System.out.println(first && second
                ? "VERDICT: PASS  wrong: 2 refusals, each at weight 11 of 10 "
                        + "(I9); finished: 2 refusals, weight "
                        + right.audit().weight
                : "VERDICT: FAIL  the wrong version did not fail the way the "
                        + "page says");
    }
}
