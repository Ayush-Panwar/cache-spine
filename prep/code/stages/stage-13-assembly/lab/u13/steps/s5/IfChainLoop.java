package lab.u13.steps.s5;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintStream;
import services.Cache;

/**
 * The first front most people write: read a line, split it, and an if for each
 * command word.
 */
public final class IfChainLoop {
    private final Cache<String, String> cache;

    public IfChainLoop(Cache<String, String> cache) {
        this.cache = cache;
    }

    public String run(String line) {
        String[] args = line.trim().split("\\s+");
        String word = args[0].toUpperCase();
        if (word.equals("SET")) {
            cache.put(args[1], args[2]);
            return "OK";
        } else if (word.equals("GET")) {
            String value = cache.get(args[1]);
            return value == null ? "(nil)" : value;
        } else if (word.equals("DEL")) {
            return cache.remove(args[1]) == null ? "0" : "1";
        }
        throw new IllegalArgumentException("unknown command " + args[0]);
    }

    public void serve(BufferedReader in, PrintStream out) throws IOException {
        for (String line = in.readLine(); line != null; line = in.readLine()) {
            out.println(run(line));
        }
    }
}
