package lab.u01.drivers;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import services.Cache;

/**
 * Records the finished cache, one frame per operation, as JSON on standard output.
 * The runner sends it to lab/u01/runs/trace.json. The order comes from keys(), the
 * map's keys from audit(), and the values from what this driver itself wrote.
 */
public final class Trace {
    private static final Cache<String, Integer> CACHE = new Cache<>(3);
    private static final Map<String, Integer> WRITTEN = new HashMap<>();
    private static final List<String> FRAMES = new ArrayList<>();

    public static void main(String[] args) {
        put("a", 1);
        put("b", 2);
        put("c", 3);
        get("a");
        put("d", 4);
        get("b");
        put("c", 30);
        put("e", 5);
        get("z");
        System.out.println("{");
        System.out.println(" \"ends\": false,");
        System.out.println(" \"indexLabel\": \"the map\",");
        System.out.println(" \"legend\": \"Boxes are the list's nodes, hottest on the left, "
            + "coldest on the right. The sentinel is not drawn. Below them are the keys "
            + "the map holds. Recorded from the finished cache at capacity 3.\",");
        System.out.println(" \"frames\": [");
        System.out.println(String.join(",\n", FRAMES));
        System.out.println(" ]");
        System.out.println("}");
    }

    private static void put(String key, int value) {
        List<String> before = CACHE.keys();
        CACHE.put(key, value);
        WRITTEN.put(key, value);
        List<String> after = CACHE.keys();
        String evicted = "";
        for (String old : before) if (!after.contains(old)) evicted = old;
        frame("put " + key + "=" + value, "", evicted, key, before.contains(key) ? "moved" : "new");
    }

    private static void get(String key) {
        Integer got = CACHE.get(key);
        frame("get " + key, got == null ? "null, a miss" : "" + got, "", key, "moved");
    }

    private static void frame(String op, String result, String evicted, String key, String mark) {
        List<String> coldFirst = CACHE.keys();
        StringBuilder cells = new StringBuilder();
        for (int i = coldFirst.size() - 1; i >= 0; i--) {
            String k = coldFirst.get(i);
            if (cells.length() > 0) cells.append(", ");
            cells.append("{\"key\": \"").append(k).append("\", \"value\": \"")
                .append(WRITTEN.get(k)).append("\"");
            if (k.equals(key)) cells.append(", \"mark\": \"").append(mark).append("\"");
            cells.append("}");
        }
        StringBuilder index = new StringBuilder();
        for (String k : new TreeSet<>(CACHE.audit().index)) {
            if (index.length() > 0) index.append(", ");
            index.append("\"").append(k).append("\"");
        }
        FRAMES.add("  {\"op\": \"" + op + "\", \"result\": \"" + result + "\", \"evicted\": \""
            + evicted + "\", \"list\": [" + cells + "], \"index\": [" + index + "]}");
    }
}
