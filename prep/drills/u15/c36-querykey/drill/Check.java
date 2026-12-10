import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import models.QueryKey;
import services.Cache;

/**
 * Grades card C36, the key that is a query: models.QueryKey(String resource,
 * Map<String, String> filters, int page), used as the K of an unchanged Cache.
 * grade.sh runs it on your folder. run-all.sh records it on the reference answer
 * into runs/reference.txt and on the wrong version into runs/wrong.txt.
 */
public final class Check {
    static int passed;
    static int failed;

    static void check(String what, Object got, Object want) {
        boolean ok = Objects.equals(got, want);
        if (ok) passed++; else failed++;
        System.out.println((ok ? "  ok     " : "  WRONG  ") + what);
        System.out.println("             " + got
                + (ok ? "" : "   (expected " + want + ")"));
    }

    public static void main(String[] args) throws Exception {
        try {
            checks();
        } catch (Throwable thrown) {
            failed++;
            System.out.println("  WRONG  it threw " + thrown);
        }
        System.out.println("VERDICT: " + (failed == 0 ? "PASS" : "FAIL") + "  "
                + passed + " of " + (passed + failed) + " checks");
    }

    static Map<String, String> filters(String... pairs) {
        Map<String, String> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) map.put(pairs[i], pairs[i + 1]);
        return map;
    }

    static void checks() {
        Cache<QueryKey, String> c = new Cache<>(10);
        Map<String, String> asked = filters("city", "Pune", "type", "flat");
        c.put(new QueryKey("listings", asked, 1), "rows 1-20");

        QueryKey same = new QueryKey("listings", filters("city", "Pune", "type",
                "flat"), 1);
        QueryKey turned = new QueryKey("listings", filters("type", "flat", "city",
                "Pune"), 1);
        check("[equal] the same query, built again, finds it", c.get(same), "rows 1-20");
        check("[equal] the filters in the other order: one key", c.get(turned),
                "rows 1-20");
        check("[equal] equals says so", same.equals(turned), true);
        check("[equal] and so does hashCode", same.hashCode() == turned.hashCode(),
                true);
        check("[equal] and the text of the key is one text",
                same.toString().equals(turned.toString()), true);

        check("[differs] page 2 is another key",
                c.get(new QueryKey("listings", asked, 2)), null);
        check("[differs] another resource is another key",
                c.get(new QueryKey("agents", asked, 1)), null);
        check("[differs] one more filter is another key",
                c.get(new QueryKey("listings", filters("city", "Pune", "type", "flat",
                        "beds", "2"), 1)), null);
        check("[differs] a key is not equal to a string", same.equals("listings"),
                false);

        asked.put("city", "Delhi");
        check("[fixed] the caller changed its map after the put: still found",
                c.get(same), "rows 1-20");
        check("[fixed] and the changed query is a miss",
                c.get(new QueryKey("listings", asked, 1)), null);

        c.put(turned, "rows 1-20, again");
        check("[one entry] a put under the other order replaced, it did not add",
                c.size(), 1);
        long before = c.stats().hits;
        for (int i = 0; i < 100; i++) c.get(i % 2 == 0 ? same : turned);
        check("[one entry] 100 reads, alternating the two orders: hits",
                c.stats().hits - before, 100L);
    }
}
