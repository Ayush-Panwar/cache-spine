package lab.u02.steps.s7;

import lab.u02.steps.s2.EvictionPolicy;
import lab.u02.steps.s2.LruPolicy;
import lab.u02.steps.s4.FifoPolicy;
import lab.u02.steps.s5.LfuPolicy;
import lab.u02.steps.s6.ClockPolicy;

/**
 * A rule by its name: the one place that knows which names exist. A new rule is one
 * class and one line here.
 */
public final class Policies {
    private Policies() {
    }

    public static <K, V> EvictionPolicy<K, V> byName(String name) {
        return switch (name.toUpperCase()) {
            case "LRU" -> new LruPolicy<K, V>();
            case "LFU" -> new LfuPolicy<K, V>();
            case "FIFO" -> new FifoPolicy<K, V>();
            case "CLOCK" -> new ClockPolicy<K, V>();
            default -> throw new IllegalArgumentException("no eviction rule named "
                    + name);
        };
    }
}
