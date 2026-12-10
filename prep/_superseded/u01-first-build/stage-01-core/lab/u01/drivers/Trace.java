package lab.u01.drivers;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import lab.oracle.Invariants;
import services.Cache;

/**
 * Runs one short script on whichever services.Cache is on the classpath, prints
 * what each operation did, and writes the same steps as a recording for the page.
 *
 *   java lab.u01.drivers.Trace <recording.json> <caption>
 */
public final class Trace {
    private static final String[][] SCRIPT = {
        {"put", "1", "A"}, {"put", "2", "B"}, {"put", "3", "C"}, {"get", "1"},
        {"put", "3", "C2"}, {"get", "2"}, {"put", "4", "D"},
    };

    public static void main(String[] args) throws IOException {
        Cache<Integer, String> cache = new Cache<>(3);
        List<String> frames = new ArrayList<>();
        String broke = null;

        System.out.println("capacity 3");
        System.out.printf("%-12s %-10s %-10s %-12s %s%n",
            "operation", "answer", "evicted", "coldest 1st", "size");
        for (String[] step : SCRIPT) {
            Integer key = Integer.valueOf(step[1]);
            List<Integer> before = cache.audit().ruleKeysColdFirst();
            String op;
            String answer;
            if (step[0].equals("put")) {
                op = "put(" + key + ", " + step[2] + ")";
                cache.put(key, step[2]);
                answer = before.contains(key) ? "update" : "new key";
            } else {
                op = "get(" + key + ")";
                String got = cache.get(key);
                answer = got == null ? "a miss" : got;
            }
            List<Integer> after = cache.audit().ruleKeysColdFirst();
            List<Integer> gone = new ArrayList<>(before);
            gone.removeAll(after);
            String evicted = gone.isEmpty() ? null : join(gone);

            System.out.printf("%-12s %-10s %-10s %-12s %d%n", op, answer,
                evicted == null ? "-" : evicted, after, cache.size());
            frames.add(frame(op, answer, evicted, before, after, key,
                cache.audit().indexKeys()));
            if (broke == null) broke = Invariants.firstBroken(cache);
        }

        String json = "{\n \"caption\": \"" + args[1] + "\",\n"
            + " \"indexLabel\": \"the keys the index can answer\",\n"
            + " \"ends\": false,\n"
            + " \"legend\": \"Each box is one entry the rule is ordering, hottest"
            + " on the left and coldest on the right. Under them are the keys"
            + " the index holds. A key that has just left the index is listed"
            + " last, after the ones still held.\",\n"
            + " \"frames\": [\n  " + String.join(",\n  ", frames) + "\n ]\n}\n";
        Files.writeString(Path.of(args[0]), json);

        System.out.println();
        System.out.println(broke == null
            ? "VERDICT: PASS the index and the rule agreed after all "
                + SCRIPT.length + " operations"
            : "VERDICT: FAIL " + broke);
    }

    private static String frame(String op, String answer, String evicted,
            List<Integer> before, List<Integer> after, Integer touched,
            List<Integer> indexKeys) {
        List<Integer> hotFirst = new ArrayList<>(after);
        Collections.reverse(hotFirst);
        List<String> cells = new ArrayList<>();
        for (Integer key : hotFirst) {
            String mark = !before.contains(key) ? "new"
                : key.equals(touched) ? "moved" : "";
            cells.add("{\"key\":\"" + key + "\",\"value\":\"\",\"mark\":\""
                + mark + "\"}");
        }
        List<Integer> index = new ArrayList<>(indexKeys);
        Collections.sort(index);
        List<String> keys = new ArrayList<>();
        for (Integer key : index) keys.add("\"" + key + "\"");
        return "{\"op\":\"" + op + "\",\"result\":\"" + answer + "\",\"evicted\":"
            + (evicted == null ? "null" : "\"" + evicted + "\"")
            + ",\"list\":[" + String.join(",", cells) + "]"
            + ",\"index\":[" + String.join(",", keys) + "]}";
    }

    private static String join(List<Integer> keys) {
        List<String> words = new ArrayList<>();
        for (Integer key : keys) words.add(String.valueOf(key));
        return String.join(", ", words);
    }
}
