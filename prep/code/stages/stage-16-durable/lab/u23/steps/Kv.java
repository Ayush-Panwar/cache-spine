package lab.u23.steps;

/**
 * One client's view of a store, whichever step's classes are behind it. A run that
 * puts two steps side by side talks to both through this.
 */
public interface Kv {
    void set(String key, String value);

    void set(String key, String value, long ttl);

    void delete(String key);

    void begin();

    void commit();

    /** Every live key with its value, in key order. */
    String contents();

    /** The tick this key expires at, or null if it never does. */
    Long deadline(String key);

    /** One line through the store's command loop. */
    String command(String line);

    default void save() {
        throw new UnsupportedOperationException("this step has no SAVE");
    }

    void close();
}
