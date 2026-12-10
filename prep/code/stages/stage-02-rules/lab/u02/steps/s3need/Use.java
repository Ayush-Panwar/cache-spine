package lab.u02.steps.s3need;

import lab.u02.steps.s2.Cache;
import lab.u02.steps.s2.LruPolicy;

/**
 * A caller that wants to choose the rule, written against step 2's cache. Step 2's
 * cache builds its own rule and takes only a capacity, so this does not compile.
 * run-all.sh records what javac says in lab/u02/runs/need-s3.txt.
 */
public final class Use {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<String, Integer>(2,
                new LruPolicy<String, Integer>());
        cache.put("a", 1);
    }
}
