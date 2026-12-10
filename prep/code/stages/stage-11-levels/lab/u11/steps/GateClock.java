package lab.u11.steps;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import models.Clock;

/**
 * A clock that can hold a thread at one exact place: the moment a method with a
 * given name reads the time. The lab's programs use it to stop a move between
 * levels half way, after the entry was taken out and before it is stored, with no
 * change to the code under test and no sleeping. It counts; it never times.
 */
public final class GateClock implements Clock {
    private final String method;
    private volatile boolean armed;
    private final AtomicInteger held = new AtomicInteger();
    private final CountDownLatch open = new CountDownLatch(1);
    private volatile long ticks;

    /** Holds any thread whose direct caller of now() is a method of this name. */
    public GateClock(String method) {
        this.method = method;
    }

    public void arm() {
        armed = true;
    }

    public void advance(long by) {
        ticks += by;
    }

    /** How many threads are being held right now. */
    public int held() {
        return held.get();
    }

    /** Lets every held thread go on, and holds nobody from here on. */
    public void release() {
        armed = false;
        open.countDown();
    }

    @Override
    public long now() {
        if (armed && calledFrom(method)) {
            held.incrementAndGet();
            try {
                open.await();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        return ticks;
    }

    private static boolean calledFrom(String method) {
        return StackWalker.getInstance().walk(frames -> frames.skip(2).findFirst()
                .map(frame -> frame.getMethodName().equals(method)).orElse(false));
    }
}
