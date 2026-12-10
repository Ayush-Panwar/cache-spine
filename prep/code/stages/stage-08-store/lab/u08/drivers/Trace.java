package lab.u08.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import models.Audit;
import repository.MapStore;
import services.Cache;
import services.CacheBuilder;

/**
 * Records the finished cache, capacity 2, write-behind four at a time, through
 * nine operations, one frame after each, as the page's stepper reads it. Writes
 * lab/u08/runs/trace-store.json. Run from the stage root. Everything in a frame
 * is read after the operation: the entries and which are dirty from the audit,
 * the rows from the store, what left from the listener.
 */
public final class Trace {
    private static final String[][] OPS = {
        {"put", "a", "1"}, {"put", "b", "2"}, {"get", "a", ""},
        {"put", "c", "3"}, {"get", "b", ""}, {"put", "c", "30"},
        {"invalidate", "c", ""}, {"remove", "b", ""}, {"get", "b", ""}};

    public static void main(String[] args) throws Exception {
        MapStore<String, String> store = new MapStore<>();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).store(store).writeBehind(4)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        List<String> frames = new ArrayList<>();
        int forced = 0;
        int storeCalls = 0;
        for (String[] op : OPS) {
            String key = op[1];
            boolean held = cache.containsKey(key);
            int waitingBefore = cache.audit().queued;
            int writesBefore = store.writes.get();
            int readsBefore = store.reads.get();
            heard.clear();
            String label = op[0] + " " + key;
            String got = "";
            if (op[0].equals("put")) {
                cache.put(key, op[2]);
                label += "=" + op[2];
            } else if (op[0].equals("get")) {
                got = "returned " + cache.get(key) + "; ";
            } else if (op[0].equals("invalidate")) {
                cache.invalidate(key);
            } else {
                cache.remove(key);
            }
            Audit<String> audit = cache.audit();
            int wrote = store.writes.get() - writesBefore;
            int read = store.reads.get() - readsBefore;
            storeCalls += wrote + read;
            if (wrote > 0 && waitingBefore + 1 < 4) forced++;
            List<String> left = new ArrayList<>();
            for (String told : heard) {
                if (!told.startsWith("REPLACED ")) {
                    left.add(told.substring(told.indexOf(' ') + 1) + " ("
                            + told.substring(0, told.indexOf(' ')) + ")");
                }
            }
            String result = got + (wrote > 0 ? "flushed " + wrote
                    + (wrote == 1 ? " write; " : " writes; ") : "")
                    + (read > 0 ? "read the store; " : "")
                    + "waiting: " + audit.queued;
            String mark = !cache.containsKey(key) ? null
                    : held ? "moved" : "new";
            frames.add(frame(cache, audit, store.rows(), label, result, left,
                    key, mark));
            System.out.println(String.format("%-13s dirty %-7s waiting: %d   "
                    + "store %s", label, new java.util.TreeSet<>(audit.dirty),
                    audit.queued, store.rows()));
        }
        boolean right = frames.size() == 9 && forced == 3 && storeCalls == 7
                && cache.audit().queued == 0;
        String verdict = right
                ? "VERDICT: PASS  " + frames.size() + " frames, " + forced
                        + " flushes forced before the batch was full, "
                        + storeCalls + " calls to the store"
                : "VERDICT: FAIL  the trace is not the one the page describes ("
                        + forced + " forced, " + storeCalls + " calls)";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u08/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the store\",\n");
        out.append(" \"legend\": \"Each box is an entry of the cache: its key, "
                + "and after it its value; 'dirty' means the store does not "
                + "have that value yet. The one that leaves last is on the "
                + "left. Whoever left, for any cause, is named after the word evicted, with the cause. Capacity 2; writes wait until there are 4. Under the "
                + "boxes are the rows the store holds.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter(
                "lab/u08/runs/trace-store.json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        System.out.println(verdict);
    }

    private static String frame(Cache<String, String> cache, Audit<String> audit,
            Map<String, String> rows, String op, String result,
            List<String> left, String key, String mark) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        f.append(", \"result\": \"").append(result).append("\"");
        if (!left.isEmpty()) {
            f.append(", \"evicted\": \"").append(String.join(", ", left))
                    .append("\"");
        }
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(cache.peek(k))
                    .append(audit.dirty.contains(k) ? ", dirty" : "")
                    .append("\"");
            if (k.equals(key) && mark != null) {
                f.append(", \"mark\": \"").append(mark).append("\"");
            }
            f.append("}");
        }
        f.append("], \"index\": [");
        int i = 0;
        for (Map.Entry<String, String> row : rows.entrySet()) {
            f.append(i++ == 0 ? "" : ", ").append("\"").append(row.getKey())
                    .append("=").append(row.getValue()).append("\"");
        }
        f.append("]}");
        return f.toString();
    }
}
