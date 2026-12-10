import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;

/**
 * The oracle after the twist. It runs every check of the core again, twice (through
 * the old constructor and through the name "LRU"), because a change that breaks what
 * already worked is the commonest way this round is lost. Then the checks of the two
 * new requirement lines, 7 and 8, through new TabKeeper(limit, "LFU").
 */
public final class GradeTwist {
    public static void main(String[] args) {
        System.out.println("the core again, through new TabKeeper(limit)");
        GradeCore.run(TabKeeper::new);
        System.out.println("the core again, through new TabKeeper(limit, \"LRU\")");
        GradeCore.run(limit -> new TabKeeper(limit, "LRU"));
        System.out.println("the twist, through new TabKeeper(limit, \"LFU\")");
        lfu();
        GradeCore.verdict("requirement checks");
    }

    private static TabKeeper lfu(int limit) {
        return new TabKeeper(limit, "LFU");
    }

    /** Which pages are kept, in any order: the order is its own check. */
    private static boolean holds(TabKeeper tabs, String... urls) {
        return new HashSet<>(tabs.urls()).equals(Set.of(urls));
    }

    private static void lfu() {
        GradeCore.check("7 the tab looked at least often is dropped", () -> {
            TabKeeper tabs = lfu(2);
            tabs.open("a", "1");
            tabs.visit("a");
            tabs.visit("a");
            tabs.open("b", "2");
            tabs.open("c", "3");
            return tabs.visit("b") == null && tabs.visit("a") != null ? null
                    : "after open a, visit a twice, open b, open c at limit 2 it"
                            + " holds " + tabs.urls() + "; b (one look) should"
                            + " have left";
        });
        GradeCore.check("7 among equals, the one not looked at for longest", () -> {
            TabKeeper tabs = lfu(3);
            tabs.open("a", "1");
            tabs.open("b", "2");
            tabs.open("c", "3");
            tabs.open("d", "4");
            if (tabs.visit("a") != null) {
                return "open a, b, c, d at limit 3: a should have left, it holds "
                        + tabs.urls();
            }
            tabs.visit("b");
            tabs.open("e", "5");
            return holds(tabs, "b", "d", "e") ? null
                    : "then visit b, open e: it holds " + tabs.urls()
                            + ", expected b, d and e (c left)";
        });
        GradeCore.check("7 an open of a kept url is a look", () -> {
            TabKeeper tabs = lfu(2);
            tabs.open("a", "1");
            tabs.open("a", "10");
            tabs.open("b", "2");
            tabs.open("c", "3");
            return tabs.visit("b") == null && "10".equals(tabs.visit("a")) ? null
                    : "after open a, open a, open b, open c at limit 2 it holds "
                            + tabs.urls() + "; b should have left";
        });
        GradeCore.check("7 a new tab starts at one look and can be the next to go",
                () -> {
            TabKeeper tabs = lfu(2);
            tabs.open("a", "1");
            tabs.visit("a");
            tabs.open("b", "2");
            tabs.visit("b");
            tabs.open("c", "3");
            tabs.open("d", "4");
            return holds(tabs, "b", "d") ? null
                    : "a and b looked at twice, then open c, open d at limit 2: it"
                            + " holds " + tabs.urls() + ", expected b and d";
        });
        GradeCore.check("7 a dropped tab's count is forgotten", () -> {
            TabKeeper tabs = lfu(2);
            tabs.open("a", "1");
            tabs.visit("a");
            tabs.visit("a");
            tabs.open("b", "2");
            for (int i = 0; i < 3; i++) tabs.visit("b");
            tabs.open("c", "3");
            tabs.open("a", "1 again");
            tabs.visit("a");
            tabs.open("d", "4");
            return holds(tabs, "b", "d") ? null
                    : "a came back after being dropped and should count from one:"
                            + " it holds " + tabs.urls() + ", expected b and d";
        });
        GradeCore.check("6, 7 urls() lists the next to be dropped first", () -> {
            TabKeeper tabs = lfu(3);
            tabs.open("a", "1");
            tabs.open("b", "2");
            tabs.open("c", "3");
            tabs.visit("a");
            tabs.visit("a");
            tabs.visit("b");
            return tabs.urls().equals(List.of("c", "b", "a")) ? null
                    : "a looked at 3 times, b twice, c once: urls() is "
                            + tabs.urls() + ", expected [c, b, a]";
        });
        GradeCore.check("8 a rule name nobody knows is refused", () ->
                GradeCore.refuses(() -> new TabKeeper(2, "NEWEST")) ? null
                        : "new TabKeeper(2, \"NEWEST\") was built; "
                                + "IllegalArgumentException expected");
        GradeCore.check("4, 7 no call walks the tabs: 200,000 calls at a limit of"
                + " 50,000 inside two seconds", () -> GradeCore.scale(lfu(50_000)));
        GradeCore.check("7 20,000 seeded calls agree with a model at every step",
                () -> replay(lfu(8)));
    }

    /**
     * The model: for each url its count and the time of its last look, and a walk
     * over all of them to find who leaves. Slow, and too plain to be wrong.
     */
    private static String replay(TabKeeper tabs) {
        Map<String, String> page = new HashMap<>();
        Map<String, long[]> use = new HashMap<>();   // {count, time of last look}
        Random random = new Random(2022);
        for (int i = 1; i <= 20_000; i++) {
            String url = "u" + random.nextInt(14);
            if (random.nextInt(3) == 0) {
                tabs.open(url, "p" + i);
                if (!page.containsKey(url) && page.size() == 8) {
                    String gone = order(use).get(0);
                    page.remove(gone);
                    use.remove(gone);
                }
                page.put(url, "p" + i);
                long[] u = use.computeIfAbsent(url, key -> new long[2]);
                u[0]++;
                u[1] = i;
            } else {
                String mine = tabs.visit(url);
                String right = page.get(url);
                if (right != null) {
                    use.get(url)[0]++;
                    use.get(url)[1] = i;
                }
                if (!Objects.equals(mine, right)) {
                    return "call " + i + ", visit " + url + ": " + mine
                            + " where the model has " + right;
                }
            }
            if (tabs.count() != page.size() || !tabs.urls().equals(order(use))) {
                return "call " + i + ": urls() is " + tabs.urls()
                        + " where the model has " + order(use);
            }
        }
        return null;
    }

    private static List<String> order(Map<String, long[]> use) {
        List<String> urls = new ArrayList<>(use.keySet());
        urls.sort((x, y) -> use.get(x)[0] != use.get(y)[0]
                ? Long.compare(use.get(x)[0], use.get(y)[0])
                : Long.compare(use.get(x)[1], use.get(y)[1]));
        return urls;
    }
}
