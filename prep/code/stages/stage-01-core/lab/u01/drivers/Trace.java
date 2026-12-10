package lab.u01.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.TreeSet;
import models.Audit;
import services.Cache;

/**
 * Records the finished cache through seven operations, one frame after each, as the
 * page's stepper reads it. Every frame is read from the cache: the order from keys(),
 * the map's keys from audit(). Writes lab/u01/runs/trace.json. Run from the stage root.
 */
public final class Trace {
    private static final List<String> FRAMES = new ArrayList<>();
    private static final Cache<String, Integer> CACHE = new Cache<>(2);
    private static int evictions;

    public static void main(String[] args) throws Exception {
        put("a", 1);
        put("b", 2);
        get("a");
        put("c", 3);
        get("b");
        put("a", 10);
        put("d", 4);

        boolean right = evictions == 2 && CACHE.keys().equals(List.of("a", "d"));
        String verdict = right
                ? "VERDICT: PASS  7 frames, 2 evictions (b, then c), and the cache "
                        + "ends holding [a, d]"
                : "VERDICT: FAIL  the trace is not the one the page describes";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u01/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        out.append(" \"legend\": \"Each box is a node of the list, hottest on the "
                + "left, coldest on the right. The real list has one sentinel between "
                + "its two ends; it holds no entry and is not drawn. Under the boxes "
                + "are the keys the map holds.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", FRAMES));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter("lab/u01/runs/trace.json",
                StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        System.out.println(verdict);
    }

    private static void put(String key, int value) {
        List<String> before = CACHE.keys();
        CACHE.put(key, value);
        List<String> after = CACHE.keys();
        String evicted = null;
        for (String old : before) if (!after.contains(old)) evicted = old;
        if (evicted != null) evictions++;
        String mark = before.contains(key) ? "moved" : "new";
        frame("put " + key + "=" + value, null, evicted, key, mark);
    }

    private static void get(String key) {
        Integer value = CACHE.get(key);
        frame("get " + key, value == null ? "null, a miss" : String.valueOf(value),
                null, key, "moved");
    }

    private static void frame(String op, String result, String evicted, String key,
            String mark) {
        List<String> hotFirst = new ArrayList<>(CACHE.keys());
        Collections.reverse(hotFirst);
        Audit<String> audit = CACHE.audit();
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        if (result != null) f.append(", \"result\": \"").append(result).append("\"");
        if (evicted != null) f.append(", \"evicted\": \"").append(evicted).append("\"");
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"\"");
            if (k.equals(key)) f.append(", \"mark\": \"").append(mark).append("\"");
            f.append("}");
        }
        f.append("], \"index\": [");
        int i = 0;
        for (String k : new TreeSet<>(audit.index)) {
            f.append(i++ == 0 ? "" : ", ").append("\"").append(k).append("\"");
        }
        f.append("]}");
        FRAMES.add(f.toString());
    }
}
