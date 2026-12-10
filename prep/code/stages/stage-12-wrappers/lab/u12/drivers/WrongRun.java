package lab.u12.drivers;

import lab.u12.steps.Out;
import lab.u12.wrong.FirstVictimAdmission;
import lab.u12.wrong.OwnVictimAdmission;
import java.util.ArrayList;
import java.util.List;
import java.util.function.UnaryOperator;
import services.Cache;
import services.CacheBuilder;
import strategies.EvictionPolicy;
import strategies.PinningPolicy;
import strategies.TinyLfuPolicy;

/**
 * Two wrong admissions, each run beside the stage's through the same operations.
 * The first contests one victim where several leave. The second picks its own
 * victim, and so gives a different cache depending on which wrapper is outside.
 */
public final class WrongRun {
    /** A budget of 6 bytes, three entries of 2, and one key of 6 put again. */
    private static String heavy(UnaryOperator<EvictionPolicy<String, String>> rule) {
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(6)
                .weigher((key, value) -> value.length()).wrap(rule)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        cache.put("a", "aa");
        cache.put("b", "bb");
        cache.put("c", "cc");
        int asks = 0;
        while (cache.peek("big") == null && asks < 20) {
            cache.put("big", "xxxxxx");
            asks++;
        }
        return "big admitted at its ask number " + asks + "   heard " + heard;
    }

    /** hot read 5 times, cold pinned, then n put three times. */
    private static String pinned(boolean pinOutside,
            UnaryOperator<EvictionPolicy<String, String>> admission) {
        CacheBuilder<String, String> builder =
                new CacheBuilder<String, String>().capacity(2);
        if (pinOutside) {
            builder.wrap(admission).pinning();
        } else {
            builder.pinning().wrap(admission);
        }
        Cache<String, String> cache = builder.build();
        cache.put("hot", "1");
        cache.put("cold", "2");
        for (int i = 0; i < 5; i++) cache.get("hot");
        cache.pin("cold");
        for (int i = 0; i < 3; i++) cache.put("n", "9");
        return cache.keys() + " rejected " + cache.stats().rejected;
    }

    public static void main(String[] args) {
        Out.line("one heavy newcomer: a, b, c of 2 bytes each, asked for once "
                + "each; big is 6 bytes");
        String wrongHeavy = heavy(FirstVictimAdmission::new);
        String rightHeavy = heavy(TinyLfuPolicy::new);
        Out.line("  against the first victim  " + wrongHeavy);
        Out.line("  the stage, against all    " + rightHeavy);
        boolean cheap = wrongHeavy.startsWith("big admitted at its ask number 2 ")
                && rightHeavy.startsWith("big admitted at its ask number 4 ");

        Out.line("hot read 5 times, cold pinned, n put 3 times; the two wrappers "
                + "in both orders");
        String wrongOut = pinned(true, OwnVictimAdmission::new);
        String wrongIn = pinned(false, OwnVictimAdmission::new);
        String rightOut = pinned(true, TinyLfuPolicy::new);
        String rightIn = pinned(false, TinyLfuPolicy::new);
        Out.line("  picks its own victim   Pinning(Admission(LRU))   " + wrongOut);
        Out.line("  picks its own victim   Admission(Pinning(LRU))   " + wrongIn);
        Out.line("  the stage              Pinning(TinyLfu(LRU))     " + rightOut);
        Out.line("  the stage              TinyLfu(Pinning(LRU))     " + rightIn);
        boolean orderMatters = !wrongOut.equals(wrongIn) && rightOut.equals(rightIn)
                && wrongOut.startsWith("[cold, n]");

        Out.line(cheap && orderMatters
                ? "VERDICT: PASS  first-victim admits at ask 2; own-victim "
                        + "differs by order; the stage does not"
                : "VERDICT: FAIL  heavy " + cheap + ", order matters only for the "
                        + "wrong one " + orderMatters);
    }
}
