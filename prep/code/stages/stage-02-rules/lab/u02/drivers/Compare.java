package lab.u02.drivers;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import services.Cache;
import strategies.Policies;

/**
 * The four rules of the finished stage on one sequence of operations, capacity 3.
 * One row per operation, one column per rule; a put that evicted names its victim.
 * The victims come from the rule being told onRemove, never from this program.
 */
public final class Compare {
    private static final String[] RULES = {"LRU", "LFU", "FIFO", "CLOCK"};
    private static final String[] OPS = {"put a", "put b", "put c", "get c", "get a",
        "put d", "put e", "get c", "put f", "put g"};

    public static void main(String[] args) {
        List<List<String>> columns = new ArrayList<>();
        List<String> ends = new ArrayList<>();
        Set<String> distinct = new LinkedHashSet<>();
        for (String name : RULES) {
            Spy<String, Integer> spy = new Spy<>(Policies.byName(name));
            Cache<String, Integer> cache = new Cache<>(3, spy);
            List<String> column = new ArrayList<>();
            for (String op : OPS) {
                String key = op.substring(4);
                int before = spy.removed.size();
                String cell = "";
                if (op.startsWith("put")) {
                    cache.put(key, 1);
                    if (spy.removed.size() > before) {
                        cell = "evicts " + spy.removed.get(before);
                    }
                } else {
                    cell = cache.get(key) == null ? "miss" : "hit";
                }
                column.add(cell);
            }
            columns.add(column);
            ends.add(String.join("", new java.util.TreeSet<>(spy.nodes.keySet())));
            distinct.add(String.join(" ", spy.removed));
        }
        System.out.printf("%-8s", "");
        for (String name : RULES) System.out.printf("%-12s", name);
        System.out.println();
        for (int i = 0; i < OPS.length; i++) {
            System.out.printf("%-8s", OPS[i]);
            for (List<String> column : columns) System.out.printf("%-12s", column.get(i));
            System.out.println();
        }
        System.out.printf("%-8s", "holds");
        for (String end : ends) System.out.printf("%-12s", end);
        System.out.println();
        System.out.println(distinct.size() == RULES.length
                ? "VERDICT: PASS  " + RULES.length + " rules, " + OPS.length
                        + " operations, " + distinct.size()
                        + " different lists of victims"
                : "VERDICT: FAIL  two rules evicted the same entries in the same "
                        + "order: only " + distinct.size() + " different lists");
    }
}
