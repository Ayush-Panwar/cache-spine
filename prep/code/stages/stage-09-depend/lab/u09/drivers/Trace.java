package lab.u09.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import models.Audit;
import services.Cache;
import services.CacheBuilder;

/**
 * Records the finished cache, five slots, least recently used, a change drops
 * its dependents, through fourteen operations, one frame after each, as the page's
 * stepper reads it. Writes lab/u09/runs/trace-depend.json. Run from the stage
 * root. Every key and value in a frame is read from the cache after the
 * operation; the edges are the audit's; what left is what the listener was told.
 */
public final class Trace {
    private static final String[][] OPS = {
        {"put", "price", "100"}, {"put", "tax", "18"}, {"put", "total", "118"},
        {"put", "invoice", "128"},
        {"depend", "total", "price", "total", "tax", "invoice", "total"},
        {"depend", "price", "invoice"},
        {"get", "price"},
        {"put", "tax", "20"},
        {"put", "total", "120"},
        {"depend", "total", "price", "total", "tax"},
        {"put", "a", "1"}, {"put", "b", "2"},
        {"put", "c", "3"},
        {"remove", "tax"}};

    public static void main(String[] args) throws Exception {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(5)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        List<String> frames = new ArrayList<>();
        int dependency = 0;
        int evicted = 0;
        int refused = 0;
        for (String[] op : OPS) {
            heard.clear();
            String label;
            String note = "";
            String mark = null;
            String key = op[1];
            if (op[0].equals("put")) {
                boolean had = cache.containsKey(key);
                cache.put(key, Integer.parseInt(op[2]));
                label = "put " + key + "=" + op[2];
                mark = had ? "moved" : "new";
            } else if (op[0].equals("get")) {
                label = "get " + key;
                note = "answered " + cache.get(key) + "; ";
                mark = "moved";
            } else if (op[0].equals("remove")) {
                cache.remove(key);
                label = "remove " + key;
            } else {
                List<String> said = new ArrayList<>();
                for (int i = 1; i < op.length; i += 2) {
                    said.add(op[i] + " from " + op[i + 1]);
                    try {
                        cache.addDependency(op[i], op[i + 1]);
                    } catch (IllegalStateException thrown) {
                        refused++;
                        note = "refused: " + thrown.getMessage() + "; ";
                    }
                }
                label = "declare " + String.join(", ", said);
                key = null;
            }
            List<String> left = new ArrayList<>();
            for (String told : heard) {
                if (told.startsWith("REPLACED ")) continue;
                left.add(told.substring(told.indexOf(' ') + 1) + " ("
                        + told.substring(0, told.indexOf(' ')) + ")");
                if (told.startsWith("DEPENDENCY ")) dependency++;
                if (told.startsWith("EVICTED ")) evicted++;
            }
            Audit<String> audit = cache.audit();
            frames.add(frame(cache, audit, label, note + "edges: "
                    + edges(audit.parents), left, key, mark));
        }
        boolean right = frames.size() == OPS.length && dependency == 3
                && evicted == 1 && refused == 1;
        String verdict = right
                ? "VERDICT: PASS  " + frames.size() + " frames, " + refused
                        + " edge refused, " + dependency + " exits with the "
                        + "cause DEPENDENCY, " + evicted + " eviction"
                : "VERDICT: FAIL  the trace is not the one the page describes: "
                        + dependency + " dependency exits, " + evicted
                        + " evictions, " + refused + " refusals";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u09/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        out.append(" \"legend\": \"Each box is a node: its key, and after it "
                + "its value. The one that leaves last is on the left, the one "
                + "that leaves first on the right. Five slots. The line above "
                + "the boxes ends with the edges the graph holds, each child "
                + "with what it is computed from. Under the boxes are the keys "
                + "the map holds.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter(
                "lab/u09/runs/trace-depend.json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        System.out.println(verdict);
    }

    private static String edges(Map<String, Set<String>> parents) {
        if (parents.isEmpty()) return "none";
        List<String> said = new ArrayList<>();
        for (Map.Entry<String, Set<String>> e : new TreeMap<>(parents)
                .entrySet()) {
            said.add(e.getKey() + " from " + String.join(" and ",
                    new TreeSet<>(e.getValue())));
        }
        return String.join("; ", said);
    }

    private static String frame(Cache<String, Integer> cache, Audit<String> audit,
            String op, String result, List<String> left, String key,
            String mark) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        f.append(", \"result\": \"").append(result).append("\"");
        if (!left.isEmpty()) {
            f.append(", \"evicted\": \"").append(String.join(", ", left))
                    .append("\"");
        }
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(cache.peek(k))
                    .append("\"");
            if (k.equals(key) && mark != null) {
                f.append(", \"mark\": \"").append(mark).append("\"");
            }
            f.append("}");
        }
        f.append("], \"index\": [");
        int i = 0;
        for (String k : new TreeSet<>(audit.index)) {
            f.append(i++ == 0 ? "" : ", ").append("\"").append(k).append("\"");
        }
        f.append("]}");
        return f.toString();
    }
}
