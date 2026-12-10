package lab.u01.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import services.Cache;

/**
 * Records the finished cache, one operation at a time, as the frames the page steps
 * through. Every frame is read from audit(); nothing in it is typed.
 * run-all.sh sends what this prints to lab/u01/runs/trace.json.
 */
public class Trace {
    static final Cache<String, Integer> cache = new Cache<>(3);
    static final List<String> frames = new ArrayList<>();

    @SuppressWarnings("unchecked")
    static void frame(String op, String key, String result) {
        List<String> before = frames.isEmpty() ? new ArrayList<>() : lastKeys;
        Map<String, Object> audit = cache.audit();
        List<String> keys = (List<String>) audit.get("listKeys");
        List<Integer> values = (List<Integer>) audit.get("listValues");

        String evicted = "";
        for (String k : before) {
            if (!keys.contains(k)) evicted = k;
        }
        StringBuilder list = new StringBuilder();
        for (int i = 0; i < keys.size(); i++) {
            String k = keys.get(i);
            String mark = !k.equals(key) ? ""
                : before.contains(k) ? "moved" : "new";
            if (i > 0) list.append(", ");
            list.append("{\"key\": \"").append(k).append("\", \"value\": \"")
                .append(values.get(i)).append("\", \"mark\": \"").append(mark)
                .append("\"}");
        }
        StringBuilder index = new StringBuilder();
        for (Object k : new TreeSet<>((List<String>) audit.get("mapKeys"))) {
            if (index.length() > 0) index.append(", ");
            index.append("\"").append(k).append("\"");
        }
        frames.add("  {\"op\": \"" + op + "\", \"result\": \"" + result
            + "\", \"evicted\": \"" + evicted + "\",\n   \"list\": [" + list
            + "],\n   \"index\": [" + index + "]}");
        lastKeys = new ArrayList<>(keys);
    }

    static List<String> lastKeys = new ArrayList<>();

    static void put(String key, int value) {
        cache.put(key, value);
        frame("put(" + key + ", " + value + ")", key, "");
    }

    static void get(String key) {
        Integer v = cache.get(key);
        frame("get(" + key + ")", key, v == null ? "null, a miss" : "" + v);
    }

    public static void main(String[] args) {
        put("A", 1);
        put("B", 2);
        put("C", 3);
        get("A");
        put("D", 4);
        get("B");
        put("C", 30);
        put("E", 5);
        get("D");

        System.out.println("{");
        System.out.println(" \"indexLabel\": \"map\",");
        System.out.println(" \"legend\": \"Boxes are entries in the list, hottest on the "
            + "left, between the two sentinels. Below them are the keys the map holds. "
            + "Capacity is 3.\",");
        System.out.println(" \"frames\": [");
        System.out.println(String.join(",\n", frames));
        System.out.println(" ]");
        System.out.println("}");
    }
}
