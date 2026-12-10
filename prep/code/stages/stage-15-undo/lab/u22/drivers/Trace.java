package lab.u22.drivers;

import java.io.PrintWriter;
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import models.ConflictException;
import models.Write;
import models.WriteLayer;
import services.Cache;
import services.CacheBuilder;
import services.History;
import services.Session;
import services.WriteCommand;

/**
 * The recording the page steps through: one session, ann, through fourteen
 * operations, and bob once. Each frame is read after the operation: the store from
 * the cache, and the two piles from ann's History, by reflection, because the piles
 * are private and stay private. Nothing in a frame is typed. Writes
 * lab/u22/runs/trace.json and prints one line per frame.
 */
public class Trace {
    static final List<String> FRAMES = new ArrayList<>();
    static final List<String> LINES = new ArrayList<>();
    static final Map<Object, Integer> NUMBER = new IdentityHashMap<>();

    public static void main(String[] args) throws Exception {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);

        ann.set("x", "1");
        frame(store, ann, "SET x 1", "OK");
        ann.set("x", "2");
        frame(store, ann, "SET x 2", "OK");
        ann.delete("x");
        frame(store, ann, "DEL x", "OK");
        frame(store, ann, "UNDO", "" + ann.undo());
        frame(store, ann, "UNDO", "" + ann.undo());
        frame(store, ann, "REDO", "" + ann.redo());
        frame(store, ann, "UNDO", "" + ann.undo());
        ann.set("x", "3");
        frame(store, ann, "SET x 3", "OK; the undone pile was emptied");
        boolean redo = ann.redo();
        frame(store, ann, "REDO", redo + ": nothing to redo");
        ann.begin();
        ann.set("a", "1");
        ann.set("b", "2");
        ann.delete("x");
        ann.commit();
        frame(store, ann, "BEGIN, SET a 1, SET b 2, DEL x, COMMIT", "OK: one "
                + "command of three writes");
        frame(store, ann, "UNDO", "" + ann.undo());
        frame(store, ann, "REDO", "" + ann.redo());
        bob.set("a", "9");
        frame(store, ann, "bob: SET a 9", "OK; bob's change is on bob's pile, "
                + "not on ann's");
        String refused;
        try {
            refused = "" + ann.undo();
        } catch (ConflictException conflict) {
            refused = "refused: " + conflict.getMessage();
        }
        frame(store, ann, "UNDO", refused);

        StringBuilder json = new StringBuilder("{\n \"by\": "
                + "\"lab/u22/drivers/Trace.java\",\n \"ends\": false,\n"
                + " \"ordered\": false,\n"
                + " \"indexLabel\": \"ann's two piles, newest first\",\n"
                + " \"legend\": \"Each box is a key in the store: its value, and "
                + "under it the number of the write that made it. Under the boxes "
                + "are ann's two piles. A command is shown by its number, in the "
                + "order ann made them, and by the writes it applies when it is "
                + "done or redone.\",\n \"frames\": [\n");
        for (int i = 0; i < FRAMES.size(); i++) {
            json.append("  ").append(FRAMES.get(i))
                    .append(i < FRAMES.size() - 1 ? ",\n" : "\n");
        }
        json.append(" ]\n}\n");
        String path = "lab/u22/runs/trace.json";
        try (PrintWriter out = new PrintWriter(path, "UTF-8")) {
            out.print(json);
        }
        for (String line : LINES) System.out.println(line);
        boolean ok = FRAMES.size() == 14 && !redo
                && refused.startsWith("refused: conflict on a")
                && "9".equals(store.get("a")) && NUMBER.size() == 5;
        System.out.println(ok
                ? "VERDICT: PASS  " + FRAMES.size() + " frames; "
                        + NUMBER.size() + " commands made by ann, 1 redo with "
                        + "nothing to redo, 1 undo refused"
                : "VERDICT: FAIL  the recording is not the one the page describes");
    }

    @SuppressWarnings("unchecked")
    private static List<String> pile(Session<String, String> session, String which)
            throws Exception {
        Field h = Session.class.getDeclaredField("history");
        h.setAccessible(true);
        Field p = History.class.getDeclaredField(which);
        p.setAccessible(true);
        Field f = WriteCommand.class.getDeclaredField("forward");
        f.setAccessible(true);
        List<String> out = new ArrayList<>();
        for (Object command : (Deque<Object>) p.get(h.get(session))) {
            NUMBER.putIfAbsent(command, NUMBER.size() + 1);
            WriteLayer<String, String> forward =
                    (WriteLayer<String, String>) f.get(command);
            List<String> writes = new ArrayList<>();
            for (Map.Entry<String, Write<String>> e : forward.writes().entrySet()) {
                writes.add(e.getValue().isDelete() ? e.getKey() + " gone"
                        : e.getKey() + "=" + e.getValue().value);
            }
            out.add(which + " #" + NUMBER.get(command) + ": "
                    + String.join(", ", writes));
        }
        return out;
    }

    private static void frame(Cache<String, String> store,
            Session<String, String> ann, String op, String result)
            throws Exception {
        List<String> done = pile(ann, "done");
        List<String> undone = pile(ann, "undone");
        List<String> cells = new ArrayList<>();
        List<String> shown = new ArrayList<>();
        for (String key : new TreeSet<>(store.keys())) {
            cells.add("{\"key\": \"" + key + "\", \"value\": \"" + store.peek(key)
                    + "\", \"note\": \"write " + store.version(key) + "\"}");
            shown.add(key + "=" + store.peek(key) + " (write " + store.version(key)
                    + ")");
        }
        List<String> index = new ArrayList<>();
        for (String entry : done) index.add("\"" + entry + "\"");
        for (String entry : undone) index.add("\"" + entry + "\"");
        FRAMES.add("{\"op\": \"" + op + "\", \"result\": \""
                + result.replace("\"", "'") + "\", \"list\": ["
                + String.join(", ", cells) + "], \"index\": ["
                + String.join(", ", index) + "]}");
        LINES.add(String.format("  %-40s store %s", op, shown));
        LINES.add("      -> " + result);
        LINES.add("      " + done + " " + undone);
    }
}
