import services.Cache;
import services.CacheBuilder;

/**
 * The round's answers, asked of the finished cache (design/final, compiled as it
 * stands, not copied). Four of the model answer's demo lines, with the same keys.
 * The finished cache has no public order(key), so line 4 is not here.
 * lab/u19/run-all.sh records it in lab/u19/runs/on-the-stack.txt.
 */
public class OnTheStack {
    private static int lines;
    private static int same;

    public static void main(String[] args) {
        Cache<String, String> sheet = new CacheBuilder<String, String>()
                .capacity(8).build();
        String[] cells = {"price", "qty", "subtotal", "tax", "total"};
        for (String key : cells) sheet.put(key, key + "@1");
        sheet.addDependency("subtotal", "price");
        sheet.addDependency("subtotal", "qty");
        sheet.addDependency("tax", "subtotal");
        sheet.addDependency("total", "subtotal");
        sheet.addDependency("total", "tax");

        String cycle;
        try {
            sheet.addDependency("price", "total");
            cycle = "accepted";
        } catch (IllegalStateException e) {
            cycle = "refused";
        }
        show(3, "addDependency(price, total), and total is computed from price",
                cycle, "refused");

        sheet.put("price", "price@2");
        show(5, "put(price) again", "keys " + sheet.keys(), "keys [qty, price]");

        Cache<String, String> cascade = new CacheBuilder<String, String>()
                .capacity(3).build();
        cascade.put("a", "1");
        cascade.put("b", "2");
        cascade.put("c", "3");
        cascade.addDependency("b", "a");
        cascade.put("d", "4");
        show(6, "put a, b, c; b depends on a; put d, at capacity 3",
                "keys " + cascade.keys(), "keys [c, d]");

        Cache<String, String> skip = new CacheBuilder<String, String>()
                .capacity(3).skipParents().build();
        skip.put("a", "1");
        skip.put("b", "2");
        skip.put("c", "3");
        skip.addDependency("b", "a");
        skip.put("d", "4");
        show(7, "the same four puts and the same edge, with skipParents()",
                "keys " + skip.keys(), "keys [a, c, d]");

        System.out.println(same == lines
                ? "VERDICT: PASS  " + same + " of " + lines
                        + " lines: the finished cache answers as the model does"
                : "VERDICT: FAIL  " + (lines - same) + " of " + lines
                        + " lines differ from the model answer");
    }

    private static void show(int requirement, String did, String saw,
            String model) {
        lines++;
        if (saw.equals(model)) same++;
        System.out.println(requirement + ". " + did);
        System.out.println("   -> " + saw);
        System.out.println("   " + (saw.equals(model) ? "the same as the model"
                : "NOT the same; the model: " + model));
    }
}
