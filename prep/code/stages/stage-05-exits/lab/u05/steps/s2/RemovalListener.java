package lab.u05.steps.s2;

/** Told once for every entry that leaves, with the cause. */
public interface RemovalListener<K, V> {
    void onRemoval(RemovalEvent<K, V> event);
}
