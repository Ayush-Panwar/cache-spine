/**
 * The grader of the ladder round.
 *
 *   java Grade 3      runs the requirement lines of parts 1, 2 and 3, in that order
 *
 * Every earlier part is run again, unchanged, against the code as it is now. Each part
 * is a class Part1 .. Part4 with one method run(Check); only the parts asked for are
 * compiled, so a store that has no scan yet can still be graded on part 1. It ends in
 * one VERDICT line.
 *
 * lab/run-all.sh records it (through grade.sh) on the model answer as
 * lab/runs/model-part1.txt, model-part2.txt, model-part3.txt and model-part4.txt,
 * and on the two wrong answers as lab/runs/wrong-part3.txt and wrong-part4.txt.
 */
public class Grade {
    public static void main(String[] args) throws Exception {
        int upTo = Integer.parseInt(args[0]);
        Check check = new Check();
        int failedEarlier = 0;
        for (int part = 1; part <= upTo; part++) {
            System.out.println(part < upTo
                    ? "part " + part + ", run again:" : "part " + part + ":");
            Class.forName("Part" + part).getMethod("run", Check.class).invoke(null, check);
            if (part < upTo) failedEarlier = check.failed;
        }
        int all = check.passed + check.failed;
        if (check.failed == 0) {
            System.out.println("VERDICT: PASS  part " + upTo + ": " + all + " of " + all
                    + " requirement lines hold" + (upTo == 1 ? "" : ", parts 1 to " + upTo));
        } else {
            System.out.println("VERDICT: FAIL  part " + upTo + ": " + check.failed + " of "
                    + all + " lines do not hold, " + failedEarlier
                    + " of them in an earlier part");
        }
    }
}
