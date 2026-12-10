import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import models.DependencyGraph;

/**
 * Grades the ten-minute rep: DependencyGraph.order(Collection<K> keys), the
 * recompute order for a SET of changed keys. It reads the graph through add,
 * order and edges only. Seven checks; it stops at the first one that does not
 * hold and says which.
 */
public final class Absorb {
    private static int passed;
    private static final int CHECKS = 7;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of " + CHECKS
                    + " checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        } catch (RuntimeException thrown) {
            System.out.println("  NOT YET  the graph threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        }
    }

    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private static void check(String name, boolean holds, String otherwise) {
        if (!holds) throw new Wrong(name + ": " + otherwise);
        passed++;
        System.out.println("  ok  " + name);
    }

    private static void run() {
        DependencyGraph<String> graph = new DependencyGraph<>();
        graph.add("invoice", "price");
        graph.add("invoice", "total");
        graph.add("total", "price");
        graph.add("total", "tax");
        graph.add("report", "invoice");
        graph.add("label", "tax");

        check("no changed keys, or keys nothing depends on: an empty order",
                graph.order(List.<String>of()).isEmpty()
                        && graph.order(List.of("report", "label")).isEmpty(),
                "got " + graph.order(List.of("report", "label")));
        check("one changed key: the same list as order(key)",
                graph.order(List.of("price")).equals(graph.order("price")),
                "got " + graph.order(List.of("price")) + ", order(price) is "
                        + graph.order("price"));

        List<String> both = graph.order(List.of("price", "tax"));
        check("two changed keys: everything below either, each listed once",
                both.size() == 4 && new HashSet<>(both).equals(
                        Set.of("total", "invoice", "report", "label")),
                "got " + both);
        check("each key comes after everything in the list it depends on",
                both.indexOf("total") < both.indexOf("invoice")
                        && both.indexOf("invoice") < both.indexOf("report"),
                "got " + both);

        List<String> nested = graph.order(List.of("price", "total"));
        check("a changed key under another changed key is listed, "
                + "before what hangs from it",
                nested.equals(List.of("total", "invoice", "report")),
                "for price and total changed together, got " + nested);

        String before = graph.edges().toString();
        graph.order(List.of("price", "tax", "total"));
        check("asking for an order changes nothing in the graph",
                before.equals(graph.edges().toString()),
                "the edges were " + before + " and are now " + graph.edges());

        // 200 keys, each computed from up to three keys with a smaller number
        Random random = new Random(9);
        DependencyGraph<Integer> big = new DependencyGraph<>();
        List<int[]> edges = new ArrayList<>();
        for (int child = 1; child < 200; child++) {
            for (int e = 0; e < 3; e++) {
                int parent = random.nextInt(child);
                big.add(child, parent);
                edges.add(new int[] {child, parent});
            }
        }
        boolean sound = true;
        String why = "";
        for (int trial = 0; trial < 50 && sound; trial++) {
            List<Integer> changed = new ArrayList<>();
            for (int i = 0; i < 4; i++) changed.add(random.nextInt(200));
            List<Integer> order = big.order(changed);
            Set<Integer> union = new HashSet<>();
            for (Integer key : changed) union.addAll(big.order(key));
            if (order.size() != union.size()
                    || !new HashSet<>(order).equals(union)) {
                sound = false;
                why = "for " + changed + " the list has " + order.size()
                        + " keys and " + union.size() + " are below them";
            }
            for (int[] edge : edges) {
                int child = order.indexOf(edge[0]);
                int parent = order.indexOf(edge[1]);
                if (child >= 0 && parent >= 0 && parent > child) {
                    sound = false;
                    why = "for " + changed + ", " + edge[0] + " is listed "
                            + "before " + edge[1] + ", which it depends on";
                }
            }
        }
        check("on 200 keys, each computed from up to three others, 50 sets of "
                + "four changed keys",
                sound, why);
    }
}
