package lab.u07.drivers;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import services.Cache;
import services.CacheBuilder;

/**
 * Records the finished cache through two loads that are each overtaken, one frame
 * after each event, as the page's stepper reads it: the entries, most recently used
 * on the left, and under them the loads in flight (read from the cache's audit) and
 * the threads parked on them (read from the JVM). Three threads; the loader waits
 * on a latch, so the order is forced. Writes lab/u07/runs/trace.json. Run from the
 * stage root.
 */
public final class Trace {
    private static final List<String> frames = new ArrayList<>();
    private static final AtomicInteger calls = new AtomicInteger();
    private static volatile CountDownLatch entered = new CountDownLatch(1);
    private static volatile CountDownLatch release = new CountDownLatch(1);
    private static volatile boolean slow = true;
    private static final Cache<String, String> cache =
            new CacheBuilder<String, String>()
                    .capacity(2)
                    .loader(key -> {
                        int call = calls.incrementAndGet();
                        if (slow) {
                            entered.countDown();
                            release.await();
                        }
                        return "load " + call;
                    })
                    .build();

    public static void main(String[] args) throws Exception {
        cache.put("a", "1");
        frame("put a=1", "nothing to load", "a", "new", "");

        String[] got = new String[3];
        Thread first = thread("A", () -> got[0] = cache.get("k"));
        first.start();
        entered.await();
        frame("thread A: get k", "a miss; A is inside the loader", null, null,
                "thread A is in the loader");

        Thread second = thread("B", () -> got[1] = cache.get("k"));
        second.start();
        parked(second);
        frame("thread B: get k", "a miss; B waits for A's answer, loader calls: "
                + calls.get(), null, null,
                "thread A is in the loader, thread B waits for its answer");

        cache.put("k", "written");
        frame("main: put k=written", "stored; the load is still running", "k",
                "new", "thread A is in the loader, thread B waits for its answer");

        release.countDown();
        first.join();
        second.join();
        frame("the loader returns \\\"load 1\\\"", "A's get returned " + got[0]
                + "; B's get returned " + got[1], null, null, "");

        entered = new CountDownLatch(1);
        release = new CountDownLatch(1);
        Thread third = thread("C", () -> got[2] = cache.get("m"));
        third.start();
        entered.await();
        frame("thread C: get m", "a miss; C is inside the loader", null, null,
                "thread C is in the loader");

        String removed = cache.remove("m");
        frame("main: remove m", "returned " + removed + ": there was nothing to"
                + " remove", null, null, "thread C is in the loader");

        release.countDown();
        third.join();
        frame("the loader returns \\\"load 2\\\"", "C's get returned " + got[2]
                + "; m is not stored", null, null, "");

        slow = false;
        String again = cache.get("m");
        frame("main: get m", "a miss, loaded again: returned " + again
                + "; loader calls: " + calls.get(), "m", "new", "");

        boolean right = frames.size() == 9 && "written".equals(got[0])
                && "written".equals(got[1]) && "load 2".equals(got[2])
                && "load 3".equals(again) && calls.get() == 3
                && cache.keys().toString().equals("[k, m]");
        String verdict = right
                ? "VERDICT: PASS  9 frames, 3 loader calls, 2 loads overtaken and"
                + " neither stored"
                : "VERDICT: FAIL  the trace is not the one the page describes";
        StringBuilder out = new StringBuilder();
        out.append("{\n \"by\": \"lab/u07/drivers/Trace.java\",\n");
        out.append(" \"ends\": false,\n");
        out.append(" \"indexLabel\": \"loads in flight\",\n");
        out.append(" \"legend\": \"Each box is an entry the cache holds, the most"
                + " recently used on the left. Under the boxes is every load in"
                + " flight: its key, the thread running the loader, and any thread"
                + " waiting for it.\",\n");
        out.append(" \"frames\": [\n  ").append(String.join(",\n  ", frames));
        out.append("\n ],\n \"verdict\": \"").append(verdict).append("\"\n}\n");
        try (PrintWriter writer = new PrintWriter("lab/u07/runs/trace.json",
                StandardCharsets.UTF_8)) {
            writer.print(out);
        }
        for (String frame : frames) System.out.println(frame);
        System.out.println(verdict);
    }

    private static Thread thread(String name, Runnable body) {
        Thread thread = new Thread(body, name);
        thread.setDaemon(true);
        return thread;
    }

    private static void parked(Thread thread) throws InterruptedException {
        for (int i = 0; i < 5000 && thread.getState() != Thread.State.WAITING;
                i++) {
            Thread.sleep(1);
        }
    }

    /** One frame: what the cache holds now, and its loads in flight. */
    private static void frame(String op, String result, String key, String mark,
            String who) {
        List<String> hotFirst = new ArrayList<>(cache.keys());
        Collections.reverse(hotFirst);
        StringBuilder f = new StringBuilder("{\"op\": \"" + op + "\"");
        f.append(", \"result\": \"").append(result).append("\"");
        f.append(", \"list\": [");
        for (int i = 0; i < hotFirst.size(); i++) {
            String k = hotFirst.get(i);
            f.append(i == 0 ? "" : ", ").append("{\"key\": \"").append(k)
                    .append("\", \"value\": \"").append(cache.peek(k)).append("\"");
            if (k.equals(key)) f.append(", \"mark\": \"").append(mark).append("\"");
            f.append("}");
        }
        f.append("], \"index\": [");
        int i = 0;
        for (String loading : cache.audit().loading) {
            f.append(i++ == 0 ? "" : ", ").append("\"").append(loading)
                    .append(": ").append(who).append("\"");
        }
        f.append("]}");
        frames.add(f.toString());
    }
}
