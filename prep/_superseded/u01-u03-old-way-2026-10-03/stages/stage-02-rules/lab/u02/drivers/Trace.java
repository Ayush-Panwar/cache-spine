package lab.u02.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import services.Cache;
import strategies.Policies;

/**
 * Records the finished cache, one operation at a time, as the frames the page steps
 * through. Every frame is read from audit(); nothing in it is typed.
 *
 *   java lab.u02.drivers.Trace lru      one script under the rule named
 *   java lab.u02.drivers.Trace switch   a cache whose rule is changed twice
 *
 * run-all.sh sends what this prints to lab/u02/runs/trace-<name>.json.
 */
public class Trace {
    static Cache<String, Integer> cache;
    static final List<String> frames = new ArrayList<>();
    static List<String> lastKeys = new ArrayList<>();

    @SuppressWarnings("unchecked")
    static void frame(String op, String key, String result) {
        List<String> before = lastKeys;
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
            boolean last = i == keys.size() - 1;
            String note = !k.equals(key) ? "" : before.contains(k) ? "just used" : "new";
            if (last) note = note.isEmpty() ? "leaves next" : note + ", leaves next";
            if (i > 0) list.append(", ");
            list.append("{\"key\": \"").append(k).append("\", \"value\": \"")
                .append(values.get(i)).append("\", \"mark\": \"")
                .append(last ? "victim" : "").append("\", \"note\": \"").append(note)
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

    static void put(String key, int value) {
        cache.put(key, value);
        frame("put(" + key + ", " + value + ")", key, "");
    }

    static void get(String key) {
        Integer v = cache.get(key);
        frame("get(" + key + ")", key, v == null ? "null, a miss" : "" + v);
    }

    static void setPolicy(String rule) {
        cache.setPolicy(Policies.byName(rule));
        frame("setPolicy(" + rule + ")", "", "the rule is now " + rule);
    }

    public static void main(String[] args) {
        String what = args[0];
        if (what.equals("switch")) {
            cache = new Cache<>(3, Policies.byName("lfu"));
            put("A", 1);
            put("B", 2);
            put("C", 3);
            get("A");
            get("A");
            get("C");
            setPolicy("lru");
            get("B");
            put("D", 4);
            setPolicy("lfu");
            get("B");
            put("E", 5);
        } else {
            cache = new Cache<>(3, Policies.byName(what));
            put("A", 1);
            put("B", 2);
            put("C", 3);
            get("B");
            get("A");
            get("A");
            put("D", 4);
            put("E", 5);
        }
        String legend = what.equals("switch")
            ? "The cache starts under lfu. Boxes are the keys the rule holds, in the "
                + "order it would let them go: the box on the right leaves next."
            : "The rule is " + what + ". Boxes are the keys the rule holds, in the order "
                + "it would let them go: the box on the right leaves next.";
        System.out.println("{");
        System.out.println(" \"indexLabel\": \"map\",");
        System.out.println(" \"ends\": false,");
        System.out.println(" \"legend\": \"" + legend + " Below them are the keys the "
            + "map holds. Capacity is 3.\",");
        System.out.println(" \"frames\": [");
        System.out.println(String.join(",\n", frames));
        System.out.println(" ]");
        System.out.println("}");
    }
}
