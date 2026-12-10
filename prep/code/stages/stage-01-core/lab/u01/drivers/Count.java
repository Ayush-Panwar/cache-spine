package lab.u01.drivers;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/**
 * Counts lines in the step files, so the page does not count them by eye.
 *   Count branches   lines that handle an empty end of the list (an else), steps 4, 5
 *   Count pointers   lines of Cache that read or write .prev or .next, steps 5, 6
 * Run from the stage root.
 */
public final class Count {
    public static void main(String[] args) throws Exception {
        if (args[0].equals("branches")) {
            long before = count("s4", "else ");
            long after = count("s5", "else ");
            System.out.println("lines of Cache that exist for an empty end of the list "
                    + "(each one an else)");
            System.out.println("  step 4, head and tail may be null    " + before);
            System.out.println("  step 5, one sentinel                 " + after);
            System.out.println(before == 3 && after == 0
                    ? "VERDICT: PASS  3 special cases in step 4, none in step 5"
                    : "VERDICT: FAIL  the counts are not what the page says");
        } else {
            long before = count("s5", ".prev") + count("s5", ".next")
                    - both("s5");
            long after = count("s6", ".prev") + count("s6", ".next") - both("s6");
            System.out.println("lines of Cache that read or write .prev or .next");
            System.out.println("  step 5, the list inside Cache        " + before);
            System.out.println("  step 6, the list in NodeList         " + after);
            System.out.println(before > 0 && after == 0
                    ? "VERDICT: PASS  " + before + " lines of pointer work left Cache; "
                            + "none is left in it"
                    : "VERDICT: FAIL  the counts are not what the page says");
        }
    }

    private static List<String> lines(String step) throws Exception {
        return Files.readAllLines(Path.of("lab/u01/steps", step, "Cache.java"));
    }

    private static long count(String step, String what) throws Exception {
        return lines(step).stream().filter(line -> code(line).contains(what)).count();
    }

    private static long both(String step) throws Exception {
        return lines(step).stream().filter(line -> code(line).contains(".prev")
                && code(line).contains(".next")).count();
    }

    /** The line without its comment. */
    private static String code(String line) {
        String trimmed = line.trim();
        if (trimmed.startsWith("/**") || trimmed.startsWith("*")) return "";
        int at = line.indexOf("//");
        return at < 0 ? line : line.substring(0, at);
    }
}
