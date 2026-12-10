//@file 11
package models;

/** What one level was asked to do, and the time of its last N reads and writes. */
public final class LevelStats {
    private final LevelSpec spec;
    private final long[] reads;
    private final long[] writes;
    private long readCount;
    private long writeCount;

    public LevelStats(LevelSpec spec, int window) {
        this.spec = spec;
        this.reads = new long[window];
        this.writes = new long[window];
    }

    /** One read was attempted here. Returns the time it took. */
    public long read() {
        reads[(int) (readCount++ % reads.length)] = spec.readTime;
        return spec.readTime;
    }

    /** One write was attempted here. Returns the time it took. */
    public long write() {
        writes[(int) (writeCount++ % writes.length)] = spec.writeTime;
        return spec.writeTime;
    }

    public double averageRead() {
        return average(reads, readCount);
    }

    public double averageWrite() {
        return average(writes, writeCount);
    }

    private static double average(long[] ring, long count) {
        int n = (int) Math.min(count, ring.length);
        if (n == 0) return 0.0;
        long sum = 0;
        for (int i = 0; i < n; i++) sum += ring[i];
        return (double) sum / n;
    }
}
