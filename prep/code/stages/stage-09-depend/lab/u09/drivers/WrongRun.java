package lab.u09.drivers;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import models.Audit;

/**
 * The same six lines on two caches. One is the stage's. The other is the stage's
 * cache over lab/u09/wrong/DependencyGraph.java, whose test for a cycle looks one
 * edge back. Three entries, each declared on the next, and the third edge closes
 * the ring.
 */
public final class WrongRun {
    /** What both caches are asked, so the six lines are written once. */
    interface Subject {
        void put(String key, int value);

        void depend(String child, String parent);

        Integer peek(String key);

        List<String> keys();

        Audit<String> audit();
    }

    public static void main(String[] args) {
        lab.u09.wrong.Cache<String, Integer> wrong =
                new lab.u09.wrong.CacheBuilder<String, Integer>().capacity(10)
                .build();
        services.Cache<String, Integer> right =
                new services.CacheBuilder<String, Integer>().capacity(10).build();
        List<String> wrongSheet = run("looks one edge back", new Subject() {
            public void put(String key, int value) {
                wrong.put(key, value);
            }

            public void depend(String child, String parent) {
                wrong.addDependency(child, parent);
            }

            public Integer peek(String key) {
                return wrong.peek(key);
            }

            public List<String> keys() {
                return wrong.keys();
            }

            public Audit<String> audit() {
                return wrong.audit();
            }
        });
        Integer wrongTotal = wrong.peek("total");
        List<String> rightSheet = run("this stage", new Subject() {
            public void put(String key, int value) {
                right.put(key, value);
            }

            public void depend(String child, String parent) {
                right.addDependency(child, parent);
            }

            public Integer peek(String key) {
                return right.peek(key);
            }

            public List<String> keys() {
                return right.keys();
            }

            public Audit<String> audit() {
                return right.audit();
            }
        });
        boolean shown = wrongTotal != null && wrongTotal == 118
                && wrongSheet.size() == 3 && rightSheet.isEmpty()
                && right.peek("total") == null;
        Out.line(shown
                ? "VERDICT: PASS  one edge back let in a ring of "
                        + wrongSheet.size() + " and served total at 118; this "
                        + "stage refused it"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    private static List<String> run(String name, Subject cache) {
        Out.line(name);
        cache.put("price", 100);
        cache.put("total", 118);
        cache.put("invoice", 128);
        cache.depend("total", "price");
        cache.depend("invoice", "total");
        List<String> edges = new ArrayList<>();
        edges.add(edge(cache, "price", "total"));
        edges.add(edge(cache, "price", "invoice"));
        Out.line("  price from total      " + edges.get(0));
        Out.line("  price from invoice    " + edges.get(1));
        cache.put("price", 200);
        Out.line("  put price=200         keys " + cache.keys()
                + "   total reads as " + cache.peek("total") + ", invoice as "
                + cache.peek("invoice"));
        List<String> sheet = Invariants.check(cache.audit());
        if (sheet.isEmpty()) Out.line("  the sheet: []");
        for (String line : sheet) Out.line("  the sheet: " + line);
        return sheet;
    }

    private static String edge(Subject cache, String child, String parent) {
        try {
            cache.depend(child, parent);
            return "accepted";
        } catch (IllegalStateException refused) {
            return "refused";
        }
    }
}
