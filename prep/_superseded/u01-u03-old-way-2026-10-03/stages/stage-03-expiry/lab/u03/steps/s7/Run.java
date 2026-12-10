package lab.u03.steps.s7;

import java.util.List;
import java.util.TreeSet;
import services.Cache;
import strategies.AfterWrite;
import strategies.Policies;

/** Expiry against the rule: four scripts on the finished cache. */
public class Run {
    static long now = 0;

    static Cache<String, Integer> cache(int capacity, String rule) {
        now = 0;
        return new Cache<>(capacity, Policies.byName(rule), () -> now, 0,
            new AfterWrite());
    }

    static Object rule(Cache<String, Integer> cache) {
        return cache.audit().get("listKeys");
    }

    static Object held(Cache<String, Integer> cache) {
        return new TreeSet<>((List<?>) cache.audit().get("mapKeys"));
    }

    public static void main(String[] args) {
        System.out.println("1. A read of an expired entry, under each rule."
            + " Capacity 3: put A (time to live 5), B, C.");
        boolean held = true;
        for (String name : Policies.names()) {
            Cache<String, Integer> cache = cache(3, name);
            cache.put("A", 1, 5);
            cache.put("B", 2);
            cache.put("C", 3);
            now = 6;
            Object before = rule(cache);
            Integer got = cache.get("A");
            held &= got == null && "[C, B]".equals(String.valueOf(rule(cache)));
            System.out.printf("   %-6s the rule held %-10s get(A) = %s   now it holds %s%n",
                name, before, got, rule(cache));
        }

        System.out.println();
        System.out.println("2. Who makes room? Capacity 3: put L, then D1 and D2 (time"
            + " to live 5). Tick 6. put N.");
        for (String name : Policies.names()) {
            Cache<String, Integer> cache = cache(3, name);
            cache.put("L", 1);
            cache.put("D1", 2, 5);
            cache.put("D2", 3, 5);
            now = 6;
            Object before = rule(cache);
            cache.put("N", 4);
            held &= "[L, N]".equals(String.valueOf(held(cache)));
            System.out.printf("   %-6s next to leave was %-3s held after put N: %s%n",
                name, ((List<?>) before).get(2), held(cache));
        }

        System.out.println();
        System.out.println("3. The LFU count of a key that expired. Capacity 2.");
        Cache<String, Integer> lfu = cache(2, "lfu");
        lfu.put("A", 1, 5);
        for (int i = 0; i < 4; i++) lfu.get("A");
        System.out.println("   put A (time to live 5), read it four times: five uses");
        now = 6;
        lfu.put("A", 1);
        lfu.put("B", 2);
        lfu.get("B");
        System.out.println("   tick 6: put A again; put B; get B     the rule holds "
            + rule(lfu));
        lfu.put("C", 3);
        System.out.println("   put C into the full cache             held: " + held(lfu));
        held &= "[B, C]".equals(String.valueOf(held(lfu)));

        System.out.println();
        System.out.println("4. A change of rule with expired entries held. Capacity 4,"
            + " lfu.");
        Cache<String, Integer> live = cache(4, "lfu");
        live.put("A", 1, 5);
        live.put("B", 2, 5);
        live.put("C", 3);
        live.put("D", 4);
        live.get("A");
        live.get("A");
        now = 6;
        System.out.println("   A and B expired at 5. size() = " + live.size()
            + "            the rule holds " + rule(live));
        live.setPolicy(Policies.byName("lru"));
        System.out.println("   setPolicy(lru). size() = " + live.size()
            + "               the rule holds " + rule(live));
        held &= live.size() == 2;
        System.out.println("VERDICT: " + (held
            ? "PASS all four answers are as the page says, under every rule"
            : "FAIL one of the four answers is not what the page says"));
    }
}
