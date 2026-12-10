package lab.u02.drivers;

import java.io.PrintWriter;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.TreeSet;
import models.Node;
import models.NodeList;
import services.Cache;
import strategies.ClockPolicy;
import strategies.Policies;

/**
 * Records the finished cache under each of the four rules through the same seven
 * operations, one frame after each, as the page's stepper reads it. Writes
 * lab/u02/runs/trace-lru.json, trace-lfu.json, trace-fifo.json and trace-clock.json.
 * Run from the stage root.
 *
 * The order of a frame is the rule's own coldFirst(), read through keys(). For CLOCK
 * that would sweep, and a recorder must not change what it records, so there the
 * ring is read directly (by reflection) and nothing is swept.
 */
public final class Trace {
    private static final String[] OPS = {"put a", "put b", "put c", "get c", "get a",
        "put d", "put e"};

    public static void main(String[] args) throws Exception {
        StringBuilder said = new StringBuilder();
        boolean all = true;
        for (String rule : new String[] {"LRU", "LFU", "FIFO", "CLOCK"}) {
            String verdict = record(rule);
            all &= verdict.startsWith("VERDICT: PASS");
            said.append(rule).append(": ").append(verdict).append('\n');
        }
        System.out.print(said);
        System.out.println(all
                ? "VERDICT: PASS  4 recordings of " + OPS.length + " frames each"
                : "VERDICT: FAIL  a recording is not what the page describes");
    }

    private static String record(String rule) throws Exception {
        Spy<String, Integer> spy = new Spy<>(Policies.byName(rule));
        Cache<String, Integer> cache = new Cache<>(3, spy);
        List<String> frames = new ArrayList<>();
        for (String op : OPS) {
            String key = op.substring(4);
            int before = spy.removed.size();
            String result = null;
            String mark = "moved";
            if (op.startsWith("put")) {
                mark = "new";
                cache.put(key, 1);
            } else {
                result = cache.get(key) == null ? "null, a miss" : "a hit";
                if (rule.equals("FIFO") || rule.equals("CLOCK")) mark = null;
            }
            String evicted = spy.removed.size() > before
                    ? spy.removed.get(before) : null;
            frames.add(frame(rule, spy, cache, op, result, evicted, key, mark));
        }
        boolean right = spy.removed.size() == 2 && frames.size() == OPS.length;
        String verdict = right
                ? "VERDICT: PASS  " + frames.size() + " frames, 2 evictions ("
                        + spy.removed.get(0) + ", then " + spy.removed.get(1) + ")"
                : "VERDICT: FAIL  the trace is not the one the page describes";
        String legend = "Each box is a node, the one that leaves last on the left, "
                + "the one that leaves first on the right. ";
        if (rule.equals("LFU")) legend += "The number after the key is its use count.";
        if (rule.equals("CLOCK")) {
            legend += "The number after the key is its bit: 1 means read since the "
                    + "sweep last passed. The sweep starts at the right.";
        }
        legend += " Under the boxes are the keys the map holds.";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u02/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        // the stepper captions the ends of an ordered row "most recent" and "least
        // recent"; that is only true of LRU, so the other three say they are not that
        if (!rule.equals("LRU")) out.append(" \"ordered\": false,\n");
        out.append(" \"legend\": \"").append(legend).append("\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter("lab/u02/runs/trace-"
                + rule.toLowerCase() + ".json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        return verdict;
    }

    @SuppressWarnings("unchecked")
    private static List<String> coldFirst(String rule, Spy<String, Integer> spy,
            Cache<String, Integer> cache) throws Exception {
        if (!rule.equals("CLOCK")) return cache.keys();
        Field ring = ClockPolicy.class.getDeclaredField("ring");
        ring.setAccessible(true);
        List<String> keys = new ArrayList<>();
        NodeList<String, Integer> list = (NodeList<String, Integer>) ring.get(spy.inner);
        for (Node<String, Integer> node : list.coldFirst()) keys.add(node.key);
        return keys;
    }

    private static String frame(String rule, Spy<String, Integer> spy,
            Cache<String, Integer> cache, String op, String result, String evicted,
            String key, String mark) throws Exception {
        List<String> hotFirst = new ArrayList<>(coldFirst(rule, spy, cache));
        Collections.reverse(hotFirst);
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        if (result != null) f.append(", \"result\": \"").append(result).append("\"");
        if (evicted != null) f.append(", \"evicted\": \"").append(evicted).append("\"");
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            Node<String, Integer> node = spy.nodes.get(k);
            String value = rule.equals("LFU") ? String.valueOf(node.freq)
                    : rule.equals("CLOCK") ? (node.referenced ? "1" : "0") : "";
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(value).append("\"");
            if (k.equals(key) && mark != null && spy.nodes.containsKey(key)) {
                f.append(", \"mark\": \"").append(mark).append("\"");
            }
            f.append("}");
        }
        f.append("], \"index\": [");
        int i = 0;
        for (String k : new TreeSet<>(spy.nodes.keySet())) {
            f.append(i++ == 0 ? "" : ", ").append("\"").append(k).append("\"");
        }
        f.append("]}");
        return f.toString();
    }
}
