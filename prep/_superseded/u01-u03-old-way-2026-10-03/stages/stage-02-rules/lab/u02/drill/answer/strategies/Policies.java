package strategies;

import java.util.List;
import java.util.Objects;

/** A rule, made from its name. A new rule adds one line to each method here. */
public final class Policies {
    private Policies() {
    }

    public static List<String> names() {
        return List.of("lru", "lfu", "fifo", "clock", "mru");
    }

    /** A fresh rule that holds no keys yet. An unknown name is refused. */
    public static <K> EvictionPolicy<K> byName(String name) {
        Objects.requireNonNull(name, "name");
        switch (name.toLowerCase()) {
            case "lru": return new LruPolicy<>();
            case "lfu": return new LfuPolicy<>();
            case "fifo": return new FifoPolicy<>();
            case "clock": return new ClockPolicy<>();
            case "mru": return new MruPolicy<>();
            default: throw new IllegalArgumentException("no rule is named \"" + name
                + "\"; the rules are " + names());
        }
    }
}
