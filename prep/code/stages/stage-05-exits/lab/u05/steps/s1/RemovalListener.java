package lab.u05.steps.s1;

/** Told when an entry is evicted. */
public interface RemovalListener<K, V> {
    void onRemoval(RemovalEvent<K, V> event);
}
