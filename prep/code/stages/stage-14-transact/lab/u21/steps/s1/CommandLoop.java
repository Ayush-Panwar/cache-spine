package lab.u21.steps.s1;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintStream;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.Function;

/**
 * The front: one line in, one line out. Each command word is looked up in a table
 * of handlers, so
 * a new command is one entry in the table. One loop serves one client.
 */
public final class CommandLoop {
    private final Cache<String, String> cache;
    private final Map<String, Function<String[], String>> handlers =
            new TreeMap<>();

    public CommandLoop(Cache<String, String> cache) {
        this.cache = cache;
        handlers.put("SET", this::set);
        handlers.put("GET", a -> orNil(cache.get(a[1])));
        handlers.put("DEL", a -> cache.remove(a[1]) == null ? "0" : "1");
        handlers.put("KEYS", a -> new TreeSet<>(cache.keys()).toString());
        handlers.put("STATS", a -> cache.stats().toString());
        handlers.put("CLEAR", a -> done(cache::clear));
    }

    /**
     * Run one line. A bad line gets an error line back; it never stops the loop.
     */
    public String run(String line) {
        String[] args = line.trim().split("\\s+");
        Function<String[], String> handler = handlers.get(args[0].toUpperCase());
        if (handler == null) return "ERR unknown command " + args[0];
        try {
            return handler.apply(args);
        } catch (ArrayIndexOutOfBoundsException missing) {
            return "ERR " + args[0].toUpperCase() + " needs more arguments";
        } catch (RuntimeException refused) {
            return "ERR " + refused.getMessage();
        }
    }

    public void serve(BufferedReader in, PrintStream out) throws IOException {
        for (String line = in.readLine(); line != null; line = in.readLine()) {
            if (line.isBlank()) continue;
            if (line.trim().equalsIgnoreCase("QUIT")) return;
            out.println(run(line));
        }
    }

    private String set(String[] a) {
        long ttl = a.length > 3 ? Long.parseLong(a[3]) : Cache.NO_TTL;
        cache.put(a[1], a[2], ttl);
        return "OK";
    }

    private static String orNil(String value) {
        return value == null ? "(nil)" : value;
    }

    private static String done(Runnable action) {
        action.run();
        return "OK";
    }
}
