package lab.u10.drivers;

import lab.u10.steps.Out;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import models.Audit;
import services.Cache;
import services.CacheBuilder;

/**
 * Records the finished cache, capacity 3, least recently used, through the same
 * eight operations three times: as built (cascade), with skipParents(), and with
 * leastImpact(). One frame after each operation, as the page's stepper reads it.
 * Writes lab/u10/runs/trace-cascade.json, trace-skip.json and trace-least.json.
 * Run from the stage root. A value is what the entry costs to compute again. What
 * a frame shows is read from the cache after the operation; what left is what the
 * listener was told.
 */
public final class Trace {
    private static final String[] OPS = {
        "put base 1", "put report 50", "depend report base", "put mid 10",
        "put new 5", "get base", "put x 20", "put y 2"};
    private static final String[] MODES = {"cascade", "skip", "least"};

    public static void main(String[] args) throws Exception {
        int total = 0;
        StringBuilder table = new StringBuilder();
        int[] evictions = new int[3];
        int[] followed = new int[3];
        for (int m = 0; m < 3; m++) {
            List<String> heard = new ArrayList<>();
            CacheBuilder<String, Integer> builder =
                    new CacheBuilder<String, Integer>().capacity(3)
                    .cost((key, value) -> value)
                    .listener(event -> heard.add(event.cause + " " + event.key));
            if (m == 1) builder.skipParents();
            if (m == 2) builder.leastImpact();
            Cache<String, Integer> cache = builder.build();
            List<String> frames = new ArrayList<>();
            table.append(MODES[m]).append('\n');
            for (String op : OPS) {
                String[] w = op.split(" ");
                heard.clear();
                String label;
                String mark = null;
                String result = "";
                if (w[0].equals("put")) {
                    label = "put " + w[1] + ", cost " + w[2];
                    cache.put(w[1], Integer.parseInt(w[2]));
                    mark = "new";
                } else if (w[0].equals("get")) {
                    label = "get " + w[1];
                    Integer got = cache.get(w[1]);
                    result = got == null ? "a miss: it is not here"
                            : "a hit";
                    mark = got == null ? null : "moved";
                } else {
                    label = w[1] + " is computed from " + w[2];
                    cache.addDependency(w[1], w[2]);
                }
                List<String> gone = new ArrayList<>();
                for (String told : heard) {
                    if (told.startsWith("EVICTED ")) {
                        gone.add(told.substring(8));
                        evictions[m]++;
                    }
                    if (told.startsWith("DEPENDENCY ")) {
                        gone.add(told.substring(11) + " (with it)");
                        followed[m]++;
                    }
                }
                Audit<String> audit = cache.audit();
                frames.add(frame(cache, audit, label, result, gone, w[1], mark));
                table.append(String.format("  %-28s %-22s %s%n", label,
                        cache.keys(), gone.isEmpty() ? "" : "left: " + gone));
            }
            total += frames.size();
            write(MODES[m], frames);
        }
        System.out.print(table);
        boolean right = total == 24 && evictions[0] == 2 && followed[0] == 1
                && evictions[1] == 3 && followed[1] == 0 && evictions[2] == 3
                && followed[2] == 0;
        Out.line(right
                ? "VERDICT: PASS  " + total + " frames; evicted + went with it: "
                        + evictions[0] + "+" + followed[0] + " cascade, "
                        + evictions[1] + "+" + followed[1] + " skip, "
                        + evictions[2] + "+" + followed[2] + " least impact"
                : "VERDICT: FAIL  the trace is not the one the page describes: "
                        + java.util.Arrays.toString(evictions) + " "
                        + java.util.Arrays.toString(followed));
    }

    private static void write(String mode, List<String> frames) throws Exception {
        String order = mode.equals("least")
                ? "The entry of GREATEST impact is on the left, the one that "
                        + "leaves first on the right."
                : "The one that leaves last is on the left, the coldest on the "
                        + "right.";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u10/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        out.append(" \"legend\": \"Each box is a node: its key, and after it what "
                + "it costs to compute again; 'parent' marks an entry that a live "
                + "entry is computed from. " + order + " The capacity is 3. Under "
                + "the boxes are the keys the map holds.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ]\n}\n");
        try (PrintWriter writer = new PrintWriter(
                "lab/u10/runs/trace-" + mode + ".json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
    }

    private static String frame(Cache<String, Integer> cache, Audit<String> audit,
            String op, String result, List<String> gone, String key, String mark) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        Set<String> parents = new TreeSet<>();
        for (Map.Entry<String, Set<String>> e : audit.parents.entrySet()) {
            parents.addAll(e.getValue());
        }
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        f.append(", \"result\": \"").append(result).append("\"");
        if (!gone.isEmpty()) {
            f.append(", \"evicted\": \"").append(String.join(", ", gone))
                    .append("\"");
        }
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(cache.peek(k))
                    .append(parents.contains(k) ? ", parent" : "").append("\"");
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
