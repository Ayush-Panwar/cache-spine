import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;
import java.util.TreeSet;

/**
 * Part 3 of the ladder: a time to live per key, and reads as of an earlier tick.
 * One check per requirement line. The clock is an array moved by hand, so nothing
 * here waits and nothing depends on timing.
 */
public class Part3 {
    /**
     * The model the seeded run is compared with: every write, kept in the order it
     * was made. What a key held at a tick is the last write to it at or before that
     * tick, read against that write's own deadline. Part 4 uses it too.
     */
    static final class Log {
        private final List<Object[]> writes = new ArrayList<>(); // tick, key, value, deadline
        final TreeSet<String> keys = new TreeSet<>();

        void write(long tick, String key, String value, long deadline) {
            writes.add(new Object[] {tick, key, value, deadline});
            keys.add(key);
        }

        String asOf(String key, long tick) {
            for (int i = writes.size() - 1; i >= 0; i--) {
                Object[] w = writes.get(i);
                if (!w[1].equals(key) || (long) w[0] > tick) continue;
                return w[2] != null && tick < (long) w[3] ? (String) w[2] : null;
            }
            return null;
        }

        List<String> scanAsOf(String prefix, long tick) {
            List<String> out = new ArrayList<>();
            for (String k : keys) {
                if (k.startsWith(prefix) && asOf(k, tick) != null) out.add(k);
            }
            return out;
        }
    }

    public static void run(Check c) {
        c.line("3.1  a key with a time to live reads until its deadline, and not at it", () -> {
            long[] now = {5};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1", 10);
            now[0] = 14;
            String before = s.get("a");
            now[0] = 15;
            return Check.first(Check.same("get(a) at tick 14", "1", before),
                    Check.same("get(a) at tick 15", null, s.get("a")));
        });

        c.line("3.2  an expired key is not there: scan leaves it out, delete says false", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1", 3);
            s.set("ab", "2");
            now[0] = 3;
            return Check.first(Check.same("scan(a)", Arrays.asList("ab"), s.scan("a")),
                    Check.same("delete(a)", false, s.delete("a")));
        });

