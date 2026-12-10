import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;
import java.util.TreeMap;

/** Part 2 of the ladder: scan(prefix). One check per requirement line. */
public class Part2 {
    private static KeyValueStore fruit() {
        KeyValueStore s = new KeyValueStore();
        for (String k : new String[] {"banana", "apricot", "ap", "apple", "avocado"}) {
            s.set(k, k.toUpperCase());
        }
        return s;
    }

    public static void run(Check c) {
        c.line("2.1  scan returns the keys that start with the prefix, smallest first", () ->
                Check.same("scan(ap)", Arrays.asList("ap", "apple", "apricot"),
                        fruit().scan("ap")));

        c.line("2.2  the empty prefix returns every key", () ->
                Check.same("scan(\"\")",
                        Arrays.asList("ap", "apple", "apricot", "avocado", "banana"),
                        fruit().scan("")));

        c.line("2.3  no key matches: an empty list, not null", () -> {
            List<String> got = fruit().scan("c");
            return got == null ? "scan(c) was null" : Check.same("scan(c)",
                    new ArrayList<String>(), got);
        });

        c.line("2.4  a deleted key leaves the scan; a key set twice is listed once", () -> {
            KeyValueStore s = fruit();
            s.delete("apple");
            s.set("apricot", "again");
            return Check.same("scan(ap)", Arrays.asList("ap", "apricot"), s.scan("ap"));
        });

        c.line("2.5  a whole key is a prefix of itself; a longer prefix does not match", () -> {
            KeyValueStore s = fruit();
            return Check.first(
                    Check.same("scan(apple)", Arrays.asList("apple"), s.scan("apple")),
                    Check.same("scan(apples)", new ArrayList<String>(), s.scan("apples")));
        });

        c.line("2.6  the order is String order: an upper-case key sorts before lower", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("b", "1");
            s.set("a", "1");
            s.set("B", "1");
            s.set("a1", "1");
            return Check.same("scan(\"\")", Arrays.asList("B", "a", "a1", "b"), s.scan(""));
        });

        c.line("2.7  a null prefix is refused", () -> {
            KeyValueStore s = fruit();
            return Check.refused("scan(null)", () -> s.scan(null));
        });

        c.line("2.8  the list is the caller's: changing it changes nothing in the store", () -> {
            KeyValueStore s = fruit();
            s.scan("ap").clear();
            return Check.same("scan(ap) after the first result was cleared",
                    Arrays.asList("ap", "apple", "apricot"), s.scan("ap"));
        });

        c.line("2.9  20,000 seeded operations agree with a sorted map", () -> {
            Random r = new Random(1802);
            String[] letters = {"a", "b", "ab", "ba", "abc", "b1", ""};
            KeyValueStore s = new KeyValueStore();
            TreeMap<String, String> model = new TreeMap<>();
            for (int i = 0; i < 20_000; i++) {
                String key = letters[r.nextInt(6)] + r.nextInt(8);
                int op = r.nextInt(10);
                if (op < 4) {
                    s.set(key, "v" + i);
                    model.put(key, "v" + i);
                } else if (op < 6) {
                    s.delete(key);
                    model.remove(key);
                } else {
                    String prefix = letters[r.nextInt(7)];
                    List<String> want = new ArrayList<>();
                    for (String k : model.keySet()) if (k.startsWith(prefix)) want.add(k);
                    String bad = Check.same("operation " + i + ": scan(" + prefix + ")",
                            want, s.scan(prefix));
                    if (bad != null) return bad;
                }
            }
            return null;
        });
    }
}
