//@file 11
package models;

/**
 * What one level is: how much it holds, which rule orders it, and what a read and a
 * write of it cost.
 */
public final class LevelSpec {
    public final int capacity;
    public final String policy;
    public final long readTime;
    public final long writeTime;

    public LevelSpec(int capacity, String policy, long readTime, long writeTime) {
        this.capacity = capacity;
        this.policy = policy;
        this.readTime = readTime;
        this.writeTime = writeTime;
    }
}
