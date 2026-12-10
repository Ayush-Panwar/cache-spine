//@file 3
package models;

import java.util.concurrent.atomic.AtomicLong;

/** A clock that moves only when told to. */
public final class ManualClock implements Clock {
    private final AtomicLong ticks = new AtomicLong();

    public long now() {
        return ticks.get();
    }

    public void advance(long by) {
        ticks.addAndGet(by);
    }
}
