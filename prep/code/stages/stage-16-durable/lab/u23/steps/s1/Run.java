package lab.u23.steps.s1;

import java.util.TreeMap;
import lab.u23.steps.Lab;
import models.ManualClock;

/**
 * Step 1: the store as unit twenty-two left it (the classes beside this file are
 * copies of its services). The process stops and a new one starts.
 */
public class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> first = new CacheBuilder<String, String>()
                .clock(clock).build();
        Session<String, String> s = new Session<>(first);
        s.set("a", "1");
        s.set("b", "2");
        s.set("t", "short", 10);
        s.begin();
        s.set("a", "10");
        s.delete("b");
        s.set("c", "3");
        s.commit();
        Lab.line("the store of unit twenty-two: three sets, then a transaction of three "
                + "changes, committed");
        Lab.line("  live:    " + contents(first));

        Lab.line("the process stops, and a new one starts with the same builder calls");
        Cache<String, String> second = new CacheBuilder<String, String>()
                .clock(clock).build();
        Lab.line("  live:    " + contents(second));
        Lab.line("  the new process was given nothing to start from: the builder takes "
                + "no directory, and no class here writes a file");

        boolean lost = first.size() == 3 && second.size() == 0;
        first.close();
        second.close();
        System.out.println(lost
                ? "VERDICT: PASS  3 entries before the restart, 0 after it: nothing "
                + "outlives the process"
                : "VERDICT: FAIL  the run did not show the loss the page describes");
    }

    private static String contents(Cache<String, String> cache) {
        TreeMap<String, String> all = new TreeMap<>();
        for (String key : cache.keys()) all.put(key, cache.peek(key));
        return all.toString();
    }
}
