import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import models.Node;
import services.Cache;
import strategies.EvictionPolicy;
import strategies.Policies;

/**
 * Records the model answer's cache (model/at45) under each of its two rules through
 * the same eight calls, one frame after each, as the page's stepper reads it. The
 * calls are the interviewer's complaint: a mail tab looked at all day, then three
 * tabs opened in a row. Writes runs/trace-lru.json and runs/trace-lfu.json and prints
 * one line per call, which lab/u17/run-all.sh sends to runs/trace.txt. Run from
 * prep/rounds/u17.
 *
 * TabKeeper's open is the cache's put and its visit is the cache's get; the cache is
 * driven directly here so that a spy around the rule can see each node's count.
 */
public final class Trace {
    private static final String[] CALLS = {"open mail", "visit mail", "visit mail",
        "open news", "open shop", "open blog", "visit mail", "open wiki"};

    /** The rule, with a record of the nodes it holds and the ones it was told left. */
    private static final class Spy implements EvictionPolicy<String, String> {
        final EvictionPolicy<String, String> inner;
        final Map<String, Node<String, String>> nodes = new HashMap<>();
        final List<String> removed = new ArrayList<>();

        Spy(EvictionPolicy<String, String> inner) {
            this.inner = inner;
        }

        public void onInsert(Node<String, String> node) {
            nodes.put(node.key, node);
            inner.onInsert(node);
        }

        public void onAccess(Node<String, String> node) {
            inner.onAccess(node);
        }

        public void onRemove(Node<String, String> node) {
            nodes.remove(node.key);
            removed.add(node.key);
            inner.onRemove(node);
        }

        public Iterable<Node<String, String>> coldFirst() {
            return inner.coldFirst();
        }
    }

    public static void main(String[] args) throws Exception {
        List<String> lru = record("LRU");
        List<String> lfu = record("LFU");
        boolean right = lru.equals(List.of("mail", "news"))
                && lfu.equals(List.of("news", "shop"));
        System.out.println(right
                ? "VERDICT: PASS  8 calls, limit 3: LRU dropped " + lru
                        + ", LFU dropped " + lfu
                : "VERDICT: FAIL  LRU dropped " + lru + ", LFU dropped " + lfu
                        + "; the page describes [mail, news] and [news, shop]");
    }

    private static List<String> record(String rule) throws Exception {
        Spy spy = new Spy(Policies.byName(rule));
        Cache<String, String> cache = new Cache<>(3, spy);
        List<String> frames = new ArrayList<>();
        for (String call : CALLS) {
            String url = call.substring(call.indexOf(' ') + 1);
            int before = spy.removed.size();
            String result = null;
            String mark = "moved";
            if (call.startsWith("open")) {
                mark = "new";
                cache.put(url, "page");
            } else {
                boolean hit = cache.get(url) != null;
                result = hit ? "its page" : "null: not in memory";
                if (!hit) mark = null;
            }
            String dropped = spy.removed.size() > before
                    ? spy.removed.get(before) : null;
            frames.add(frame(rule, spy, cache, call, result, dropped, url, mark));
            System.out.printf("%-4s %-11s %-22s kept, next to go first: %s%n", rule,
                    call, dropped != null ? "dropped " + dropped
                            : result != null ? "-> " + result : "", cache.keys());
        }
        String legend = "Each box is a tab in memory: the one that leaves last on "
                + "the left, the one that leaves first on the right. ";
        if (rule.equals("LFU")) {
            legend += "The number after the url is how many times it was looked at. ";
        }
        legend += "Under the boxes are the urls the map holds.";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/Trace.java\",\n");
        out.append(" \"ends\": false,\n \"indexLabel\": \"the map\",\n");
        // the stepper captions an ordered row "most recent" and "least recent";
        // that is only true of LRU
        if (!rule.equals("LRU")) out.append(" \"ordered\": false,\n");
        out.append(" \"legend\": \"").append(legend).append("\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"VERDICT: PASS  ").append(frames.size())
                .append(" frames, dropped ").append(spy.removed).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter("runs/trace-"
                + rule.toLowerCase() + ".json", StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        return spy.removed;
    }

    private static String frame(String rule, Spy spy, Cache<String, String> cache,
            String call, String result, String dropped, String url, String mark) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        StringBuilder f = new StringBuilder("{\"op\": \"" + call + "\"");
        if (result != null) f.append(", \"result\": \"").append(result).append("\"");
        if (dropped != null) f.append(", \"evicted\": \"").append(dropped).append("\"");
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String key = hotFirst.get(i);
            String value = rule.equals("LFU")
                    ? String.valueOf(spy.nodes.get(key).freq) : "";
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(key)
                    .append("\", \"value\": \"").append(value).append("\"");
            if (key.equals(url) && mark != null) {
                f.append(", \"mark\": \"").append(mark).append("\"");
            }
            f.append("}");
        }
        f.append("], \"index\": [");
        int i = 0;
        for (String key : new TreeSet<>(spy.nodes.keySet())) {
            f.append(i++ == 0 ? "" : ", ").append("\"").append(key).append("\"");
        }
        f.append("]}");
        return f.toString();
    }
}
