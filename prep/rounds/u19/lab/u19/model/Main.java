import services.Cache;

/*
 * REQUIREMENTS (agreed in the first minutes of the round)
 *  1. get and put in O(1). A miss is null. At capacity the least recently used
 *     entry leaves. A read and an update both count as a use.
 *  2. addDependency(child, parent): child is computed from parent. Both must be
 *     in the cache, or the call is refused.
 *  3. An edge that would close a cycle is refused, and nothing changes.
 *  4. order(key): every entry computed from key, directly or not, each one after
 *     everything it is computed from.
 *  5. A value changes: everything computed from it leaves. The entry itself
 *     stays, and so do its own edges upward.
 *  6. An entry that leaves takes with it everything computed from it, and its
 *     edges are forgotten.
 *  7. (asked later) skipParents: an entry that others are computed from is
 *     never the victim of an eviction.
 * OUT OF SCOPE (said, not built): threads, expiry, computing a dropped entry
 *     again, a choice of eviction rule.
 *
 * LEDGER
 *  models/Node             one entry: key, value, two links
 *  models/NodeList         the order of use, a ring through one dummy head
 *  models/DependencyGraph  who is computed from whom; refuses a cycle; order(key)
 *  services/Cache          the map, the list, the graph; one way out, exit()
 */
// lab/u19/run-all.sh records this demo in lab/u19/runs/demo-model.txt
public class Main {
    private static int lines;
    private static int held;

    public static void main(String[] args) {
        // 1
        Cache<String, String> lru = new Cache<>(2);
        lru.put("a", "1");
        lru.put("b", "2");
        lru.get("a");
        lru.put("c", "3");
        show(1, "put a, put b, get a, put c, at capacity 2",
                "keys " + lru.keys() + ", get(b) = " + lru.get("b"),
                lru.keys().toString().equals("[a, c]"));

        // the sheet used for 2 to 5: total = subtotal + tax, and so on
        Cache<String, String> sheet = new Cache<>(8);
        String[] cells = {"price", "qty", "subtotal", "tax", "total"};
        for (String key : cells) sheet.put(key, key + "@1");
        sheet.addDependency("subtotal", "price");
        sheet.addDependency("subtotal", "qty");
        sheet.addDependency("tax", "subtotal");
        sheet.addDependency("total", "subtotal");
        sheet.addDependency("total", "tax");

        // 2
        String ghost = refused(() -> sheet.addDependency("total", "discount"));
        show(2, "addDependency(total, discount), and discount is not cached",
                ghost, ghost.startsWith("refused"));

        // 3
        String cycle = refused(() -> sheet.addDependency("price", "total"));
        show(3, "addDependency(price, total), and total is computed from price",
                cycle + "; order(price) is still " + sheet.order("price"),
                cycle.startsWith("refused") && sheet.order("price").toString()
                        .equals("[subtotal, tax, total]"));

        // 4
        show(4, "order(price), order(tax), order(total)",
                sheet.order("price") + ", " + sheet.order("tax") + ", "
                        + sheet.order("total"),
                sheet.order("tax").toString().equals("[total]")
                        && sheet.order("total").isEmpty());

        // 5
        sheet.put("price", "price@2");
        show(5, "put(price) again",
                "keys " + sheet.keys() + ", order(price) = "
                        + sheet.order("price"),
                sheet.keys().toString().equals("[qty, price]"));

        // 6
        Cache<String, String> cascade = new Cache<>(3);
        cascade.put("a", "1");
        cascade.put("b", "2");
        cascade.put("c", "3");
        cascade.addDependency("b", "a");
        cascade.put("d", "4");
        show(6, "put a, b, c; b depends on a; put d, at capacity 3",
                "keys " + cascade.keys(),
                cascade.keys().toString().equals("[c, d]"));

        // 7
        Cache<String, String> skip = new Cache<>(3, true);
        skip.put("a", "1");
        skip.put("b", "2");
        skip.put("c", "3");
        skip.addDependency("b", "a");
        skip.put("d", "4");
        show(7, "the same four puts and the same edge, with skipParents",
                "keys " + skip.keys(),
                skip.keys().toString().equals("[a, c, d]"));

        System.out.println(held == lines
                ? "VERDICT: PASS  " + held + " of " + lines
                        + " requirement lines shown to hold"
                : "VERDICT: FAIL  " + (lines - held) + " of " + lines
                        + " requirement lines did not hold");
    }

    private static void show(int requirement, String did, String saw,
            boolean holds) {
        lines++;
        if (holds) held++;
        System.out.println(requirement + ". " + did);
        System.out.println("   -> " + saw);
        System.out.println("   " + (holds ? "as required" : "NOT as required"));
    }

    private static String refused(Runnable call) {
        try {
            call.run();
            return "accepted";
        } catch (IllegalStateException e) {
            return "refused (" + e.getMessage() + ")";
        }
    }
}
