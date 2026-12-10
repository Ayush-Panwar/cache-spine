import java.util.HashMap;
import java.util.Map;
import java.util.Random;

/** Part 1 of the ladder: set, get, delete. One check per requirement line. */
public class Part1 {
    public static void run(Check c) {
        c.line("1.1  a key that was never set reads as null", () ->
                Check.same("get(a)", null, new KeyValueStore().get("a")));

        c.line("1.2  set, then get, returns the value", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.set("b", "2");
            return Check.first(Check.same("get(a)", "1", s.get("a")),
                    Check.same("get(b)", "2", s.get("b")));
        });

        c.line("1.3  set on a held key replaces its value and touches no other key", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.set("b", "2");
            s.set("a", "3");
            return Check.first(Check.same("get(a)", "3", s.get("a")),
                    Check.same("get(b)", "2", s.get("b")));
        });

        c.line("1.4  delete of a held key returns true, and the key reads as null", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            boolean was = s.delete("a");
            return Check.first(Check.same("delete(a)", true, was),
                    Check.same("get(a)", null, s.get("a")));
        });

        c.line("1.5  delete of a key that is not there returns false", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.delete("a");
            return Check.first(Check.same("the second delete(a)", false, s.delete("a")),
                    Check.same("delete(never)", false, s.delete("never")));
        });

        c.line("1.6  a deleted key can be set again", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.delete("a");
            s.set("a", "2");
            return Check.same("get(a)", "2", s.get("a"));
        });

        c.line("1.7  a null key or a null value is refused, and nothing changes", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            return Check.first(
                    Check.refused("set(null, x)", () -> s.set(null, "x")),
                    Check.refused("set(a, null)", () -> s.set("a", null)),
                    Check.same("get(a)", "1", s.get("a")));
        });

        c.line("1.8  20,000 seeded operations agree with a plain map", () -> {
            Random r = new Random(1801);
            KeyValueStore s = new KeyValueStore();
            Map<String, String> model = new HashMap<>();
            for (int i = 0; i < 20_000; i++) {
                String key = "k" + r.nextInt(40);
                int op = r.nextInt(10);
                if (op < 4) {
                    String v = "v" + i;
                    s.set(key, v);
                    model.put(key, v);
                } else if (op < 6) {
                    boolean want = model.remove(key) != null;
                    String bad = Check.same("operation " + i + ": delete(" + key + ")",
                            want, s.delete(key));
                    if (bad != null) return bad;
                } else {
                    String bad = Check.same("operation " + i + ": get(" + key + ")",
                            model.get(key), s.get(key));
                    if (bad != null) return bad;
                }
            }
            return null;
        });
    }
}
