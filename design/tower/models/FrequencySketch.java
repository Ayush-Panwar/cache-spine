//@file 12
package models;

/**
 * A count-min sketch: an estimate of how often each key was asked for, in fixed
 * memory.
 * Four rows of small counters; a key's estimate is the smallest of its four. It can
 * overcount
 * (two keys sharing a counter), never undercount. Every `sample` increments all
 * counters are
 * halved, so an old favourite fades.
 */
public final class FrequencySketch {
    private static final int ROWS = 4;
    private final int[][] counts;
    private final int width;
    private final int sample;
    private int added;

    public FrequencySketch(int width) {
        this.width = width;
        this.counts = new int[ROWS][width];
        this.sample = 10 * width;
    }

    public void increment(Object key) {
        for (int row = 0; row < ROWS; row++) counts[row][slot(key, row)]++;
        if (++added == sample) age();
    }

    public int estimate(Object key) {
        int least = Integer.MAX_VALUE;
        for (int row = 0; row < ROWS; row++) {
            least = Math.min(least, counts[row][slot(key, row)]);
        }
        return least;
    }

    private int slot(Object key, int row) {
        int h = key.hashCode() * (0x9E3779B1 + 2 * row + 1);
        h ^= h >>> 15;
        return Math.floorMod(h, width);
    }

    private void age() {
        for (int[] row : counts) {
            for (int i = 0; i < width; i++) row[i] >>>= 1;
        }
        added = 0;
    }
}
