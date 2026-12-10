package lab.u03.steps.s1;

import services.Cache;

/** Step 1: a deadline read off the machine's clock. What can a run show of it? */
public class Run {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3);
        cache.put("A", 1, 60_000);
        System.out.println("put A with a time to live of 60000 milliseconds");
        Integer got = cache.get("A");
        System.out.println("get(A), straight away: " + got);
        System.out.println("To see A expire, this program would have to wait a minute.");
        System.out.println("Nothing in it can make the time pass.");
        System.out.println("VERDICT: " + (got != null
            ? "PASS A is served before its deadline; the rest cannot be run"
            : "FAIL A was not served straight after its put"));
    }
}