        c.line("3.3  a plain set never expires, and takes the deadline off a key", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1");
            s.set("b", "1", 5);
            now[0] = 2;
            s.set("b", "2");
            now[0] = 1_000_000_000_000L;
            return Check.first(Check.same("get(a)", "1", s.get("a")),
                    Check.same("get(b)", "2", s.get("b")),
                    Check.same("scan(\"\")", Arrays.asList("a", "b"), s.scan("")));
        });

        c.line("3.4  a set with a time to live counts from that set, not from the first", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1", 10);
            now[0] = 8;
            s.set("a", "2", 10);
            now[0] = 17;
            String before = s.get("a");
            now[0] = 18;
            return Check.first(Check.same("get(a) at tick 17", "2", before),
                    Check.same("get(a) at tick 18", null, s.get("a")));
        });

        c.line("3.5  a time to live of 0 or less is refused, and nothing changes", () -> {
            KeyValueStore s = new KeyValueStore(() -> 0L);
            s.set("a", "1");
            return Check.first(Check.refused("set(a, 2, 0)", () -> s.set("a", "2", 0)),
                    Check.refused("set(a, 2, -1)", () -> s.set("a", "2", -1)),
                    Check.same("get(a)", "1", s.get("a")));
        });

        c.line("3.6  getAsOf: null before the first set; an old value after an overwrite", () -> {
            long[] now = {10};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1");
            now[0] = 20;
            s.set("a", "2");
            now[0] = 30;
            return Check.first(Check.same("getAsOf(a, 9)", null, s.getAsOf("a", 9)),
                    Check.same("getAsOf(a, 10)", "1", s.getAsOf("a", 10)),
                    Check.same("getAsOf(a, 19)", "1", s.getAsOf("a", 19)),
                    Check.same("getAsOf(a, 20)", "2", s.getAsOf("a", 20)),
                    Check.same("getAsOf(a, 30)", "2", s.getAsOf("a", 30)),
                    Check.same("getAsOf(never, 30)", null, s.getAsOf("never", 30)));
        });

        c.line("3.7  getAsOf sees a delete: the value before it, null from it on", () -> {
            long[] now = {1};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1");
            now[0] = 5;
            s.delete("a");
            now[0] = 9;
            return Check.first(Check.same("getAsOf(a, 4)", "1", s.getAsOf("a", 4)),
                    Check.same("getAsOf(a, 5)", null, s.getAsOf("a", 5)),
                    Check.same("getAsOf(a, 9)", null, s.getAsOf("a", 9)));
        });

        c.line("3.8  getAsOf knows a deadline passed, though nothing was written then", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1", 4);
            now[0] = 50;
            return Check.first(Check.same("getAsOf(a, 3)", "1", s.getAsOf("a", 3)),
                    Check.same("getAsOf(a, 4)", null, s.getAsOf("a", 4)),
                    Check.same("getAsOf(a, 50)", null, s.getAsOf("a", 50)));
        });

        c.line("3.9  two writes in one tick: the later one is the value of that tick", () -> {
            long[] now = {7};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1");
            s.set("a", "2");
            now[0] = 8;
            return Check.first(Check.same("get(a)", "2", s.get("a")),
                    Check.same("getAsOf(a, 7)", "2", s.getAsOf("a", 7)));
        });

        c.line("3.10 scanAsOf is the whole store as it was at that tick", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1");            // tick 0: a
            s.set("ab", "1", 5);        // tick 0: ab, until 5
            now[0] = 2;
            s.set("b", "1");            // tick 2: b
            now[0] = 3;
            s.delete("a");              // tick 3: a goes
            now[0] = 9;
            return Check.first(
                    Check.same("scanAsOf(\"\", 0)", Arrays.asList("a", "ab"),
                            s.scanAsOf("", 0)),
                    Check.same("scanAsOf(\"\", 2)", Arrays.asList("a", "ab", "b"),
                            s.scanAsOf("", 2)),
                    Check.same("scanAsOf(a, 4)", Arrays.asList("ab"), s.scanAsOf("a", 4)),
                    Check.same("scanAsOf(\"\", 5)", Arrays.asList("b"), s.scanAsOf("", 5)),
                    Check.refused("scanAsOf(null, 0)", () -> s.scanAsOf(null, 0)));
        });

        c.line("3.11 20,000 seeded operations, the clock moving, agree with a log", () -> {
            Random r = new Random(1803);
            String[] names = {"a", "ab", "abc", "b", "ba", "c"};
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            Log model = new Log();
            for (int i = 0; i < 20_000; i++) {
                String key = names[r.nextInt(names.length)];
                String at = "operation " + i + " at tick " + now[0] + ": ";
                int op = r.nextInt(12);
                String bad = null;
                if (op < 2) {
                    s.set(key, "v" + i);
                    model.write(now[0], key, "v" + i, Long.MAX_VALUE);
                } else if (op < 4) {
                    long ttl = 1 + r.nextInt(6);
                    s.set(key, "v" + i, ttl);
                    model.write(now[0], key, "v" + i, now[0] + ttl);
                } else if (op < 5) {
                    boolean want = model.asOf(key, now[0]) != null;
                    if (want) model.write(now[0], key, null, 0);
                    bad = Check.same(at + "delete(" + key + ")", want, s.delete(key));
                } else if (op < 7) {
                    bad = Check.same(at + "get(" + key + ")", model.asOf(key, now[0]),
                            s.get(key));
                } else if (op < 8) {
                    String prefix = key.substring(0, 1);
                    bad = Check.same(at + "scan(" + prefix + ")",
                            model.scanAsOf(prefix, now[0]), s.scan(prefix));
                } else if (op < 10) {
                    long tick = r.nextInt((int) now[0] + 1);
                    bad = Check.same(at + "getAsOf(" + key + ", " + tick + ")",
                            model.asOf(key, tick), s.getAsOf(key, tick));
                } else if (op < 11) {
                    long tick = r.nextInt((int) now[0] + 1);
                    bad = Check.same(at + "scanAsOf(\"\", " + tick + ")",
                            model.scanAsOf("", tick), s.scanAsOf("", tick));
                } else {
                    now[0] += r.nextInt(3);
                }
                if (bad != null) return bad;
            }
            return null;
        });
    }
}
