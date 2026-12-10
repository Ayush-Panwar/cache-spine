package lab.u21.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import lab.u21.steps.Out;
import services.Cache;
import services.CacheBuilder;
import services.Session;
import strategies.CommitAll;
import strategies.CommitRule;
import strategies.MergeIntoParent;

/**
 * Records twelve operations on the stage's session twice: with MergeIntoParent
 * and with CommitAll. One frame after each operation, as the page's stepper reads
 * it. Writes lab/u21/runs/trace-merge.json and trace-all.json; prints the table.
 * Run from the stage root.
 *
 * What a frame shows of the store is read from the cache after the operation. A
 * session does not hand out its layers, so the driver keeps its own copy of what
 * ann has open, by the same rule, and checks it against the session's depth and
 * against what ann reads.
 */
public final class Trace {
    private static final String[] OPS = {
        "SET a 1", "BEGIN", "SET a 2", "BEGIN", "SET b 3", "bob: GET a", "COMMIT",
        "SET c 4", "bob: GET b", "ROLLBACK", "bob: GET a", "COMMIT"};

    public static void main(String[] args) throws Exception {
        String[] names = {"merge", "all"};
        List<List<String>> lines = new ArrayList<>();
        int mismatches = 0;
        for (int m = 0; m < 2; m++) {
            CommitRule<String, String> rule = m == 0 ? new MergeIntoParent<>()
                    : new CommitAll<>();
            Cache<String, String> store = new CacheBuilder<String, String>()
                    .build();
            Session<String, String> ann = new Session<>(store, rule);
            Session<String, String> bob = new Session<>(store);
            Deque<Map<String, String>> open = new ArrayDeque<>();
            List<String> frames = new ArrayList<>();
            List<String> table = new ArrayList<>();
            for (String op : OPS) {
                String[] w = op.split(" ");
                String result = "";
                Map<String, Long> versions = versions(store);
                try {
                    if (w[0].equals("bob:")) {
                        String got = bob.get(w[2]);
                        result = "bob reads " + (got == null ? "nothing" : got);
                    } else if (w[0].equals("SET")) {
                        ann.set(w[1], w[2]);
                        if (open.isEmpty()) result = "straight into the store";
                        else open.peek().put(w[1], w[2]);
                    } else if (w[0].equals("BEGIN")) {
                        ann.begin();
                        open.push(new LinkedHashMap<>());
                    } else if (w[0].equals("COMMIT")) {
                        ann.commit();
                        if (m == 0) {
                            Map<String, String> top = open.pop();
                            if (!open.isEmpty()) {
                                open.peek().putAll(top);
                                result = "into the layer below";
                            } else {
                                result = "into the store";
                            }
                        } else {
                            open.clear();
                            result = "all layers into the store";
                        }
                    } else {
                        ann.rollback();
                        open.pop();
                        result = "innermost layer dropped";
                    }
                } catch (IllegalStateException refused) {
                    result = "refused: " + refused.getMessage();
                }
                if (ann.depth() != open.size()) mismatches++;
                for (Map<String, String> layer : open) {
                    for (Map.Entry<String, String> e : layer.entrySet()) {
                        if (ann.get(e.getKey()) == null) mismatches++;
                    }
                }
                frames.add(frame(store, versions, op, result, open));
                table.add(String.format("  %-11s %-26s %-18s %s", op, result,
                        held(store), layers(open)));
            }
            try (PrintWriter out = new PrintWriter("lab/u21/runs/trace-"
                    + names[m] + ".json", StandardCharsets.UTF_8)) {
                out.print("{\n \"by\": \"lab/u21/drivers/Trace.java\",\n"
                        + " \"ends\": false,\n \"ordered\": false,\n"
                        + " \"indexLabel\": \"ann's open layers, innermost "
                        + "first\",\n"
                        + " \"legend\": \"Each box is a key the store holds, "
                        + "with its value and the number of the write that made "
                        + "it. That is all bob can see. Under the boxes are the "
                        + "layers ann has open, which only ann can see.\",\n"
                        + " \"frames\": [\n  " + String.join(",\n  ", frames)
                        + "\n ]\n}\n");
            }
            lines.add(table);
        }
        int differ = 0;
        for (int i = 0; i < OPS.length; i++) {
            if (!lines.get(0).get(i).equals(lines.get(1).get(i))) differ++;
        }
        Out.line("MergeIntoParent");
        Out.line(String.format("  %-11s %-26s %-18s %s", "operation", "what "
                + "happened", "the store", "ann's open layers"));
        for (String line : lines.get(0)) System.out.println(line);
        Out.line("CommitAll");
        for (String line : lines.get(1)) System.out.println(line);
        Out.line(mismatches == 0 && differ == 6
                ? "VERDICT: PASS  12 operations under each rule; the "
                        + "two recordings differ in " + differ + " of them"
                : "VERDICT: FAIL  " + mismatches + " mismatches with the "
                        + "session; " + differ + " frames differ");
    }

    private static Map<String, Long> versions(Cache<String, String> store) {
        Map<String, Long> versions = new LinkedHashMap<>();
        for (String key : new TreeSet<>(store.keys())) {
            versions.put(key, store.version(key));
        }
        return versions;
    }

    private static String held(Cache<String, String> store) {
        List<String> parts = new ArrayList<>();
        for (String key : new TreeSet<>(store.keys())) {
            parts.add(key + "=" + store.peek(key));
        }
        return parts.toString();
    }

    private static List<String> layerList(Deque<Map<String, String>> open) {
        List<String> parts = new ArrayList<>();
        int depth = open.size();
        for (Map<String, String> layer : open) {
            List<String> writes = new ArrayList<>();
            for (Map.Entry<String, String> e : layer.entrySet()) {
                writes.add(e.getKey() + "=" + e.getValue());
            }
            parts.add("layer " + depth + ": " + (writes.isEmpty() ? "empty"
                    : String.join(", ", writes)));
            depth--;
        }
        return parts;
    }

    private static String layers(Deque<Map<String, String>> open) {
        return open.isEmpty() ? "none" : String.join(" | ", layerList(open));
    }

    private static String frame(Cache<String, String> store,
            Map<String, Long> before, String op, String result,
            Deque<Map<String, String>> open) {
        List<String> cells = new ArrayList<>();
        for (String key : new TreeSet<>(store.keys())) {
            long version = store.version(key);
            boolean changed = !Long.valueOf(version).equals(before.get(key));
            cells.add("{\"key\": \"" + key + "\", \"value\": \"" + store.peek(key)
                    + " (write " + version + ")\", \"note\": \""
                    + (changed ? "just written" : "") + "\"}");
        }
        List<String> index = new ArrayList<>();
        for (String layer : layerList(open)) index.add("\"" + layer + "\"");
        return "{\"op\": \"" + op + "\", \"result\": \"" + result
                + "\", \"list\": [" + String.join(", ", cells) + "], \"index\": ["
                + String.join(", ", index) + "]}";
    }
}
