//@file 13
package services;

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
    private final Session<String, String> session;                             //@14
    private final Map<String, Function<String[], String>> handlers =
            new TreeMap<>();

    public CommandLoop(Cache<String, String> cache) {
        this.cache = cache;
        this.session = new Session<>(cache);                                   //@14
        handlers.put("SET", this::set);
        handlers.put("GET", a -> orNil(cache.get(a[1])));                      //@13-13
        handlers.put("GET", a -> orNil(session.get(a[1])));                    //@14
        handlers.put("DEL", a -> cache.remove(a[1]) == null ? "0" : "1");      //@13-13
        handlers.put("DEL", this::del);                                        //@14
        handlers.put("KEYS", a -> new TreeSet<>(cache.keys()).toString());
        handlers.put("STATS", a -> cache.stats().toString());
        handlers.put("CLEAR", a -> done(cache::clear));
        //@14{
        handlers.put("BEGIN", a -> done(session::begin));
        handlers.put("COMMIT", a -> done(session::commit));
        handlers.put("ROLLBACK", a -> done(session::rollback));
        //@}
        //@15{
        handlers.put("UNDO", a -> session.undo() ? "OK" : "nothing to undo");
        handlers.put("REDO", a -> session.redo() ? "OK" : "nothing to redo");
        //@}
        handlers.put("SAVE", a -> done(cache::save));                          //@16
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
        cache.put(a[1], a[2], ttl);                                            //@13-13
        session.set(a[1], a[2], ttl);                                          //@14
        return "OK";
    }

    //@14{
    private String del(String[] a) {
        boolean had = session.get(a[1]) != null;
        session.delete(a[1]);
        return had ? "1" : "0";
    }
    //@}

    private static String orNil(String value) {
        return value == null ? "(nil)" : value;
    }

    private static String done(Runnable action) {
        action.run();
        return "OK";
    }
}
