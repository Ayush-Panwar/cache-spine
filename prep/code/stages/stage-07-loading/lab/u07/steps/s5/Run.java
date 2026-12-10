package lab.u07.steps.s5;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Step 5. Something happens to the key while its load is running: it is written,
 * it is removed, the cache is cleared. On step 4's cache the load then stores what
 * it read before that happened. On this step's cache it does not. The first three
 * cases need no second thread: the loader itself does the write, the remove or the
 * clear, which is "during the load" by construction. The fourth uses two threads
 * and latches. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("step 4's cache: something happens to k while its load"
                + " runs");
        String[] before = new String[4];
        for (int what = 0; what < 3; what++) {
            int w = what;
            List<lab.u07.steps.s4.Cache<String, String>> self = new ArrayList<>();
            lab.u07.steps.s4.Cache<String, String> cache =
                    new lab.u07.steps.s4.CacheBuilder<String, String>()
                            .capacity(10)
                            .loader(key -> {
                                if (w == 0) self.get(0).put(key, "written");
                                if (w == 1) self.get(0).remove(key);
                                if (w == 2) self.get(0).clear();
                                return "loaded";
                            })
                            .build();
            self.add(cache);
            String got = cache.get("k");
            before[what] = line(what, got, cache.peek("k"));
            System.out.println(before[what]);
        }
        AtomicInteger calls4 = new AtomicInteger();
        CountDownLatch in4 = new CountDownLatch(1);
        CountDownLatch release4 = new CountDownLatch(1);
        lab.u07.steps.s4.Cache<String, String> old =
                new lab.u07.steps.s4.CacheBuilder<String, String>()
                        .capacity(10)
                        .loader(key -> {
                            if (calls4.incrementAndGet() > 1) return "second load";
                            in4.countDown();
                            release4.await();
                            return "first load";
                        })
                        .build();
        String[] got4 = new String[2];
        Thread a4 = daemon(() -> got4[0] = old.get("k"));
        a4.start();
        in4.await();
        old.put("k", "written");
        old.remove("k");
        Thread b4 = daemon(() -> got4[1] = old.get("k"));
        b4.start();
        for (int i = 0; i < 5000 && b4.getState() != Thread.State.WAITING; i++) {
            Thread.sleep(1);
        }
        release4.countDown();
        a4.join();
        b4.join();
        before[3] = "  put, remove, then B asks:   loader calls "
                + calls4.get() + "; B got: " + got4[1]
                + "; the cache holds: " + old.peek("k");
        System.out.println(before[3]);

        System.out.println("this step's cache: the same four");
        String[] after = new String[4];
        for (int what = 0; what < 3; what++) {
            int w = what;
            List<Cache<String, String>> self = new ArrayList<>();
            Cache<String, String> cache = new CacheBuilder<String, String>()
                    .capacity(10)
                    .loader(key -> {
                        if (w == 0) self.get(0).put(key, "written");
                        if (w == 1) self.get(0).remove(key);
                        if (w == 2) self.get(0).clear();
                        return "loaded";
                    })
                    .build();
            self.add(cache);
            String got = cache.get("k");
            after[what] = line(what, got, cache.peek("k"));
            System.out.println(after[what]);
        }
        AtomicInteger calls5 = new AtomicInteger();
        CountDownLatch in5 = new CountDownLatch(1);
        CountDownLatch release5 = new CountDownLatch(1);
        Cache<String, String> now = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    if (calls5.incrementAndGet() > 1) return "second load";
                    in5.countDown();
                    release5.await();
                    return "first load";
                })
                .build();
        String[] got5 = new String[2];
        Thread a5 = daemon(() -> got5[0] = now.get("k"));
        a5.start();
        in5.await();
        now.put("k", "written");
        now.remove("k");
        Thread b5 = daemon(() -> got5[1] = now.get("k"));
        b5.start();
        b5.join();
        release5.countDown();
        a5.join();
        after[3] = "  put, remove, then B asks:   loader calls "
                + calls5.get() + "; B got: " + got5[1]
                + "; the cache holds: " + now.peek("k");
        System.out.println(after[3]);
        System.out.println("    and thread A, whose load was overtaken,"
                + " got: " + got5[0]);

        boolean right = before[0].endsWith("holds: loaded")
                && before[1].endsWith("holds: loaded")
                && before[2].endsWith("holds: loaded")
                && before[3].endsWith("holds: first load")
                && after[0].endsWith("holds: written")
                && after[1].endsWith("holds: null")
                && after[2].endsWith("holds: null")
                && after[3].endsWith("holds: second load")
                && calls4.get() == 1 && calls5.get() == 2;
        System.out.println(right
                ? "VERDICT: PASS  4 of 4 cases stored the overtaken value before;"
                + " 0 of 4 after"
                : "VERDICT: FAIL  the overtaken load did not behave as the page"
                + " says");
    }

    private static String line(int what, String got, String holds) {
        String[] names = {"a put of k during the load:   ",
            "a remove of k during the load:", "a clear during the load:      "};
        return "  " + names[what] + "  get k -> " + got
                + ";  the cache holds: " + holds;
    }

    private static Thread daemon(Runnable body) {
        Thread thread = new Thread(body);
        thread.setDaemon(true);
        return thread;
    }
}
