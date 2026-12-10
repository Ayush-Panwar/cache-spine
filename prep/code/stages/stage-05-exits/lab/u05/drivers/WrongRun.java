package lab.u05.drivers;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import models.RemovalCause;

/**
 * The wrong version beside the finished cache. The wrong one calls the listener
 * after the lock, as it should, but walks the queue itself instead of taking a batch
 * of it under the lock. Two threads then walk the same queue. The order is forced
 * with latches: the first call to the listener waits until a second thread has
 * delivered. Run from the stage root.
 */
public final class WrongRun {
    public static void main(String[] args) throws Exception {
        System.out.println("the wrong version: deliver walks the queue, with no"
                + " batch taken under the lock");
        List<String> heardW = Collections.synchronizedList(new ArrayList<>());
        CountDownLatch insideW = new CountDownLatch(1);
        CountDownLatch goW = new CountDownLatch(1);
        lab.u05.wrong.Cache<String, String> wrong =
                new lab.u05.wrong.CacheBuilder<String, String>()
                        .capacity(1)
                        .listener(event -> {
                            heardW.add(event.toString());
                            if (heardW.size() == 1) {
                                insideW.countDown();
                                await(goW);
                            }
                        })
                        .build();
        wrong.put("a", "1");
        String[] thrownW = {"nothing"};
        Thread writerW = new Thread(() -> {
            try {
                wrong.put("b", "2");
            } catch (RuntimeException thrown) {
                thrownW[0] = thrown.getClass().getName();
            }
        }, "writer");
        writerW.start();
        await(insideW);
        wrong.get("zz");
        goW.countDown();
        writerW.join(10_000);
        long countedW = wrong.stats().exits(RemovalCause.EVICTED);
        System.out.println("  writer: put b evicts a, and its listener call waits");
        System.out.println("  main:   get zz, a miss, delivers on its way out");
        System.out.println("  the listener heard " + heardW);
        System.out.println("  exits counted: " + countedW + ", told: "
                + heardW.size());
        System.out.println("  the writer's put threw: " + thrownW[0]);

        System.out.println("the finished cache, the same two threads");
        List<String> heard = Collections.synchronizedList(new ArrayList<>());
        CountDownLatch inside = new CountDownLatch(1);
        CountDownLatch go = new CountDownLatch(1);
        services.Cache<String, String> cache =
                new services.CacheBuilder<String, String>()
                        .capacity(1)
                        .listener(event -> {
                            heard.add(event.toString());
                            if (heard.size() == 1) {
                                inside.countDown();
                                await(go);
                            }
                        })
                        .build();
        cache.put("a", "1");
        String[] thrown = {"nothing"};
        Thread writer = new Thread(() -> {
            try {
                cache.put("b", "2");
            } catch (RuntimeException t) {
                thrown[0] = t.getClass().getName();
            }
        }, "writer");
        writer.start();
        await(inside);
        cache.get("zz");
        go.countDown();
        writer.join(10_000);
        long counted = cache.stats().exits(RemovalCause.EVICTED);
        System.out.println("  the listener heard " + heard);
        System.out.println("  exits counted: " + counted + ", told: "
                + heard.size());
        System.out.println("  the writer's put threw: " + thrown[0]);

        boolean right = heardW.size() == 2 && countedW == 1
                && thrownW[0].endsWith("ConcurrentModificationException")
                && heard.size() == 1 && counted == 1
                && thrown[0].equals("nothing");
        System.out.println(right
                ? "VERDICT: PASS  wrong: 1 exit told 2 times, and the put threw;"
                        + " finished: 1 exit told 1 time"
                : "VERDICT: FAIL  the wrong version did not fail as the page says");
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await(10, TimeUnit.SECONDS);
        } catch (InterruptedException stop) {
            Thread.currentThread().interrupt();
        }
    }
}
