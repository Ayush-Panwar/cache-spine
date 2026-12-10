package lab.u11.drivers;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import lab.u11.steps.Out;
import models.LevelSpec;
import models.ManualClock;
import services.LeveledCache;

/**
 * Records eleven operations on the finished cache as frames for the page's
 * stepper: after each one, which key is in which level, what the outside was
 * told, and what the operation cost. Writes lab/u11/runs/trace-levels.json and
 * prints a summary that ends in a VERDICT line.
 */
public final class Trace {
    private static final List<String> frames = new ArrayList<>();
    private static final List<String> heard = new ArrayList<>();
    private static final Map<String, String> values = new HashMap<>();
    private static Map<String, Integer> before = new HashMap<>();
    private static LeveledCache<String, String> cache;
    private static int moves;
    private static int exits;

    public static void main(String[] args) throws Exception {
        LevelSpec[] specs = {
            new LevelSpec(2, "LRU", 1, 2),
            new LevelSpec(2, "LRU", 4, 8),
            new LevelSpec(2, "LRU", 16, 32),
        };
        cache = new LeveledCache<>(3, i -> specs[i], new ManualClock(),
                event -> heard.add(event.toString()), null, 5);
        for (String key : new String[] {"a", "b", "c", "d", "e"}) put(key, "1");
        get("a");
        put("f", "1");
        put("g", "1");
        put("c", "2");
        get("zz");
        remove("e");

        StringBuilder json = new StringBuilder();
        json.append("{\n \"by\": \"lab/u11/drivers/Trace.java\",\n")
                .append(" \"ends\": false,\n \"ordered\": false,\n")
                .append(" \"indexLabel\": \"live keys\",\n")
                .append(" \"legend\": \"Each box is one entry: its key, its value,"
                        + " and under it the level that holds it. Up to three"
                        + " levels of two entries each; a read of L1, L2, L3 costs"
                        + " 1, 4, 16 and a write 2, 8, 32. The line above the"
                        + " boxes says what the operation returned, what it cost,"
                        + " and what the outside listener was told.\",\n")
                .append(" \"frames\": [\n  ")
                .append(String.join(",\n  ", frames)).append("\n ]\n}\n");
        java.nio.file.Files.writeString(
                java.nio.file.Path.of("lab/u11/runs/trace-levels.json"),
                json.toString());
        Out.line(frames.size() + " frames written to lab/u11/runs/"
                + "trace-levels.json");
        Out.line("entries that changed level: " + moves
                + "; exits told to the outside: " + exits);
        boolean ok = frames.size() == 11 && exits == 2;
        Out.line(ok
                ? "VERDICT: PASS  " + frames.size() + " frames, " + moves
                        + " changes of level, " + exits + " exits told"
                : "VERDICT: FAIL  the recording is not the one the page steps");
    }

    private static void put(String key, String value) {
        heard.clear();
        cache.put(key, value);
        values.put(key, value);
        frame("put " + key + "=" + value, "time " + cache.lastTime(), key);
    }

    private static void get(String key) {
        heard.clear();
        String got = cache.get(key);
        frame("get " + key, "returned " + got + "; time " + cache.lastTime(), null);
    }

    private static void remove(String key) {
        heard.clear();
        String got = cache.remove(key);
        frame("remove " + key, "returned " + got, null);
    }

    private static void frame(String op, String result, String written) {
        Map<String, Integer> now = new HashMap<>();
        StringBuilder list = new StringBuilder();
        for (int level = 0; level < cache.levels(); level++) {
            for (String key : cache.keys(level)) {
                now.put(key, level);
                String note = "L" + (level + 1);
                Integer was = before.get(key);
                if (key.equals(written)) {
                    note += was == null ? ", new" : ", written";
                } else if (was != null && was != level) {
                    note += was > level ? ", moved up" : ", moved down";
                }
                if (was != null && was != level) moves++;
                if (list.length() > 0) list.append(", ");
                list.append("{\"key\": \"").append(key).append("\", \"value\": \"")
                        .append(values.get(key)).append("\", \"note\": \"")
                        .append(note).append("\"}");
            }
        }
        String gone = null;
        for (String told : heard) {
            exits++;
            // the stepper words this box "evicted": only an eviction gets it
            if (told.startsWith("EVICTED")) {
                gone = told.substring(told.indexOf(' ') + 1);
            }
        }
        StringBuilder index = new StringBuilder();
        for (String key : new TreeSet<>(now.keySet())) {
            if (index.length() > 0) index.append(", ");
            index.append('"').append(key).append('"');
        }
        frames.add("{\"op\": \"" + op + "\", \"result\": \"" + result + "; told: "
                + (heard.isEmpty() ? "nothing" : String.join(", ", heard)) + "\""
                + (gone == null ? "" : ", \"evicted\": \"" + gone + "\"")
                + ", \"list\": [" + list + "], \"index\": [" + index + "]}");
        before = now;
    }
}
