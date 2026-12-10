package lab.u04.steps;

import java.lang.management.ManagementFactory;
import java.lang.management.ThreadInfo;
import java.lang.management.ThreadMXBean;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.BiConsumer;
import java.util.function.BiFunction;
import java.util.function.Function;
import java.util.function.IntSupplier;
import java.util.function.IntUnaryOperator;
import java.util.function.Supplier;
import lab.oracle.Invariants;
import models.Audit;
import models.ManualClock;

/**
 * The schedules of unit four, each written once and run against whichever cache a
 * step hands it (a step's cache is its own class, so it arrives as method
 * references). Nothing here races: a thread is stopped by a Gate, or by a barrier
 * in the caller's own code, the other thread is run, and what happened is counted.
 */
public final class Schedules {
    private Schedules() {
    }

    public interface Compute {
        Integer apply(String key,
                BiFunction<? super String, ? super Integer, ? extends Integer> function);
    }

    public interface PutTtl {
        void put(String key, Integer value, long ttl);
    }

    public interface Body {
        void run(int thread) throws Exception;
    }

    /** A named thread, what it returned, and what it threw. */
    public static final class Worker {
        private final Thread thread;
        public volatile Throwable thrown;
        public volatile Object result;

        private Worker(String name, Callable<Object> body) {
            thread = new Thread(() -> {
                try {
                    result = body.call();
                } catch (Throwable problem) {
                    thrown = problem;
                }
            }, name);
            thread.setDaemon(true);
            thread.start();
        }

        public static Worker start(String name, Callable<Object> body) {
            return new Worker(name, body);
        }

        public static Worker run(String name, Runnable body) {
            return new Worker(name, () -> {
                body.run();
                return null;
            });
        }

        /** "finished", or "waiting" once it has stayed parked for 100 ms. */
        public String settle() throws InterruptedException {
            int parked = 0;
            for (int i = 0; i < 500; i++) {
                Thread.State state = thread.getState();
                if (state == Thread.State.TERMINATED) return "finished";
                parked = state == Thread.State.RUNNABLE || state == Thread.State.NEW
                        ? 0 : parked + 1;
                if (parked == 10) return "waiting";
                Thread.sleep(10);
            }
            return "running";
        }

        public boolean join(long millis) throws InterruptedException {
            thread.join(millis);
            return !thread.isAlive();
        }

        public String name() {
            return thread.getName();
        }
    }

    private static void say(String line) {
        System.out.println("  " + line);
    }

