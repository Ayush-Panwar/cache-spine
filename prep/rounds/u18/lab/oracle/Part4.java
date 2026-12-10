import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Part 4 of the ladder: undo and redo. One check per requirement line. The clock is
 * an array moved by hand.
 */
public class Part4 {
    public static void run(Check c) {
        c.line("4.1  nothing to undo, nothing to redo: both return false", () -> {
            KeyValueStore s = new KeyValueStore();
            return Check.first(Check.same("undo()", false, s.undo()),
                    Check.same("redo()", false, s.redo()));
        });

        c.line("4.2  undo of the set of a new key takes the key out; redo puts it back", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            boolean undid = s.undo();
            String gone = s.get("a");
            List<String> scanGone = s.scan("");
            boolean redid = s.redo();
            return Check.first(Check.same("undo()", true, undid),
                    Check.same("get(a) after undo", null, gone),
                    Check.same("scan after undo", new ArrayList<String>(), scanGone),
                    Check.same("redo()", true, redid),
                    Check.same("get(a) after redo", "1", s.get("a")),
                    Check.same("scan after redo", Arrays.asList("a"), s.scan("")));
        });

        c.line("4.3  undo of an overwrite puts the old value back", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.set("a", "2");
            s.undo();
            return Check.same("get(a)", "1", s.get("a"));
        });

        c.line("4.4  undo of a delete puts the key back, for get and for scan", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.delete("a");
            s.undo();
            return Check.first(Check.same("get(a)", "1", s.get("a")),
                    Check.same("scan(a)", Arrays.asList("a"), s.scan("a")));
        });

        c.line("4.5  a new change after an undo leaves nothing to redo", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.undo();
            s.set("b", "2");
            return Check.first(Check.same("redo()", false, s.redo()),
                    Check.same("get(a)", null, s.get("a")));
        });

        c.line("4.6  a delete that found nothing is not a change: undo skips it", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.delete("never");
            s.undo();
            return Check.first(Check.same("get(a)", null, s.get("a")),
                    Check.same("a second undo()", false, s.undo()));
        });

        c.line("4.7  undo of an overwrite brings the old deadline back with the value", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1", 10);        // readable until tick 10
            now[0] = 3;
            s.set("a", "2");            // no deadline now
            now[0] = 4;
            s.undo();
            String back = s.get("a");
            now[0] = 10;
            return Check.first(Check.same("get(a) at tick 4", "1", back),
                    Check.same("get(a) at tick 10", null, s.get("a")));
        });

        c.line("4.8  undo of a delete, after the deadline passed: true, and still gone", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1", 5);
            now[0] = 2;
            s.delete("a");
            now[0] = 7;
            return Check.first(Check.same("undo()", true, s.undo()),
                    Check.same("get(a)", null, s.get("a")),
                    Check.same("scan(\"\")", new ArrayList<String>(), s.scan("")));
        });

        c.line("4.9  three changes come back in reverse order, and go again in order", () -> {
            KeyValueStore s = new KeyValueStore();
            s.set("a", "1");
            s.set("b", "2");
            s.delete("a");
            s.undo();
            String one = s.get("a") + "," + s.get("b");
            s.undo();
            String two = s.get("a") + "," + s.get("b");
            s.undo();
            String three = s.get("a") + "," + s.get("b");
            s.redo();
            s.redo();
            s.redo();
            return Check.first(Check.same("a,b after one undo", "1,2", one),
                    Check.same("a,b after two", "1,null", two),
                    Check.same("a,b after three", "null,null", three),
                    Check.same("a,b after three redos", "null,2",
                            s.get("a") + "," + s.get("b")),
                    Check.same("a fourth redo()", false, s.redo()));
        });

        c.line("4.10 redo keeps the deadline the change first had", () -> {
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1", 10);        // readable until tick 10
            now[0] = 2;
            s.undo();
            now[0] = 4;
            s.redo();
            String back = s.get("a");
            now[0] = 10;
            return Check.first(Check.same("get(a) at tick 4", "1", back),
                    Check.same("get(a) at tick 10", null, s.get("a")));
        });

        c.line("4.11 an undo is a change at the tick it is made: the past stays as it was", () -> {
            long[] now = {1};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            s.set("a", "1");
            now[0] = 3;
            s.set("a", "2");
            now[0] = 5;
            s.undo();
            now[0] = 6;
            return Check.first(Check.same("getAsOf(a, 2)", "1", s.getAsOf("a", 2)),
                    Check.same("getAsOf(a, 4)", "2", s.getAsOf("a", 4)),
                    Check.same("getAsOf(a, 5)", "1", s.getAsOf("a", 5)),
                    Check.same("get(a)", "1", s.get("a")));
        });

        c.line("4.12 20,000 seeded operations agree with a pile of whole copies", () -> {
            // The model keeps a whole copy of the store after every change, and a
            // position in that pile. Undo moves the position down, redo moves it up.
            Random r = new Random(1804);
            String[] names = {"a", "ab", "abc", "b", "ba", "c"};
            long[] now = {0};
            KeyValueStore s = new KeyValueStore(() -> now[0]);
            Part3.Log log = new Part3.Log();
            List<Map<String, Object[]>> copies = new ArrayList<>();   // key -> value, deadline
            List<String> changedKey = new ArrayList<>();              // what copy i changed
            copies.add(new HashMap<>());
            changedKey.add(null);
            int at = 0;
            for (int i = 0; i < 20_000; i++) {
                String key = names[r.nextInt(names.length)];
                String where = "operation " + i + " at tick " + now[0] + ": ";
                int op = r.nextInt(16);
                String bad = null;
                if (op < 5) {
                    Object[] held = copies.get(at).get(key);
                    boolean live = held != null && now[0] < (long) held[1];
                    Object[] next;
                    if (op < 2) next = new Object[] {"v" + i, Long.MAX_VALUE};
                    else if (op < 4) next = new Object[] {"v" + i, now[0] + 1 + r.nextInt(6)};
                    else next = null;
                    if (next == null) {
                        bad = Check.same(where + "delete(" + key + ")", live, s.delete(key));
                        if (!live) next = held;                  // not a change
                    } else if ((long) next[1] == Long.MAX_VALUE) {
                        s.set(key, (String) next[0]);
                    } else {
                        s.set(key, (String) next[0], (long) next[1] - now[0]);
                    }
                    if (next != held) {
                        Map<String, Object[]> copy = new HashMap<>(copies.get(at));
                        if (next == null) copy.remove(key);
                        else copy.put(key, next);
                        while (copies.size() > at + 1) {
                            copies.remove(copies.size() - 1);
                            changedKey.remove(changedKey.size() - 1);
                        }
                        copies.add(copy);
                        changedKey.add(key);
                        at++;
                        log.write(now[0], key, next == null ? null : (String) next[0],
                                next == null ? 0 : (long) next[1]);
                    }
                } else if (op < 8) {
                    boolean can = at > 0;
                    bad = Check.same(where + "undo()", can, s.undo());
                    if (can) {
                        String k = changedKey.get(at);
                        at--;
                        Object[] to = copies.get(at).get(k);
                        log.write(now[0], k, to == null ? null : (String) to[0],
                                to == null ? 0 : (long) to[1]);
                    }
                } else if (op < 10) {
                    boolean can = at < copies.size() - 1;
                    bad = Check.same(where + "redo()", can, s.redo());
                    if (can) {
                        at++;
                        String k = changedKey.get(at);
                        Object[] to = copies.get(at).get(k);
                        log.write(now[0], k, to == null ? null : (String) to[0],
                                to == null ? 0 : (long) to[1]);
                    }
                } else if (op < 12) {
                    Object[] held = copies.get(at).get(key);
                    String want = held != null && now[0] < (long) held[1]
                            ? (String) held[0] : null;
                    bad = Check.same(where + "get(" + key + ")", want, s.get(key));
                } else if (op < 13) {
                    bad = Check.same(where + "scan(\"\")", log.scanAsOf("", now[0]),
                            s.scan(""));
                } else if (op < 14) {
                    long tick = r.nextInt((int) now[0] + 1);
                    bad = Check.same(where + "getAsOf(" + key + ", " + tick + ")",
                            log.asOf(key, tick), s.getAsOf(key, tick));
                } else {
                    now[0] += r.nextInt(3);
                }
                if (bad != null) return bad;
            }
            return null;
        });
    }
}
