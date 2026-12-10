package lab.u03.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import services.Cache;
import strategies.AfterAccess;
import strategies.AfterWrite;
import strategies.LruPolicy;

/**
 * Records the finished cache, one operation at a time, as the frames the page steps
 * through. Every frame is read from audit(); nothing in it is typed.
 *
 *   java lab.u03.drivers.Trace write     deadlines counted from the last write
 *   java lab.u03.drivers.Trace access    deadlines counted from the last use
 *
 * run-all.sh sends what this prints to lab/u03/runs/trace-<name>.json.
 */
public class Trace {
    static long now = 0;
    static Cache<String, Integer> cache;
    static final List<String> frames = new ArrayList<>();
    static List<String> lastKeys = new ArrayList<>();

    @SuppressWarnings("unchecked")
    static void frame(String op, String result) {
        Map<String, Object> audit = cache.audit();
        List<String> keys = (List<String>) audit.get("listKeys");
        List<Integer> values = (List<Integer>) audit.get("listValues");
        Map<String, Long> deadlines = (Map<String, Long>) audit.get("deadlines");

        List<String> gone = new ArrayList<>(lastKeys);
        gone.removeAll(keys);
        StringBuilder list = new StringBuilder();
        for (int i = 0; i < keys.size(); i++) {
            String k = keys.get(i);
            Long deadline = deadlines.get(k);
            boolean dead = deadline != null && now >= deadline;
            String note = deadline == null ? "never expires"
                : dead ? "expired at " + deadline + ", still held"
                : "expires at " + deadline;
            if (i > 0) list.append(", ");
            list.append("{\"key\": \"").append(k).append("\", \"value\": \"")
                .append(values.get(i)).append("\", \"mark\": \"")
                .append(dead ? "stale" : "").append("\", \"note\": \"").append(note)
                .append("\"}");
        }
        StringBuilder heap = new StringBuilder();
        for (Object pair : (List<?>) audit.get("heap")) {
            if (heap.length() > 0) heap.append(", ");
            heap.append("\"").append(pair).append("\"");
        }
        String said = "tick " + now + (result.isEmpty() ? "" : " · " + result)
            + (gone.isEmpty() ? "" : " · left: " + String.join(", ", gone));
        frames.add("  {\"op\": \"" + op + "\", \"result\": \"" + said
            + "\", \"evicted\": \"\",\n   \"list\": [" + list + "],\n   \"index\": ["
            + heap + "]}");
        lastKeys = new ArrayList<>(keys);
    }

    static void put(String key, int value) {
        cache.put(key, value);
        frame("put(" + key + ", " + value + ")", "");
    }

    static void get(String key) {
        Integer v = cache.get(key);
        frame("get(" + key + ")", v == null ? "null, a miss" : "returned " + v);
    }

    static void tickTo(long tick) {
        now = tick;
        frame("tick to " + tick, "the clock moved, nothing else");
    }

    static void sweep(int maxWork) {
        int left = cache.sweep(maxWork);
        frame("sweep(" + maxWork + ")", "returned " + left);
    }

    public static void main(String[] args) {
        boolean access = args[0].equals("access");
        cache = new Cache<>(3, new LruPolicy<>(), () -> now, 5,
            access ? new AfterAccess() : new AfterWrite());
        put("A", 1);
        put("B", 2);
        tickTo(3);
        get("A");
        put("B", 20);
        tickTo(5);
        get("A");
        put("C", 3);
        tickTo(8);
        get("B");
        put("D", 4);
        tickTo(10);
        sweep(1);
        sweep(1);
        System.out.println("{");
        System.out.println(" \"indexLabel\": \"heap\",");
        System.out.println(" \"ends\": false,");
        System.out.println(" \"legend\": \"The rule is lru, the capacity 3, the time to "
            + "live 5, counted from the last " + (access ? "use" : "write") + ". Boxes "
            + "are the keys the cache holds, most recently used on the left, each with "
            + "its value and its deadline. A hatched box has expired and nothing has "
            + "cleared it yet. Below are the pairs in the heap, written deadline:key, "
            + "earliest first. A pair that no longer matches its entry's deadline is "
            + "stale.\",");
        System.out.println(" \"frames\": [");
        System.out.println(String.join(",\n", frames));
        System.out.println(" ]");
        System.out.println("}");
    }
}
