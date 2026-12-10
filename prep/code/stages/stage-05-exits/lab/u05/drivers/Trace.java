package lab.u05.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Records the finished cache through nine operations, one frame after each, as the
 * page's stepper reads it: the entries, most recently used on the left, and under
 * them everything the listener has heard so far. Writes lab/u05/runs/trace.json.
 * Run from the stage root.
 */
public final class Trace {
    private static final List<String> heard = new ArrayList<>();
    private static final List<String> frames = new ArrayList<>();
    private static final ManualClock clock = new ManualClock();
    private static final Cache<String, String> cache =
            new CacheBuilder<String, String>()
                    .capacity(2).clock(clock)
                    .listener(event -> heard.add(event.toString()))
                    .build();

    public static void main(String[] args) throws Exception {
        cache.put("a", "1");
        frame("put a", "a", "new", null);
        cache.put("b", "2");
        frame("put b", "b", "new", null);
        cache.put("c", "3");
        frame("put c", "c", "new", null);
        cache.put("b", "20");
        frame("put b=20", "b", "moved", null);
        cache.remove("b");
        frame("remove b", null, null, null);
        cache.put("t", "9", 5);
        frame("put t, to live 5", "t", "new", null);
        clock.advance(5);
        frame("5 ticks pass", null, null, "t");
        cache.sweep(10);
        frame("sweep", null, null, null);
        cache.clear();
        frame("clear", null, null, null);

        boolean right = frames.size() == 9 && heard.toString().equals(
                "[EVICTED a=1, REPLACED b=2, REMOVED b=20, EXPIRED t=9,"
                + " CLEARED c=3]");
        String verdict = right
                ? "VERDICT: PASS  9 frames, 5 events, one of each cause"
                : "VERDICT: FAIL  the trace is not the one the page describes";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u05/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n");
        out.append(" \"indexLabel\": \"the listener has heard\",\n");
        out.append(" \"legend\": \"Each box is an entry the cache holds, the most"
                + " recently used on the left. Under the boxes is everything the"
                + " listener has been told so far; what the last step added is"
                + " marked.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter("lab/u05/runs/trace.json",
                StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        System.out.println("heard, in order: " + heard);
        System.out.println(verdict);
    }

    private static int told;

    private static void frame(String op, String key, String mark, String late) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        if (heard.size() > told) {
            f.append(", \"result\": \"told: ")
                    .append(String.join(", ", heard.subList(told, heard.size())))
                    .append("\"");
        } else {
            f.append(", \"result\": \"nothing told\"");
        }
        told = heard.size();
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(peekQuietly(k, late))
                    .append("\"");
            if (k.equals(late)) {
                f.append(", \"note\": \"past its deadline, still held\"");
            } else if (k.equals(key)) {
                f.append(", \"mark\": \"").append(mark).append("\"");
            }
            f.append("}");
        }
        f.append("], \"index\": [");
        for (int i = 0; i < heard.size(); i++) {
            f.append(i == 0 ? "" : ", ").append("\"").append(heard.get(i))
                    .append("\"");
        }
        f.append("]}");
        frames.add(f.toString());
    }

    /**
     * The value of a held key. A recorder must not change what it records, and a
     * peek at an entry past its deadline would make it leave, so that one entry's
     * value is written from what was put.
     */
    private static String peekQuietly(String key, String late) {
        return key.equals(late) ? "9" : cache.peek(key);
    }
}