    private static void await(CyclicBarrier barrier) {
        try {
            barrier.await(2, TimeUnit.SECONDS);
        } catch (Exception alone) {
            // the other thread never came: go on alone
        }
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await(2, TimeUnit.SECONDS);
        } catch (InterruptedException stop) {
            Thread.currentThread().interrupt();
        }
    }

    /** Run the body on that many threads, released together; wait for all. */
    public static void together(int threads, Body body) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        Thread[] all = new Thread[threads];
        for (int t = 0; t < threads; t++) {
            int id = t;
            all[t] = new Thread(() -> {
                try {
                    start.await();
                    body.run(id);
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            });
            all[t].start();
        }
        start.countDown();
        for (Thread thread : all) thread.join();
    }

    /** What is left after two workers: who threw, what is held, what the sheet says. */
    private static boolean after(Audit<String> audit, Worker... workers) {
        boolean threw = false;
        for (Worker worker : workers) {
            if (worker.thrown == null) continue;
            threw = true;
            say(worker.name() + "'s call threw " + worker.thrown.getClass().getName());
        }
        say("the map holds " + new TreeSet<>(audit.index) + ", the rule holds "
                + audit.order + " coldest first, capacity " + audit.capacity);
        List<String> broken = Invariants.check(audit);
        for (String line : broken) say("the sheet: BROKEN  " + line);
        if (broken.isEmpty()) say("the sheet: every rule on it holds");
        return broken.isEmpty() && !threw;
    }

    // ---- step 1 and step 2: two writers ----

    public static boolean overfill(Gate gate, BiConsumer<String, Integer> put,
            Supplier<Audit<String>> audit) throws Exception {
        System.out.println("schedule 1: two new keys, room for one "
                + "(capacity 3, holding a and b)");
        put.accept("a", 1);
        put.accept("b", 2);
        gate.stop("A", "afterCreate");
        Worker a = Worker.run("A", () -> put.accept("c", 3));
        gate.awaitStopped();
        say("A: put c. It counted 2 entries of 3: room. Stopped before it stores c.");
        Worker b = Worker.run("B", () -> put.accept("d", 4));
        String state = b.settle();
        say("B: put d, while A is stopped. B " + (state.equals("finished")
                ? "ran to its end: counted 2 of 3 too, stored d"
                : "is " + state + " for the lock"));
        gate.release();
        a.join(5000);
        b.join(5000);
        say("A: released. Both calls have returned.");
        return after(audit.get(), a, b);
    }

    public static boolean sameVictim(Gate gate, BiConsumer<String, Integer> put,
            Supplier<Audit<String>> audit) throws Exception {
        System.out.println("schedule 2: two new keys into a full cache "
                + "(capacity 3, holding a, b, c)");
        put.accept("a", 1);
        put.accept("b", 2);
        put.accept("c", 3);
        gate.stop("A", "onRemove");
        Worker a = Worker.run("A", () -> put.accept("d", 4));
        gate.awaitStopped();
        say("A: put d. Full: it picked the coldest, a, to leave. Stopped before a "
                + "is unlinked.");
        Worker b = Worker.run("B", () -> put.accept("e", 5));
        String state = b.settle();
        say("B: put e, while A is stopped. B " + (state.equals("finished")
                ? "ran to its end: it picked a too, removed it, and stored e"
                : "is " + state + " for the lock"));
        gate.release();
        a.join(5000);
        b.join(5000);
        say("A: released. Both calls have ended.");
        return after(audit.get(), a, b);
    }

    /** Eight threads, gets and puts, no schedule forced; then the sheet. */
    public static boolean hammer(Function<Integer, Integer> get,
            BiConsumer<Integer, Integer> put, Supplier<Audit<Integer>> audit)
            throws Exception {
        System.out.println("8 threads, 20,000 gets and puts each, 64 keys, "
                + "capacity 32, no schedule forced");
        AtomicInteger threw = new AtomicInteger();
        together(8, t -> {
            try {
                for (int i = 0; i < 20_000; i++) {
                    int key = (i * 31 + t * 17) % 64;
                    if (i % 3 == 0) get.apply(key); else put.accept(key, i);
                }
            } catch (RuntimeException problem) {
                threw.incrementAndGet();
            }
        });
        Audit<Integer> a = audit.get();
        List<String> broken = Invariants.check(a);
        say("threads that threw: " + threw.get() + "; entries held: "
                + a.index.size() + "; rules of the sheet broken: " + broken.size());
        return broken.isEmpty() && threw.get() == 0 && a.index.size() == 32;
    }

    // ---- step 3: check, then act ----

    public static int checkThenAct(Function<String, Integer> get,
            BiConsumer<String, Integer> put) throws Exception {
        System.out.println("the caller's own putIfAbsent, on two threads: "
                + "if (cache.get(k) == null) cache.put(k, mine)");
        CyclicBarrier checked = new CyclicBarrier(2);
        AtomicInteger stored = new AtomicInteger();
        Worker[] workers = new Worker[2];
        for (int t = 0; t < 2; t++) {
            int mine = t + 1;
            workers[t] = Worker.run(t == 0 ? "A" : "B", () -> {
                if (get.apply("k") == null) {
                    await(checked);
                    put.accept("k", mine);
                    stored.incrementAndGet();
                }
            });
        }
        for (Worker worker : workers) worker.join(5000);
        say("a barrier holds each thread between its get and its put until both "
                + "have asked");
        say("threads that found no value and stored their own: " + stored.get());
        say("one value is held; the other thread believes its own went in");
        return stored.get();
    }

    public static int putIfAbsentForced(Gate gate,
            BiFunction<String, Integer, Integer> putIfAbsent) throws Exception {
        System.out.println("putIfAbsent(k, mine) on two threads, the first stopped "
                + "in the middle of its write");
        gate.stop("A", "afterCreate");
        Worker a = Worker.start("A", () -> putIfAbsent.apply("k", 1));
        gate.awaitStopped();
        say("A: putIfAbsent(k, 1). It found no k and is stopped inside the write, "
                + "holding the lock.");
        Worker b = Worker.start("B", () -> putIfAbsent.apply("k", 2));
        String state = b.settle();
        say("B: putIfAbsent(k, 2), while A is stopped. B "
                + (state.equals("finished") ? "ran to its end" : "is " + state
                + " for the lock"));
        gate.release();
        a.join(5000);
        b.join(5000);
        say("A was answered " + a.result + " (null: its value went in); B was "
                + "answered " + b.result + " (the value already there)");
        return (a.result == null ? 1 : 0) + (b.result == null ? 1 : 0);
    }

    public static int putIfAbsentFree(BiFunction<String, Integer, Integer> putIfAbsent)
            throws Exception {
        AtomicInteger winners = new AtomicInteger();
        together(8, t -> {
            if (putIfAbsent.apply("free", t) == null) winners.incrementAndGet();
        });
        System.out.println("putIfAbsent on one key from 8 threads, no schedule "
                + "forced");
        say("threads whose value went in: " + winners.get());
        return winners.get();
    }

    // ---- step 4: a function of the value ----

    public static int lostUpdate(Function<String, Integer> get,
            BiConsumer<String, Integer> put) throws Exception {
        System.out.println("the caller's own counter, on two threads: "
                + "v = cache.get(n); cache.put(n, v + 1)");
        put.accept("n", 0);
        CyclicBarrier read = new CyclicBarrier(2);
        Worker[] workers = new Worker[2];
        for (int t = 0; t < 2; t++) {
            workers[t] = Worker.run(t == 0 ? "A" : "B", () -> {
                int seen = get.apply("n");
                await(read);
                put.accept("n", seen + 1);
            });
        }
        for (Worker worker : workers) worker.join(5000);
        say("a barrier holds each thread between its get and its put until both "
                + "have read");
        say("increments made: 2; n = " + get.apply("n"));
        return get.apply("n");
    }

    /** Two caches; the function of each compute reads the other cache. */
    public static boolean crossed(Compute computeX, Function<String, Integer> getX,
            Compute computeY, Function<String, Integer> getY) throws Exception {
        System.out.println("two caches, X and Y");
        say("A calls X.compute with a function that reads Y");
        say("B calls Y.compute with a function that reads X");
        CountDownLatch both = new CountDownLatch(2);
        Worker a = Worker.start("A", () -> computeX.apply("x", (key, value) -> {
            both.countDown();
            await(both);
            return getY.apply("y") + 1;
        }));
        Worker b = Worker.start("B", () -> computeY.apply("y", (key, value) -> {
            both.countDown();
            await(both);
            return getX.apply("x") + 1;
        }));
        say("each function waits until both threads are in theirs, then reads the "
                + "other cache");
        boolean done = a.join(3000) & b.join(3000);
        if (done) {
            say("both computes returned");
            return true;
        }
        say("neither compute has returned after 3 seconds");
        ThreadMXBean bean = ManagementFactory.getThreadMXBean();
        long[] ids = bean.findDeadlockedThreads();
        say("the JVM's own report, ThreadMXBean.findDeadlockedThreads(): "
                + (ids == null ? 0 : ids.length) + " threads deadlocked");
        List<String> lines = new ArrayList<>();
        if (ids != null) {
            for (ThreadInfo info : bean.getThreadInfo(ids)) {
                lines.add("thread " + info.getThreadName() + " waits for a lock "
                        + "that thread " + info.getLockOwnerName() + " holds");
            }
        }
        for (String line : new TreeSet<>(lines)) say(line);
        return false;
    }

    public static boolean overtaken(Compute compute, BiConsumer<String, Integer> put,
            Function<String, Integer> get) throws Exception {
        System.out.println("a put lands on the key while compute's function is "
                + "running");
        put.accept("n", 0);
        CountDownLatch in = new CountDownLatch(1);
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger calls = new AtomicInteger();
        Worker a = Worker.start("A", () -> compute.apply("n", (key, value) -> {
            if (calls.incrementAndGet() == 1) {
                in.countDown();
                await(go);
            }
            return value + 1;
        }));
        in.await(5, TimeUnit.SECONDS);
        say("A: compute(n, v -> v + 1). It read 0 and is inside the function, "
                + "outside the lock.");
        Worker main = Worker.run("M", () -> put.accept("n", 10));
        say("M: put(n, 10), while A is in its function. M " + main.settle()
                + ": the lock was free");
        go.countDown();
        a.join(5000);
        int n = get.apply("n");
        say("A's function ran " + calls.get() + " times; A was answered " + a.result
                + "; n = " + n);
        return calls.get() == 2 && n == 11;
    }

    public static int counter(Compute compute, BiConsumer<String, Integer> put,
            Function<String, Integer> get) throws Exception {
        put.accept("count", 0);
        together(8, t -> {
            for (int i = 0; i < 2_000; i++) {
                compute.apply("count", (key, value) -> value + 1);
            }
        });
        System.out.println("compute(count, v -> v + 1): 8 threads, 2,000 times each, "
                + "no schedule forced");
        say("the counter: " + get.apply("count"));
        return get.apply("count");
    }

    // ---- step 5: the sweeper ----

    /** Entries nobody reads again. How many are still held after the wait. */
    public static int unread(PutTtl put, ManualClock clock, IntSupplier size,
            long waitMillis) throws Exception {
        System.out.println("50 entries that expire after 5 ticks; the clock moves "
                + "10 ticks; nobody reads or writes");
        for (int i = 0; i < 50; i++) put.put("k" + i, i, 5);
        clock.advance(10);
        long deadline = System.currentTimeMillis() + waitMillis;
        while (size.getAsInt() > 0 && System.currentTimeMillis() < deadline) {
            Thread.sleep(10);
        }
        say("entries still held, having waited up to " + waitMillis + " ms: "
                + size.getAsInt());
        return size.getAsInt();
    }

    /** A writer in the middle of updating k when k's deadline passes. */
    public static boolean writerThenSweeper(Gate gate, BiConsumer<String, Integer> put,
            IntUnaryOperator sweep, Function<String, Integer> get,
            Supplier<Audit<String>> audit, ManualClock clock) throws Exception {
        System.out.println("schedule: a writer is updating k when its deadline "
                + "passes and the sweep comes");
        say("every entry lives 5 ticks; k is put at tick 0");
        put.accept("k", 1);
        clock.advance(3);
        gate.stop("W", "onAccess");
        Worker w = Worker.run("W", () -> put.accept("k", 2));
        gate.awaitStopped();
        say("W: put(k, 2) at tick 3. The value is set. W is stopped before the rule "
                + "moves k");
        say("and before the deadline is renewed: it still says tick 5");
        clock.advance(3);
        say("the clock moves to tick 6");
        Worker s = Worker.start("S", () -> sweep.applyAsInt(16));
        String state = s.settle();
        say("S: sweep, while W is stopped. S " + (state.equals("finished")
                ? "ran to its end and cleared " + s.result + " entry: k, under W"
                : "is " + state + " for the lock"));
        gate.release();
        w.join(5000);
        s.join(5000);
        if (!state.equals("finished")) {
            say("W: released, and finished: the deadline is now tick 11. Then S ran "
                    + "and cleared " + s.result + " entries");
        }
        boolean sound = after(audit.get(), w, s);
        Integer k = get.apply("k");
        say("get(k) = " + k);
        return sound && Integer.valueOf(2).equals(k);
    }

    /** The other order: the sweep is in the middle of removing k when a put comes. */
    public static boolean sweeperThenWriter(Gate gate, BiConsumer<String, Integer> put,
            IntUnaryOperator sweep, Function<String, Integer> get,
            Supplier<Audit<String>> audit, ManualClock clock) throws Exception {
        System.out.println("schedule: the sweep is removing the expired k when a "
                + "writer puts k again");
        put.accept("k", 1);
        clock.advance(6);
        gate.stop("S", "onRemove");
        Worker s = Worker.start("S", () -> sweep.applyAsInt(16));
        gate.awaitStopped();
        say("S: sweep at tick 6. k is out of the map; S is stopped before the rule "
                + "unlinks it.");
        Worker w = Worker.run("W", () -> put.accept("k", 2));
        String state = w.settle();
        say("W: put(k, 2), while S is stopped. W " + (state.equals("finished")
                ? "ran to its end" : "is " + state + " for the lock"));
        gate.release();
        s.join(5000);
        w.join(5000);
        boolean sound = after(audit.get(), w, s);
        Integer k = get.apply("k");
        say("get(k) = " + k);
        return sound && Integer.valueOf(2).equals(k);
    }

    // ---- reads ----

    public static int twoReaders(Gate gate, BiConsumer<String, Integer> put,
            Function<String, Integer> get) throws Exception {
        System.out.println("two reads at once, least recently used "
                + "(capacity 3, holding a, b, c)");
        put.accept("a", 1);
        put.accept("b", 2);
        put.accept("c", 3);
        int before = gate.most();
        gate.stop("A", "onAccess");
        Worker a = Worker.start("A", () -> get.apply("a"));
        gate.awaitStopped();
        say("A: get(a). It is inside the rule, about to move a to the hot end.");
        Worker b = Worker.start("B", () -> get.apply("b"));
        String state = b.settle();
        say("B: get(b), while A is stopped. B " + (state.equals("finished")
                ? "ran to its end: it moved b in the same list"
                : "is " + state + " for the lock"));
        gate.release();
        a.join(5000);
        b.join(5000);
        say("most threads inside the rule at one moment: "
                + Math.max(before, gate.most()));
        return gate.most();
    }

    /** One thread inside; how many of the others wait. */
    public static int queue(Gate gate, BiConsumer<String, Integer> put,
            Function<String, Integer> get, int others) throws Exception {
        System.out.println("one thread is inside the cache; " + others
                + " more call get, each for a different key");
        for (int i = 0; i <= others; i++) put.accept("k" + i, i);
        gate.stop("A", "onAccess");
        Worker a = Worker.start("A", () -> get.apply("k0"));
        gate.awaitStopped();
        Worker[] rest = new Worker[others];
        for (int i = 0; i < others; i++) {
            String key = "k" + (i + 1);
            rest[i] = Worker.start("T" + (i + 1), () -> get.apply(key));
        }
        int waiting = 0;
        for (Worker worker : rest) {
            if (worker.settle().equals("waiting")) waiting++;
        }
        say("threads waiting for the lock while A is inside: " + waiting + " of "
                + others);
        gate.release();
        a.join(5000);
        for (Worker worker : rest) worker.join(5000);
        return waiting;
    }
}
