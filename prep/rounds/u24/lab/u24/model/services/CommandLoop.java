package services;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintStream;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.Function;

/**
 * The front: one line in, one line out. One loop serves one client and owns
 * that client's session. A command word is looked up in a table of handlers.
 */
public final class CommandLoop {
    private final Session session;
    private final Map<String, Function<String[], String>> handlers =
            new TreeMap<>();

    public CommandLoop(KeyValueStore store) {
        this.session = new Session(store);
        handlers.put("SET", this::set);
        handlers.put("GET", a -> orNil(session.get(a[1])));
        handlers.put("DEL", this::del);
        handlers.put("BEGIN", a -> done(session::begin));
        handlers.put("COMMIT", a -> done(session::commit));
        handlers.put("ROLLBACK", a -> done(session::rollback));
        handlers.put("SAVE", a -> done(store::save));
        handlers.put("FIND", a -> find(store.keysOf(a[1])));
    }

    /** Run one line. A bad line gets an ERR line back; it never stops the loop. */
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
        session.set(a[1], a[2], a.length > 3 ? Long.parseLong(a[3]) : 0);
        return "OK";
    }

    private String del(String[] a) {
        boolean had = session.get(a[1]) != null;
        session.delete(a[1]);
        return had ? "1" : "0";
    }

    private static String find(TreeSet<String> keys) {
        return keys.isEmpty() ? "(nil)" : String.join(" ", keys);
    }

    private static String orNil(String value) {
        return value == null ? "(nil)" : value;
    }

    private static String done(Runnable action) {
        action.run();
        return "OK";
    }
}
