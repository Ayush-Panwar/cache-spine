import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;

/**
 * The oracle for the first thirty minutes of the round: one or more checks for each
 * numbered requirement line, through what a caller can see and nothing else
 * (the constructor, open, visit, count, urls). It runs every check and names each
 * one that does not hold. The number in front of a check is its requirement line.
 */
public final class GradeCore {
    /** How the oracle is handed a keeper, so the twist can run these checks again. */
    public interface Make {
        TabKeeper of(int limit);
    }

    interface Body {
        /** Null when the check holds; otherwise what was seen instead. */
        String run() throws Exception;
    }

    static int total;
    static int passed;
    static String firstWrong;

    public static void main(String[] args) {
        System.out.println("the core, through new TabKeeper(limit)");
        run(TabKeeper::new);
        verdict("requirement checks");
    }

    static void verdict(String what) {
        if (passed != total) {
            System.out.println("the first that does not hold: " + firstWrong);
        }
        System.out.println((passed == total ? "VERDICT: PASS  " : "VERDICT: FAIL  ")
                + passed + " of " + total + " " + what + " hold");
    }

    static void check(String name, Body body) {
        String wrong;
        try {
            wrong = body.run();
        } catch (Throwable thrown) {
            wrong = "it threw " + thrown;
        }
        total++;
        if (wrong == null) {
            passed++;
            System.out.println("  ok       " + name);
        } else {
            if (firstWrong == null) firstWrong = name;
            System.out.println("  NOT YET  " + name);
            StringBuilder row = new StringBuilder();
            for (String word : wrong.split(" ")) {
                if (row.length() + word.length() > 80) {
                    System.out.println("           " + row.toString().trim());
                    row.setLength(0);
                }
                row.append(word).append(' ');
            }
            System.out.println("           " + row.toString().trim());
        }
    }

    static boolean refuses(Runnable call) {
        try {
            call.run();
            return false;
        } catch (IllegalArgumentException refused) {
            return true;
        }
    }

    static void run(Make make) {
        check("1 a page that is not in memory is null", () -> {
            TabKeeper tabs = make.of(2);
            return tabs.visit("a") == null && tabs.count() == 0 ? null
                    : "an empty keeper answered " + tabs.visit("a") + ", count "
                            + tabs.count();
        });
        check("1 what was opened is what a visit returns", () -> {
            TabKeeper tabs = make.of(2);
            tabs.open("a", "page a");
            tabs.open("b", "page b");
            return "page a".equals(tabs.visit("a")) && "page b".equals(tabs.visit("b"))
                    && tabs.count() == 2 ? null
                    : "after open a, open b: visit a is " + tabs.visit("a")
                            + ", visit b is " + tabs.visit("b");
        });
        check("2 a new url into a full keeper drops the tab not looked at for"
                + " longest", () -> {
            TabKeeper tabs = make.of(2);
            tabs.open("a", "1");
            tabs.open("b", "2");
            tabs.open("c", "3");
            return tabs.count() == 2 && tabs.visit("a") == null
                    && tabs.visit("b") != null && tabs.visit("c") != null ? null
                    : "after open a, b, c at limit 2 it holds " + tabs.urls();
        });
        check("3 a visit is a look", () -> {
            TabKeeper tabs = make.of(2);
            tabs.open("a", "1");
            tabs.open("b", "2");
            tabs.visit("a");
            tabs.open("c", "3");
            return tabs.visit("b") == null && tabs.visit("a") != null ? null
                    : "after open a, b, visit a, open c it holds " + tabs.urls()
                            + "; b should have left";
        });
        check("3 an open of a kept url replaces the page, is a look, drops nobody",
                () -> {
            TabKeeper tabs = make.of(2);
            tabs.open("a", "1");
            tabs.open("b", "2");
            tabs.open("b", "20");
            if (!tabs.urls().equals(List.of("a", "b"))) {
                return "open a, open b, open b again at limit 2 left " + tabs.urls()
                        + "; nobody should have left";
            }
            tabs.open("a", "10");
            tabs.open("c", "3");
            return tabs.visit("b") == null && "10".equals(tabs.visit("a")) ? null
                    : "then open c: it holds " + tabs.urls() + ", visit a is "
                            + tabs.visit("a") + "; b should have left, a is 10";
        });
        check("4 no call walks the tabs: 200,000 calls at a limit of 50,000 inside"
                + " two seconds", () -> scale(make.of(50_000)));
        check("5 a limit below 1 is refused", () ->
                refuses(() -> make.of(0)) && refuses(() -> make.of(-1)) ? null
                        : "a keeper with a limit of 0 or -1 was built; "
                                + "IllegalArgumentException expected");
        check("5 a null url and a null page are refused, and nothing changes", () -> {
            TabKeeper tabs = make.of(2);
            tabs.open("a", "1");
            tabs.open("b", "2");
            boolean both = refuses(() -> tabs.open(null, "x"))
                    && refuses(() -> tabs.open("a", null));
            if (!both) return "open(null, x) or open(a, null) was accepted";
            return tabs.count() == 2 && "1".equals(tabs.visit("a")) ? null
                    : "after two refused opens: count " + tabs.count()
                            + ", visit a is " + tabs.visit("a");
        });
        check("6 urls() lists the next to be dropped first", () -> {
            TabKeeper tabs = make.of(3);
            tabs.open("a", "1");
            tabs.open("b", "2");
            tabs.open("c", "3");
            tabs.visit("a");
            return tabs.urls().equals(List.of("b", "c", "a")) && tabs.count() == 3
                    ? null
                    : "after open a, b, c, visit a: urls() is " + tabs.urls()
                            + ", expected [b, c, a]";
        });
        check("1-3, 6 20,000 seeded calls agree with a model at every step",
                () -> replay(make.of(8)));
    }

    /** Every call is timed as a whole; the time is never printed, only the verdict. */
    static String scale(TabKeeper tabs) {
        long start = System.nanoTime();
        long limit = 2_000_000_000L;
        Random random = new Random(17);
        for (int i = 0; i < 200_000; i++) {
            if (i < 50_000 || i % 2 == 0) {
                tabs.open("u" + i, "p");
            } else {
                tabs.visit("u" + (i - random.nextInt(60_000)));
            }
            if (i % 500 == 0 && System.nanoTime() - start > limit) {
                return "two seconds were over before the 200,000 calls were done;"
                        + " something walks the tabs on every call";
            }
        }
        return tabs.count() == 50_000 ? null
                : "it holds " + tabs.count() + " pages at a limit of 50,000";
    }

    /** The model: a LinkedHashMap in access order, which cannot be wrong here. */
    static String replay(TabKeeper tabs) {
        LinkedHashMap<String, String> model = new LinkedHashMap<>(16, 0.75f, true) {
            protected boolean removeEldestEntry(Map.Entry<String, String> eldest) {
                return size() > 8;
            }
        };
        Random random = new Random(2023);
        for (int i = 1; i <= 20_000; i++) {
            String url = "u" + random.nextInt(14);
            if (random.nextInt(3) == 0) {
                tabs.open(url, "p" + i);
                model.put(url, "p" + i);
            } else {
                String mine = tabs.visit(url);
                String right = model.get(url);
                if (!Objects.equals(mine, right)) {
                    return "call " + i + ", visit " + url + ": " + mine
                            + " where the model has " + right;
                }
            }
            if (tabs.count() != model.size()
                    || !tabs.urls().equals(new ArrayList<>(model.keySet()))) {
                return "call " + i + ": urls() is " + tabs.urls()
                        + " where the model has " + model.keySet();
            }
        }
        return null;
    }
}
