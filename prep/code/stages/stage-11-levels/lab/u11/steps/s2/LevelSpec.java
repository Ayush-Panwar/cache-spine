package lab.u11.steps.s2;

/**
 * What one level is, as far as steps 2 to 13 need: how much it holds and which
 * rule orders it. Step 14 needs two more facts and uses models/LevelSpec.
 */
public final class LevelSpec {
    public final int capacity;
    public final String policy;

    public LevelSpec(int capacity, String policy) {
        this.capacity = capacity;
        this.policy = policy;
    }
}
