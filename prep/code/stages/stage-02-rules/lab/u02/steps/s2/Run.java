package lab.u02.steps.s2;

import java.util.Objects;
import java.util.Random;

/**
 * Step 2. The rule is behind an interface now. Has anything a caller sees moved? The
 * same random operations go to unit one's cache (the copy in step 1) and to this
 * step's cache; every answer, every keys() and every size is compared.
 */
public final class Run {
    public static void main(String[] args) {
        final int operations = 10_000;
        Random random = new Random(11);
        lab.u02.steps.s1.Cache<Integer, Integer> before =
                new lab.u02.steps.s1.Cache<>(8);
        Cache<Integer, Integer> after = new Cache<>(8);
        int same = 0;
        int gets = 0;
        int puts = 0;
        for (int i = 0; i < operations; i++) {
            int key = random.nextInt(24);
            boolean agree;
            if (random.nextBoolean()) {
                gets++;
                agree = Objects.equals(before.get(key), after.get(key));
            } else {
                puts++;
                int value = random.nextInt(1000);
                before.put(key, value);
                after.put(key, value);
                agree = true;
            }
            if (agree && before.keys().equals(after.keys())
                    && before.size() == after.size()) {
                same++;
            }
        }
        System.out.println("capacity 8, 24 keys, " + operations
                + " random operations (" + gets + " gets, " + puts + " puts)");
        System.out.println("  unit one's cache: the list inside the cache");
        System.out.println("  this step's cache: the list inside LruPolicy");
        System.out.println("  same answer, same keys(), same size after " + same
                + " of " + operations);
        int listBefore = naming("lab/u02/steps/s1/Cache.java", "list");
        int listAfter = naming("lab/u02/steps/s2/Cache.java", "list");
        int ruleAfter = naming("lab/u02/steps/s2/Cache.java", "policy");
        System.out.println("lines of unit one's Cache that name the list: "
                + listBefore + " (the field, and " + (listBefore - 1) + " calls)");
        System.out.println("lines of this step's Cache that name the list: "
                + listAfter + "; that name the rule: " + ruleAfter);
        System.out.println(same == operations && listAfter == 0
                && ruleAfter == listBefore
                ? "VERDICT: PASS  " + ruleAfter + " lines rewritten; " + same + " of "
                        + operations + " operations agree with unit one's cache"
                : "VERDICT: FAIL  the two caches disagree after "
                        + (operations - same) + " operations");
    }

    /** How many code lines of a source file use the field of that name. */
    private static int naming(String file, String field) {
        int lines = 0;
        try {
            for (String line : java.nio.file.Files.readAllLines(
                    java.nio.file.Path.of(file))) {
                String code = line.trim();
                if (code.startsWith("*") || code.startsWith("/")) continue;
                if (code.contains(field + ".") || code.contains(" " + field + " ")
                        || code.contains(" " + field + ";")) {
                    lines++;
                }
            }
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
        return lines;
    }
}
