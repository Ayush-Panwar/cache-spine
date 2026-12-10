package lab.u23.steps.s8;

import java.nio.file.Path;
import java.util.TreeMap;
import lab.u23.steps.Kv;
import lab.u23.steps.Lab;
import models.Clock;
import repository.Codec;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;
import services.Session;

/** Opens this step's store on a directory: what a process does when it starts. */
public final class Open {
    private Open() {
    }

    public static Kv at(Path dir, Clock clock) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .clock(clock).durable(dir, Codec.STRING, Codec.STRING).build();
        Session<String, String> session = new Session<>(cache);
        CommandLoop loop = new CommandLoop(cache);
        return Lab.track(new Kv() {
            public void set(String key, String value) {
                session.set(key, value);
            }

            public void set(String key, String value, long ttl) {
                session.set(key, value, ttl);
            }

            public void delete(String key) {
                session.delete(key);
            }

            public void begin() {
                session.begin();
            }

            public void commit() {
                session.commit();
            }

            public String contents() {
                TreeMap<String, String> all = new TreeMap<>();
                for (String key : cache.keys()) {
                    String value = cache.peek(key);
                    if (value != null) all.put(key, value);
                }
                return all.toString();
            }

            public Long deadline(String key) {
                return cache.audit().deadlines.get(key);
            }

            public String command(String line) {
                return loop.run(line);
            }

            public void save() {
                cache.save();
            }

            public void close() {
                cache.close();
            }
        });
    }
}
