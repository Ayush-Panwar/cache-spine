package lab.u03.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import lab.u03.steps.Peek;
import lab.u03.steps.Spy;
import models.ManualClock;
import models.Node;
import services.Cache;
import services.CacheBuilder;
import strategies.LruPolicy;

/**
 * Records the finished cache through eleven events, one frame after each, as the
 * page's stepper reads it. Capacity 3, least recently used, expire after write. A
 * frame holds the nodes hottest first, each with its deadline, and under them the
 * pairs the heap holds. Writes lab/u03/runs/trace.json. Run from the stage root.
 */
public final class Trace {
    // each event: what the frame is called, then how it is done
    private static final String[][] EVENTS = {
        {"put a for 10", "put", "a", "10"},
        {"put b for 30", "put", "b", "30"},
        {"put c", "put", "c", "0"},
        {"the clock moves to 10", "tick", "10", ""},
        {"get a", "get", "a", ""},
        {"put a", "put", "a", "0"},
        {"put b for 30 again", "put", "b", "30"},
        {"the clock moves to 30", "tick", "20", ""},
        {"put d", "put", "d", "0"},
        {"the clock moves to 40", "tick", "10", ""},
        {"put e", "put", "e", "0"},
    };

    public static void main(String[] args) throws Exception {
        ManualClock clock = new ManualClock();
        Spy<String, String> spy = new Spy<>(new LruPolicy<>());
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(3)
                .clock(clock).policy(() -> spy).build();
        List<String> frames = new ArrayList<>();
        List<String> evicted = new ArrayList<>();
        List<String> expired = new ArrayList<>();
        for (String[] event : EVENTS) {
            int removedBefore = spy.removed.size();
            String said;
            String result = null;
            String mark = null;
            String key = event[2];
            if (event[1].equals("tick")) {
                clock.advance(Long.parseLong(event[2]));
                said = "";
                key = null;
            } else if (event[1].equals("get")) {
                spy.sinceLast();
                String got = cache.get(key);
                said = spy.sinceLast();
                result = got == null ? "null" : "a hit";
                mark = got == null ? null : "moved";
            } else {
                boolean held = cache.audit().index.contains(key);
                spy.sinceLast();
                cache.put(key, "v", Long.parseLong(event[3]));
                said = spy.sinceLast();
                mark = held && !said.contains("onRemove(" + key + ")") ? "moved"
                        : "new";
            }
            // a node the rule was asked to pick is an eviction; any other exit here
            // is an expiry
            String out = null;
            for (int i = removedBefore; i < spy.removed.size(); i++) {
                String gone = spy.removed.get(i);
                if (said.contains("coldFirst(), onRemove(" + gone + ")")) {
                    evicted.add(gone);
                    out = gone;
                } else {
                    expired.add(gone);
                    result = (result == null ? "" : result + "; ") + gone
                            + " had expired and left";
                }
            }
            frames.add(frame(spy, cache, event[0], result, out, key, mark));
        }
        boolean right = evicted.equals(List.of("c"))
                && expired.equals(List.of("a", "b")) && Peek.pairs(cache) == 0;
        String verdict = right
                ? "VERDICT: PASS  " + frames.size() + " frames, 1 eviction (c), 2 "
                        + "expiries (a, then b), 0 pairs left"
                : "VERDICT: FAIL  the trace is not the one the page describes";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u03/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n");
        out.append(" \"indexLabel\": \"the heap's pairs, deadline:key\",\n");
        out.append(" \"legend\": \"Each box is a node, the most recently used on the "
                + "left. Under the key is the tick it stops being live. Under the "
                + "boxes are the pairs the heap holds, earliest first; a pair can be "
                + "stale.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter("lab/u03/runs/trace.json",
                StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        System.out.println("evicted " + evicted + ", expired " + expired);
        System.out.println(verdict);
    }

    private static String frame(Spy<String, String> spy, Cache<String, String> cache,
            String op, String result, String evicted, String key, String mark) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        if (result != null) f.append(", \"result\": \"").append(result).append("\"");
        if (evicted != null) f.append(", \"evicted\": \"").append(evicted).append("\"");
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            Node<String, String> node = spy.nodes.get(k);
            String until = node.expiresAt == Long.MAX_VALUE ? "never"
                    : "until " + node.expiresAt;
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(until).append("\"");
            if (k.equals(key) && mark != null) {
                f.append(", \"mark\": \"").append(mark).append("\"");
            }
            f.append("}");
        }
        f.append("], \"index\": [");
        List<String> pairs = Peek.list(cache);
        for (int i = 0; i < pairs.size(); i++) {
            f.append(i == 0 ? "" : ", ").append("\"").append(pairs.get(i)).append("\"");
        }
        f.append("]}");
        return f.toString();
    }
}
