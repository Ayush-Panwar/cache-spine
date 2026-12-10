package lab.u13.drivers;

import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;
import models.Audit;
import models.ManualClock;
import repository.MapStore;
import services.Cache;
import services.CacheBuilder;

/**
 * The recording the page steps through: the cache of AssemblyMain, every concern on,
 * one operation per frame. Each frame is read from audit() after the operation, so
 * nothing in it is typed. Writes lab/u13/runs/trace.json and prints one line per
 * frame.
 */
public class Trace {
    static final List<String> FRAMES = new ArrayList<>();
    static final List<String> LINES = new ArrayList<>();
    static List<String> before = new ArrayList<>();
    static int heardBefore;

    public static void main(String[] args) throws Exception {
        ManualClock clock = new ManualClock();
        MapStore<String, String> store = new MapStore<>();
        store.write("cfg", "cfg");
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(12)
                .policy("LFU")
                .clock(clock)
                .expireAfterWrite(100)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .store(store)
                .writeBehind(2)
                .rememberAbsent(5)
                .skipParents()
                .admission()
                .pinning()
                .build();

        cache.put("a", "aaaa");
        frame(cache, "put a (4 bytes)", "queued for the store: "
                + cache.audit().queued, heard);
        cache.put("b", "bbbb");
        frame(cache, "put b (4 bytes)", "the queue reached 2 and was written: "
                + "store " + store.rows(), heard);
        String cfg = cache.get("cfg");
        frame(cache, "get cfg", "a miss; read through the store: " + cfg, heard);
        String none = cache.get("none");
        frame(cache, "get none", "a miss; the store has no row: " + none
                + "; store reads " + store.reads.get(), heard);
        none = cache.get("none");
        frame(cache, "get none again", "a hit on the remembered absence: " + none
                + "; store reads " + store.reads.get(), heard);
        cache.pin("a");
        frame(cache, "pin a", "", heard);
        cache.addDependency("b", "a");
        frame(cache, "b is computed from a", "a is now a parent as well", heard);
        long rejected = cache.stats().rejected;
        cache.put("c", "cccc");
        frame(cache, "put c (4 bytes)", cache.stats().rejected > rejected
                ? "refused; nothing changed" : "stored", heard);
        rejected = cache.stats().rejected;
        cache.put("c", "cccc");
        frame(cache, "put c again", cache.stats().rejected > rejected
                ? "refused; nothing changed" : "stored", heard);
        clock.advance(100);
        int swept = cache.sweep(100);
        frame(cache, "100 ticks pass; sweep", "swept " + swept, heard);
        cache.flush();
        frame(cache, "flush", "store " + store.rows(), heard);

        StringBuilder json = new StringBuilder("{\n \"by\": "
                + "\"lab/u13/drivers/Trace.java\",\n \"ends\": false,\n"
                + " \"indexLabel\": \"the map\",\n \"legend\": \"Each box is an "
                + "entry: its key, then its weight in bytes. The order is the "
                + "rule's, least frequently used on the right: the first to be "
                + "offered as a victim. 'pinned' and 'parent' mark an entry the "
                + "rule protects. The budget is 12 bytes. Under the boxes are the "
                + "keys the map holds.\",\n \"frames\": [\n");
        for (int i = 0; i < FRAMES.size(); i++) {
            json.append("  ").append(FRAMES.get(i))
                    .append(i < FRAMES.size() - 1 ? ",\n" : "\n");
        }
        json.append(" ]\n}\n");
        try (PrintWriter out = new PrintWriter("lab/u13/runs/trace.json", "UTF-8")) {
            out.print(json);
        }
        for (String line : LINES) System.out.println(line);
        boolean ok = FRAMES.size() == 11 && cache.keys().isEmpty()
                && cache.stats().rejected == 1 && heard.size() == 5;
        System.out.println(ok
                ? "VERDICT: PASS  " + FRAMES.size() + " frames recorded; 1 put "
                        + "refused, " + heard.size() + " exits heard, the cache "
                        + "empty at the end"
                : "VERDICT: FAIL  the recording is not the one the page describes");
    }

    private static void frame(Cache<String, String> cache, String op, String result,
            List<String> heard) {
        Audit<String> audit = cache.audit();
        List<String> order = new ArrayList<>(audit.order);
        java.util.Collections.reverse(order);       // coldest on the right
        List<String> cells = new ArrayList<>();
        List<String> gone = new ArrayList<>();
        for (String key : before) if (!audit.index.contains(key)) gone.add(key);
        for (String key : order) {
            List<String> notes = new ArrayList<>();
            if (audit.pinned.contains(key)) notes.add("pinned");
            boolean parent = false;
            for (java.util.Set<String> parents : audit.parents.values()) {
                if (parents.contains(key)) parent = true;
            }
            if (parent) notes.add("parent");
            if (!before.contains(key)) notes.add("new");
            String cell = "{\"key\": \"" + key + "\", \"value\": \""
                    + audit.weights.get(key) + "\"";
            if (audit.pinned.contains(key)) cell += ", \"mark\": \"pinned\"";
            cell += ", \"note\": \"" + String.join(", ", notes)
                    + "\"";
            cells.add(cell + "}");
        }
        List<String> index = new ArrayList<>();
        for (String key : new TreeSet<>(audit.index)) index.add("\"" + key + "\"");
        String told = result + (result.isEmpty() ? "" : "; ") + "weight "
                + audit.weight + " of 12";
        FRAMES.add("{\"op\": \"" + op + "\", \"result\": \"" + told.replace("\"",
                "'") + "\"" + (gone.isEmpty() ? "" : ", \"evicted\": \""
                + String.join(", ", gone) + "\"") + ", \"list\": ["
                + String.join(", ", cells) + "], \"index\": ["
                + String.join(", ", index) + "]}");
        LINES.add(String.format("  %-24s coldest first %s  weight %d", op,
                audit.order, audit.weight));
        if (!result.isEmpty()) LINES.add("      " + result);
        if (!gone.isEmpty()) {
            LINES.add("      left: " + gone);
            LINES.add("      heard: " + heard.subList(heardBefore, heard.size()));
        }
        heardBefore = heard.size();
        before = new ArrayList<>(audit.index);
    }
}
