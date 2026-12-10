package lab.u08.steps;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import repository.MapStore;
import repository.Store;

/**
 * A store for forcing one interleaving, and it says so: the write of ONE chosen
 * value is held inside the store until the other thread has either finished or
 * is parked waiting for a lock. Nothing is raced and nothing is timed out: the
 * held write goes on only when the other thread can do no more. It records the
 * order in which the writes reached it.
 */
public final class Gate implements Store<String, String> {
    private final MapStore<String, String> rows = new MapStore<>();
    private final String held;
    public final List<String> order =
            Collections.synchronizedList(new ArrayList<>());
    /** Opens when the held write is inside the store. */
    public final CountDownLatch entered = new CountDownLatch(1);
    /** The thread the held write waits for. */
    public volatile Thread other;
    /** True if that thread was parked, not ended, when the held write went on. */
    public volatile boolean parked;

    public Gate(String held) {
        this.held = held;
    }

    public String read(String key) {
        return rows.read(key);
    }

    public void write(String key, String value) throws InterruptedException {
        if (value.equals(held)) {
            entered.countDown();
            while (!canDoNoMore()) Thread.sleep(1);
        }
        rows.write(key, value);
        order.add(key + "=" + value);
    }

    public void delete(String key) {
        rows.delete(key);
        order.add("delete " + key);
    }

    public Map<String, String> rows() {
        return rows.rows();
    }

    /** The other thread has ended, or is parked and stays parked. */
    private boolean canDoNoMore() throws InterruptedException {
        Thread thread = other;
        if (thread == null) return false;
        for (int look = 0; look < 3; look++) {
            Thread.State state = thread.getState();
            if (state == Thread.State.TERMINATED) return true;
            if (state != Thread.State.WAITING
                    && state != Thread.State.BLOCKED) return false;
            Thread.sleep(20);
        }
        parked = true;
        return true;
    }

    /**
     * Two writers of one key, forced: `first` is inside the store with the held
     * value when `second` starts. Returns when both have ended.
     */
    public void force(Runnable first, Runnable second) {
        Thread a = new Thread(first, "writer-1");
        Thread b = new Thread(second, "writer-2");
        other = b;
        try {
            a.start();
            entered.await();
            b.start();
            a.join();
            b.join();
        } catch (InterruptedException stop) {
            Thread.currentThread().interrupt();
        }
    }
}
