package lab.u12.drivers;

import lab.u12.steps.Out;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import models.Audit;
import services.Cache;
import services.CacheBuilder;

/**
 * Records the finished cache, capacity 2, least recently used, with both wrappers,
 * through the same twelve operations twice: pinning outside admission, and
 * admission outside pinning. One frame after each operation, as the page's stepper
 * reads it. Writes lab/u12/runs/trace-pin-outside.json and trace-pin-inside.json.
 * Run from the stage root. What a frame shows is read from the cache after the
 * operation. "asked" is this program's own count of the puts and the hits of a
 * key: the sketch is private to the wrapper, and with a handful of keys its
 * estimates are these counts.
 */
public final class Trace {
    private static final String[] OPS = {
        "put hot", "put cold", "get hot", "get hot", "pin cold", "put n", "put n",
        "put n", "put n", "unpin cold", "put m", "put m"};
    private static final String[] MODES = {"pin-outside", "pin-inside"};

    public static void main(String[] args) throws Exception {
        List<List<String>> all = new ArrayList<>();
        StringBuilder table = new StringBuilder();
        long[] rejected = new long[2];
        for (int m = 0; m < 2; m++) {
            List<String> heard = new ArrayList<>();
            CacheBuilder<String, String> builder =
                    new CacheBuilder<String, String>().capacity(2)
                    .listener(event -> heard.add(event.cause + " " + event.key));
            if (m == 0) {
                builder.admission().pinning();
            } else {
                builder.pinning().admission();
            }
            Cache<String, String> cache = builder.build();
            Map<String, Integer> asked = new HashMap<>();
            List<String> frames = new ArrayList<>();
            table.append(m == 0 ? "Pinning(TinyLfu(LRU))\n"
                    : "TinyLfu(Pinning(LRU))\n");
            for (String op : OPS) {
                String[] w = op.split(" ");
                String key = w[1];
                heard.clear();
                String result = "";
                String mark = null;
                if (w[0].equals("put")) {
                    boolean held = cache.peek(key) != null;
                    long before = cache.stats().rejected;
                    cache.put(key, "v");
                    asked.merge(key, 1, Integer::sum);
                    if (cache.stats().rejected > before) {
                        result = "refused: " + key + " has been asked for "
                                + asked.get(key) + " time"
                                + (asked.get(key) == 1 ? "" : "s");
                    } else {
                        result = held ? "written again" : "admitted";
                        mark = held ? "moved" : "new";
                    }
                } else if (w[0].equals("get")) {
                    boolean hit = cache.get(key) != null;
                    if (hit) asked.merge(key, 1, Integer::sum);
                    result = hit ? "a hit" : "a miss: it is not here";
                    mark = hit ? "moved" : null;
                } else if (w[0].equals("pin")) {
                    result = cache.pin(key) ? "pinned" : "not here";
                } else {
                    result = cache.unpin(key) ? "no longer pinned" : "not here";
                }
                List<String> gone = new ArrayList<>();
                for (String told : heard) {
                    if (told.startsWith("EVICTED ")) gone.add(told.substring(8));
                }
                Audit<String> audit = cache.audit();
                frames.add(frame(cache, audit, asked, op, result, gone, key, mark));
                table.append(String.format("  %-12s %-14s %-40s %s%n", op,
                        cache.keys(), result,
                        gone.isEmpty() ? "" : "left: " + gone));
            }
            rejected[m] = cache.stats().rejected;
            all.add(frames);
            write(MODES[m], frames);
        }
        System.out.print(table);
        boolean same = all.get(0).equals(all.get(1));
        boolean right = same && all.get(0).size() == 12 && rejected[0] == 4;
        Out.line(right
                ? "VERDICT: PASS  12 frames in each order, frame for frame the "
                        + "same; " + rejected[0] + " puts refused in each"
                : "VERDICT: FAIL  the two orders gave different frames, or not "
                        + "the trace the page describes: same " + same
                        + ", refused " + rejected[0] + " and " + rejected[1]);
    }

    private static void write(String mode, List<String> frames) throws Exception {
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u12/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        out.append(" \"legend\": \"Each box is a node: its key, and after it how "
                + "many times it has been asked for (its puts and its hits, as "
                + "the recording program counted them); 'pinned' marks a pinned "
                + "entry. The most recently used is on the left, the coldest on "
                + "the right. The capacity is 2. Under the boxes are the keys "
                + "the map holds.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ]\n}\n");
        try (PrintWriter writer = new PrintWriter(
                "lab/u12/runs/trace-" + mode + ".json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
    }

    private static String frame(Cache<String, String> cache, Audit<String> audit,
            Map<String, Integer> asked, String op, String result,
            List<String> gone, String key, String mark) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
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
                    .append("\", \"value\": \"asked ").append(asked.get(k))
                    .append(audit.pinned.contains(k) ? ", pinned" : "")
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
