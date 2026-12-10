import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Deque;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Records ten steps of the model answer's part 4, for the page's stepper: a key with a
 * deadline is overwritten, the overwrite is undone, a second key is deleted and its
 * delete is undone after its deadline has passed.
 *
 *   java Trace <folder for trace.json and trace.txt>
 *
 * The frames are read from the store's own fields (the map and the two piles) after
 * each step, by reflection; nothing in a frame is typed here. It ends in one VERDICT
 * line: after every step, what get() says about each key in the map must agree with
 * that entry's deadline and the clock.
 */
public class Trace {
    private static final long[] now = {0};
    private static KeyValueStore store;
    private static final List<String> frames = new ArrayList<>();
    private static final StringBuilder text = new StringBuilder();
    private static int disagreements;

    @SuppressWarnings("unchecked")
    private static <T> T field(Object o, String name) throws Exception {
        Field f = o.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return (T) f.get(o);
    }

    private static String show(Object entry) throws Exception {
        if (entry == null) return "nothing";
        String value = field(entry, "value");
        long until = Trace.<Long>field(entry, "expiresAt");
        return value + (until == Long.MAX_VALUE ? "" : " until " + until);
    }

    private static String pile(Deque<Object> changes) throws Exception {
        StringBuilder b = new StringBuilder();
        Iterator<Object> oldest = changes.descendingIterator();
        while (oldest.hasNext()) {
            Object c = oldest.next();
            if (b.length() > 0) b.append("\", \"");
            b.append(Trace.<String>field(c, "key")).append(": ")
                    .append(show(field(c, "before"))).append(" -> ")
                    .append(show(field(c, "after")));
        }
        return b.length() == 0 ? "" : "\"" + b + "\"";
    }

    private static void step(String op, String result) throws Exception {
        Map<String, Object> map = field(store, "map");
        Deque<Object> done = field(store, "done");
        Deque<Object> undone = field(store, "undone");
        StringBuilder list = new StringBuilder();
        for (Map.Entry<String, Object> e : new TreeMap<>(map).entrySet()) {
            String value = field(e.getValue(), "value");
            long until = Trace.<Long>field(e.getValue(), "expiresAt");
            boolean live = now[0] < until;
            if ((store.get(e.getKey()) != null) != live) disagreements++;
            String note = until == Long.MAX_VALUE ? "no deadline"
                    : live ? "until tick " + until : "dead since tick " + until;
            if (list.length() > 0) list.append(", ");
            list.append("{\"key\": \"").append(e.getKey()).append("\", \"value\": \"")
                    .append(value).append("\", \"note\": \"").append(note).append("\"")
                    .append(live ? "" : ", \"mark\": \"stale\"").append("}");
        }
        String full = result + "; " + undone.size() + " to redo";
        frames.add("  {\"op\": \"tick " + now[0] + ": " + op + "\", \"result\": \"" + full
                + "\", \"list\": [" + list + "], \"index\": [" + pile(done) + "]}");
        text.append("tick ").append(now[0]).append(": ").append(op).append('\n');
        text.append("    ").append(full).append('\n');
        text.append("    map: ").append(list.length() == 0 ? "(empty)"
                : list.toString().replace("\"", "").replace("key: ", "")
                        .replace(", value: ", "=").replace(", note:", ",")
                        .replace(", mark: stale", "")).append('\n');
        text.append("    can be undone: ").append(done.size()).append(" change")
                .append(done.size() == 1 ? "" : "s").append('\n');
    }

    public static void main(String[] args) throws Exception {
        store = new KeyValueStore(() -> now[0]);

        store.set("a", "1", 10);
        step("set(a, 1, ttl 10)", "a is readable until tick 10");
        now[0] = 3;
        store.set("a", "2");
        step("set(a, 2)", "a has no deadline now; get(a) is " + store.get("a"));
        now[0] = 4;
        boolean u1 = store.undo();
        step("undo()", "returned " + u1 + "; get(a) is " + store.get("a"));
        store.set("b", "x", 5);
        step("set(b, x, ttl 5)", "b is readable until tick 9");
        now[0] = 6;
        boolean d = store.delete("b");
        step("delete(b)", "returned " + d + "; get(b) is " + store.get("b"));
        now[0] = 10;
        step("get(a)", "returned " + store.get("a") + ": nothing was written, the clock"
                + " reached a's deadline");
        now[0] = 12;
        boolean u2 = store.undo();
        step("undo()", "returned " + u2 + "; get(b) is " + store.get("b"));
        boolean r1 = store.redo();
        step("redo()", "returned " + r1 + "; get(b) is " + store.get("b"));
        boolean d2 = store.delete("a");
        step("delete(a)", "returned " + d2 + ": an expired key is not there, so this is"
                + " not a change");
        store.set("c", "y");
        step("set(c, y)", "a new change; get(c) is " + store.get("c"));

        String json = "{\n \"by\": \"lab/drivers/Trace.java\",\n \"ends\": false,\n"
                + " \"ordered\": false,\n \"indexLabel\": \"can be undone, oldest first\",\n"
                + " \"legend\": \"Each box is an entry in the store's map: key, value, and its"
                + " deadline. A hatched box is still in the map but past its deadline, so"
                + " every read treats it as absent. Under the boxes is the pile of changes"
                + " that can be undone, each as key: before -> after.\",\n \"frames\": [\n"
                + String.join(",\n", frames) + "\n ]\n}\n";
        java.nio.file.Path out = java.nio.file.Paths.get(args[0]);
        java.nio.file.Files.write(out.resolve("trace.json"), json.getBytes("UTF-8"));
        text.append(disagreements == 0
                ? "VERDICT: PASS  " + frames.size() + " steps recorded; after each one, get()"
                        + " agreed with every entry's deadline\n"
                : "VERDICT: FAIL  " + disagreements + " entries read differently from their"
                        + " deadline\n");
        java.nio.file.Files.write(out.resolve("trace.txt"),
                text.toString().getBytes("UTF-8"));
        System.out.print(text);
    }
}
