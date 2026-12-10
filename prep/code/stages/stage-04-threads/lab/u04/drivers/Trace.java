package lab.u04.drivers;

import java.io.PrintWriter;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.function.BiConsumer;
import lab.u04.steps.Gate;
import lab.u04.steps.Schedules.Worker;
import models.ManualClock;
import strategies.ExpireAfterWrite;
import strategies.LruPolicy;

/**
 * Records schedule 1 (two new keys, room for one) frame by frame, twice: on stage
 * 3's cache, which has no lock (the copy in lab/u04/steps/s1), and on this stage's
 * cache. Writes lab/u04/runs/trace-nolock.json and trace-lock.json for the page's
 * stepper. Run from the stage root.
 *
 * A frame is taken while a thread is stopped inside the cache, where keys() and
 * audit() would wait for the lock. So the recorder reads the map by reflection and
 * the order from the rule itself. It changes nothing.
 */
public final class Trace {
    public static void main(String[] args) throws Exception {
        Gate first = new Gate();
        lab.u04.steps.s1.Cache<String, Integer> bare =
                new lab.u04.steps.s1.CacheBuilder<String, Integer>().capacity(3)
                .clock(new ManualClock())
                .policy(() -> first.rule(new LruPolicy<>())).expireAfterWrite(100)
                .expiry(first.expiry(new ExpireAfterWrite())).build();
        String one = record("nolock", first, bare, bare::put);

        Gate second = new Gate();
        services.Cache<String, Integer> locked =
                new services.CacheBuilder<String, Integer>().capacity(3)
                .clock(new ManualClock())
                .policy(() -> second.rule(new LruPolicy<>())).expireAfterWrite(100)
                .expiry(second.expiry(new ExpireAfterWrite())).build();
        String two = record("lock", second, locked, locked::put);

        System.out.println("no lock:  " + one);
        System.out.println("one lock: " + two);
        System.out.println(one.startsWith("VERDICT: PASS")
                && two.startsWith("VERDICT: PASS")
                ? "VERDICT: PASS  2 recordings of 5 frames each"
                : "VERDICT: FAIL  a recording is not what the page describes");
    }

    private static String record(String name, Gate gate, Object cache,
            BiConsumer<String, Integer> put) throws Exception {
        List<String> frames = new ArrayList<>();
        put.accept("a", 1);
        put.accept("b", 2);
        frames.add(frame("start", "a and b are held; capacity 3", null, gate, cache,
                null));
        gate.stop("A", "afterCreate");
        Worker a = Worker.run("A", () -> put.accept("c", 3));
        gate.awaitStopped();
        frames.add(frame("A: put c", "A counted 2 of 3: room. Stopped before it "
                + "stores c", null, gate, cache, null));
        Worker b = Worker.run("B", () -> put.accept("d", 4));
        boolean waited = b.settle().equals("waiting");
        frames.add(frame("B: put d", waited ? "B is waiting for the lock A holds"
                : "B counted 2 of 3 as well, and stored d", null, gate, cache,
                waited ? null : "d"));
        if (waited) gate.stop("B", "onRemove");
        gate.release("A");
        a.join(5000);
        String evicted = null;
        if (waited) {
            // B is stopped again where it has picked who leaves and removed nothing
            gate.awaitStopped("B");
            frames.add(frame("A is released", "A stored c and unlocked. B has the "
                    + "lock now, and counts 3 of 3: full", null, gate, cache, "c"));
            gate.release("B");
            b.join(5000);
            evicted = keys(cache).contains("a") ? null : "a";
            frames.add(frame("at the end", "B made room first, then stored d: "
                    + keys(cache).size() + " entries, capacity 3", evicted, gate,
                    cache, "d"));
        } else {
            b.join(5000);
            frames.add(frame("A is released", "A stores c: it had counted before B "
                    + "stored", null, gate, cache, "c"));
            frames.add(frame("at the end", keys(cache).size()
                    + " entries, capacity 3", null, gate, cache, null));
        }
        int size = keys(cache).size();
        boolean right = waited ? size == 3 && "a".equals(evicted) : size == 4;
        String verdict = right
                ? "VERDICT: PASS  5 frames; " + size + " entries at the end, B "
                        + (waited ? "waited" : "did not wait")
                : "VERDICT: FAIL  the trace is not the one the page describes";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u04/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        out.append(" \"legend\": \"Each box is a node in the rule's order, the one "
                + "used last on the left. Under the boxes are the keys the map "
                + "holds.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter("lab/u04/runs/trace-" + name
                + ".json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        return verdict;
    }

    private static TreeSet<String> keys(Object cache) throws Exception {
        Field map = cache.getClass().getDeclaredField("map");
        map.setAccessible(true);
        TreeSet<String> keys = new TreeSet<>();
        for (Object key : ((Map<?, ?>) map.get(cache)).keySet()) {
            keys.add(String.valueOf(key));
        }
        return keys;
    }

    /** One frame: the rule's order, hottest first, and the keys of the map. */
    private static String frame(String op, String result, String evicted, Gate gate,
            Object cache, String fresh) throws Exception {
        List<Object> hotFirst = new ArrayList<>(gate.order());
        Collections.reverse(hotFirst);
        TreeSet<String> index = keys(cache);
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        f.append(", \"result\": \"").append(result).append("\"");
        if (evicted != null) f.append(", \"evicted\": \"").append(evicted).append("\"");
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            Object key = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(key)
                    .append("\", \"value\": \"\"");
            if (key.equals(fresh)) f.append(", \"mark\": \"new\"");
            f.append("}");
        }
        f.append("], \"index\": [");
        int i = 0;
        for (String key : index) {
            f.append(i++ == 0 ? "" : ", ").append("\"").append(key).append("\"");
        }
        f.append("]}");
        return f.toString();
    }
}
