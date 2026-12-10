package repository;

/**
 * Where values live: the heap, a file, another machine. The cache keeps the key
 * and a handle; the storage keeps the value.
 */
public interface Storage<V> {
    /** Keep this value; the handle finds it again. */
    long store(V value);

    /** The value behind a handle, or null if it was freed. */
    V read(long handle);

    /** Give the space back. Freeing a handle twice does nothing the second time. */
    void free(long handle);
}
