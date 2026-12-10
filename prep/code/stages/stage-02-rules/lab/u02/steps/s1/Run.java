package lab.u02.steps.s1;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Step 1. Unit one's cache as it stands, and a second rule asked of it: first in,
 * first out. With no seam, the only way to get it is a second cache class. This
 * program runs both on the same four operations, then reads the two source files and
 * counts what the copy had to change. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Cache<String, Integer> lru = new Cache<>(2);
        lru.put("a", 1);
        lru.put("b", 2);
        lru.get("a");
        lru.put("c", 3);
        FifoCache<String, Integer> fifo = new FifoCache<>(2);
        fifo.put("a", 1);
        fifo.put("b", 2);
        fifo.get("a");
        fifo.put("c", 3);
        System.out.println("capacity 2: put a, put b, get a, put c");
        System.out.println("  Cache (unit one's)   keys " + lru.keys()
                + "   the read saved a; b left");
        System.out.println("  FifoCache (the copy) keys " + fifo.keys()
                + "   the read saved nothing; a left");

        List<String> unitOne = Files.readAllLines(
                Path.of("../stage-01-core/services/Cache.java"));
        List<String> one = Files.readAllLines(Path.of("lab/u02/steps/s1/Cache.java"));
        List<String> two = Files.readAllLines(
                Path.of("lab/u02/steps/s1/FifoCache.java"));
        int moved = 0;
        for (int i = 0; i < Math.min(unitOne.size(), one.size()); i++) {
            if (!unitOne.get(i).equals(one.get(i))) moved++;
        }
        moved += Math.abs(unitOne.size() - one.size());
        System.out.println("Cache.java here against unit one's services/Cache.java: "
                + moved + " line differs (the package line)");

        List<String> rest = new ArrayList<>(two);
        List<String> gone = new ArrayList<>();
        for (String line : one) if (!rest.remove(line)) gone.add(line.trim());
        int ruleLines = 0;
        int renamed = 0;
        for (String line : gone) {
            if (line.contains("moveToFront")) ruleLines++;
            if (line.contains("Cache")) renamed++;
        }
        System.out.println("FifoCache.java: " + two.size() + " lines, "
                + (one.size() - gone.size()) + " of them the same text as Cache.java");
        System.out.println("  lines of Cache.java it renamed: " + renamed
                + " (the class and its constructor)");
        System.out.println("  lines of Cache.java it dropped: " + ruleLines);
        for (String line : gone) {
            if (line.contains("moveToFront")) System.out.println("    " + line);
        }

        boolean right = lru.keys().equals(List.of("a", "c"))
                && fifo.keys().equals(List.of("b", "c")) && moved == 1
                && ruleLines == 2;
        System.out.println(right
                ? "VERDICT: PASS  a second rule cost a second class: "
                        + (one.size() - gone.size()) + " lines copied to drop "
                        + ruleLines
                : "VERDICT: FAIL  the two caches did not behave as the page says");
    }
}
