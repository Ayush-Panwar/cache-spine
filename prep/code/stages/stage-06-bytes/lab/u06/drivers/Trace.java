package lab.u06.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import models.Audit;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Records the finished cache, budget 10, through eight writes, one frame after
 * each, as the page's stepper reads it. Writes lab/u06/runs/trace-bytes.json.
 * Run from the stage root. Every number in a frame is read from the cache's
 * audit after the write; what left is what the listener was told.
 */
public final class Trace {
    private static final String[][] OPS = {
        {"a", "aaa", "0"}, {"b", "bbb", "0"}, {"c", "ccc", "0"},
        {"d", "ddddd", "0"}, {"big", "xxxxxxxxxxx", "0"},
        {"c", "cccccccc", "0"}, {"t", "tt", "5"}, {"e", "ee", "0"}};

    public static void main(String[] args) throws Exception {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10).clock(clock)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        List<String> frames = new ArrayList<>();
        int evictions = 0;
        int refusals = 0;
        int expiries = 0;
        for (String[] op : OPS) {
            String key = op[0];
            long ttl = Long.parseLong(op[2]);
            String label = "put " + key + ", " + op[1].length() + " bytes";
            if (ttl > 0) label += ", time to live " + ttl;
            if (key.equals("e")) {
                clock.advance(5);
                label = "5 ticks pass; " + label;
            }
            boolean held = cache.containsKey(key);
            long rejected = cache.stats().rejected;
            heard.clear();
            if (ttl > 0) cache.put(key, op[1], ttl);
            else cache.put(key, op[1]);
            boolean refused = cache.stats().rejected > rejected;
            List<String> evicted = new ArrayList<>();
            List<String> expired = new ArrayList<>();
            for (String told : heard) {
                if (told.startsWith("EVICTED ")) evicted.add(told.substring(8));
                if (told.startsWith("EXPIRED ")) expired.add(told.substring(8));
            }
            evictions += evicted.size();
            expiries += expired.size();
            if (refused) refusals++;
            Audit<String> audit = cache.audit();
            String result = (refused ? "refused, nothing changed; " : "")
                    + (expired.isEmpty() ? "" : "expired first: "
                            + String.join(", ", expired) + "; ")
                    + "weight " + audit.weight + " of " + audit.capacity;
            frames.add(frame(cache, audit, label, result, evicted, key,
                    refused ? null : held ? "moved" : "new"));
        }
        boolean right = frames.size() == 8 && evictions == 3 && refusals == 1
                && expiries == 1;
        String verdict = right
                ? "VERDICT: PASS  " + frames.size() + " frames, " + evictions
                        + " evictions, " + refusals + " refusal, " + expiries
                        + " expiry"
                : "VERDICT: FAIL  the trace is not the one the page describes";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u06/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        out.append(" \"legend\": \"Each box is a node: its key, and after it "
                + "its weight in bytes. The one that leaves last is on the "
                + "left, the one that leaves first on the right. The budget is "
                + "10. Under the boxes are the keys the map holds.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter(
                "lab/u06/runs/trace-bytes.json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        System.out.println(verdict);
    }

    private static String frame(Cache<String, String> cache, Audit<String> audit,
            String op, String result, List<String> evicted, String key,
            String mark) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        Map<String, Integer> weights = audit.weights;
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        f.append(", \"result\": \"").append(result).append("\"");
        if (!evicted.isEmpty()) {
            f.append(", \"evicted\": \"").append(String.join(", ", evicted))
                    .append("\"");
        }
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(weights.get(k))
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
