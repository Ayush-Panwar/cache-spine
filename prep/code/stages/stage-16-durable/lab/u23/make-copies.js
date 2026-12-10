'use strict';
// One-time: makes the step copies for unit twenty-three.
//
//   node lab/u23/make-copies.js
//
// The journal of step 2 is written by hand (steps/s2/Journal.java). Each later journal
// is the one before it with ONE piece patched in, so two neighbouring steps differ by
// that piece and nothing else. The cache of step 4 is unit twenty-two's cache (taken
// from the fixed destination, design/stages/stage-15-undo) with the journal wired in;
// steps 5 and 6 are the same cache on the next journal; step 7 adds the record frame.
// Step 8 is the stage's own files. The wrong snapshot (wrong/InPlaceJournal.java) is
// the stage's journal with its snapshot written straight onto the old one.
const fs = require('fs');
const path = require('path');
const here = __dirname;
const design = path.resolve(here, '../../../../../../design/stages');
const prev = path.join(design, 'stage-15-undo', 'services');
const target = path.join(design, 'stage-16-durable');
const read = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '');
const put = (rel, text) => {
  const f = path.join(here, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};
const once = (text, find, repl) => {
  if (text.split(find).length !== 2) throw new Error('not exactly once: ' + find);
  return text.replace(find, () => repl);
};
const all = (text, find, repl) => {
  if (!text.includes(find)) throw new Error('not there: ' + find);
  return text.split(find).join(repl);
};
const atEnd = (text, block) => text.slice(0, text.lastIndexOf('}')) + block + '}\n';

// ---------------------------------------------------------------- the journals

const j2 = read(path.join(here, 'steps/s2/Journal.java'));
const step = (text, from, to, doc) => once(all(text, `steps.${from};`, `steps.${to};`),
  text.slice(text.indexOf('/**'), text.indexOf('public final class')), doc);

// step 3: keys and values are packed, so a space or a line break in one cannot be
// taken for the space between two fields or the end of a record
let j3 = step(j2, 's2', 's3', `/**
 * Step 3: the same file of changes, with every key and value packed into letters
 * that cannot be taken for the space between two fields or the end of a line.
 */
`);
j3 = once(j3, 'append("S " + keys.encode(key) + " " + values.encode(value) + " "\n'
  + '                + expiresAt);',
  'append("S " + pack(keys.encode(key)) + " "\n'
  + '                + pack(values.encode(value)) + " " + expiresAt);');
j3 = once(j3, 'append("D " + keys.encode(key));', 'append("D " + pack(keys.encode(key)));');
j3 = once(j3, 'K key = keys.decode(part[1]);', 'K key = keys.decode(unpack(part[1]));');
j3 = once(j3, 'new Write<>(values.decode(part[2]),', 'new Write<>(values.decode(unpack(part[2])),');
j3 = once(j3, 'import java.util.ArrayList;', 'import java.util.ArrayList;\nimport java.util.Base64;');
j3 = atEnd(j3, `
    private static String pack(String text) {
        if (text.isEmpty()) return "-";
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String unpack(String packed) {
        if (packed.equals("-")) return "";
        return new String(Base64.getUrlDecoder().decode(packed),
                StandardCharsets.UTF_8);
    }
`);
put('steps/s3/Journal.java', j3);

// step 5: every line starts with a checksum of the rest; replay stops at the first
// line whose checksum does not match
let j5 = step(j3, 's3', 's5', `/**
 * Step 5: every line starts with a checksum of the rest of it. A line whose
 * checksum does not match is a torn write: replay stops there.
 */
`);
j5 = once(j5, 'out.write(payload + "\\n");', 'out.write(line(payload));');
j5 = once(j5, `                    parse(line, changes);
`, `                    String payload = checked(line);
                    if (payload == null) break;
                    parse(payload, changes);
`);
j5 = once(j5, 'import java.util.Map;', 'import java.util.Map;\nimport java.util.zip.CRC32;');
const SUMS = `
    private static String line(String payload) {
        return Long.toHexString(checksum(payload)) + " " + payload + "\\n";
    }

    /** The payload of a line whose checksum matches, or null. */
    private static String checked(String line) {
        int space = line.indexOf(' ');
        if (space < 0) return null;
        String payload = line.substring(space + 1);
        return line.substring(0, space).equals(Long.toHexString(checksum(payload)))
                ? payload : null;
    }

    private static long checksum(String payload) {
        CRC32 crc = new CRC32();
        crc.update(payload.getBytes(StandardCharsets.UTF_8));
        return crc.getValue();
    }
`;
j5 = once(j5, '\n    private static String pack(String text) {', SUMS
  + '\n    private static String pack(String text) {');
put('steps/s5/Journal.java', j5);

// step 6: the torn half is cut off the file, so the next record starts on a line of
// its own
let j6 = step(j5, 's5', 's6', `/**
 * Step 6: replay stops at a torn line AND cuts the file back to the last whole
 * record, so that the next record starts on a line of its own.
 */
`);
j6 = once(j6, `                for (String line : Files.readAllLines(log,
                        StandardCharsets.UTF_8)) {
                    String payload = checked(line);
                    if (payload == null) break;
                    parse(payload, changes);
                }
`, `                byte[] bytes = Files.readAllBytes(log);
                int good = 0;
                int start = 0;
                for (int i = 0; i < bytes.length; i++) {
                    if (bytes[i] != '\\n') continue;
                    String payload = checked(new String(bytes, start, i - start,
                            StandardCharsets.UTF_8));
                    if (payload == null) break;
                    parse(payload, changes);
                    start = i + 1;
                    good = start;
                }
                if (good < bytes.length) {
                    try (FileChannel channel = FileChannel.open(log,
                            StandardOpenOption.WRITE)) {
                        channel.truncate(good);
                    }
                }
`);
j6 = once(j6, 'import java.nio.charset.StandardCharsets;',
  'import java.nio.channels.FileChannel;\nimport java.nio.charset.StandardCharsets;');
put('steps/s6/Journal.java', j6);

// step 7: a record can hold several changes
let j7 = step(j6, 's6', 's7', `/**
 * Step 7: a record is one line holding one or more changes. Everything written
 * between begin() and end() is one record: after a crash, all of it or none.
 */
`);
j7 = once(j7, '    private BufferedWriter out;\n', '    private BufferedWriter out;\n'
  + '    private StringBuilder record;       // an open record, between begin() and end()\n');
j7 = once(j7, '    public void set(K key, V value, long expiresAt) {\n'
  + '        append("S " + pack(keys.encode(key)) + " "\n'
  + '                + pack(values.encode(value)) + " " + expiresAt);',
  `    /** One record for everything written until end(). */
    public void begin() {
        record = new StringBuilder();
    }

    public void set(K key, V value, long expiresAt) {
        add("S " + pack(keys.encode(key)) + " " + pack(values.encode(value)) + " "
                + expiresAt);`);
j7 = once(j7, '        append("D " + pack(keys.encode(key)));\n    }\n',
  `        add("D " + pack(keys.encode(key)));
    }

    public void end() {
        String whole = record.toString();
        record = null;
        if (!whole.isEmpty()) append(whole);
    }

    private void add(String change) {
        if (record == null) {
            append(change);
        } else {
            if (record.length() > 0) record.append('\\t');
            record.append(change);
        }
    }
`);
j7 = once(j7, `        String[] part = payload.split(" ");
        K key = keys.decode(unpack(part[1]));
        if (part[0].equals("D")) {
            changes.add(Map.entry(key, Write.delete()));
        } else {
            changes.add(Map.entry(key,
                    new Write<>(values.decode(unpack(part[2])),
                    Long.parseLong(part[3]))));
        }
`, `        for (String change : payload.split("\\t")) {
            String[] part = change.split(" ");
            K key = keys.decode(unpack(part[1]));
            if (part[0].equals("D")) {
                changes.add(Map.entry(key, Write.delete()));
            } else {
                changes.add(Map.entry(key,
                        new Write<>(values.decode(unpack(part[2])),
                        Long.parseLong(part[3]))));
            }
        }
`);
put('steps/s7/Journal.java', j7);

// ---------------------------------------------------------------- the caches

const SERVICES = fs.readdirSync(prev).filter(f => f.endsWith('.java'));
const pkg = (text, s) => once(text, 'package services;', `package lab.u23.steps.${s};`);
const tCache = read(path.join(target, 'services/Cache.java'));
const cut = (text, a, b) => {
  const i = text.indexOf(a), j = text.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('cannot cut ' + a);
  return text.slice(i, j);
};
// the two methods the wiring needs, as the stage has them
const WIRING = '\n' + cut(tCache, '    // ---- surviving a restart ----', '    /**\n     * SAVE:');

function wired(journalStep) {
  let c = read(path.join(prev, 'Cache.java'));
  c = once(c, 'import repository.Store;',
    `import lab.u23.steps.${journalStep}.Journal;\nimport repository.Store;`);
  c = once(c, '    private long seq;\n', '    private long seq;\n    private Journal<K, V> journal;\n');
  c = once(c, '        this.policy = wrap(b.policy.get());\n',
    '        this.policy = wrap(b.policy.get());\n        if (b.journalDir != null) recover(b);\n');
  c = once(c, '        node.version = ++seq;\n', `        node.version = ++seq;
        if (journal != null && !node.absent) {
            journal.set(key, value, node.expiresAt);
        }
`);
  c = once(c, '        tell(node, cause);\n', '        tell(node, cause);\n'
    + '        if (journal != null && logged(cause)) journal.delete(node.key);\n');
  c = once(c, '        if (running != null) running.interrupt();\n        flush();\n',
    `        if (running != null) running.interrupt();
        flush();
        lock.lock();
        try {
            if (journal != null) journal.close();
        } finally {
            lock.unlock();
        }
`);
  return atEnd(c, WIRING.replace(/\n$/, ''));
}

function services(s, cache) {
  for (const f of SERVICES) {
    if (f === 'Cache.java') put(`steps/${s}/Cache.java`, pkg(cache, s));
    else if (f === 'CacheBuilder.java') {
      put(`steps/${s}/${f}`, pkg(read(path.join(target, 'services', f)), s));
    } else put(`steps/${s}/${f}`, pkg(read(path.join(prev, f)), s));
  }
}
// step 1: unit twenty-two's services as they stand, so a page can put a later step beside them
for (const f of SERVICES) put(`steps/s1/${f}`, pkg(read(path.join(prev, f)), 's1'));
services('s4', wired('s3'));
services('s5', wired('s5'));
services('s6', wired('s6'));

// step 7: the stage's cache without SAVE, on the journal of step 7
let c7 = once(tCache, 'import repository.Journal;', 'import lab.u23.steps.s7.Journal;');
const SAVE = cut(c7, '    /**\n     * SAVE:', '    public CacheStats stats()');
c7 = once(c7, SAVE, '');
services('s7', c7);

// ---------------------------------------------------------------- the wrong snapshot

let w = read(path.join(target, 'repository/Journal.java'));
w = once(w, 'package repository;', 'package lab.u23.wrong;\n\nimport repository.Codec;');
w = all(w, 'Journal<K, V>', 'InPlaceJournal<K, V>');
w = once(w, 'public Journal(Path dir', 'public InPlaceJournal(Path dir');
w = once(w, '            Path fresh = dir.resolve("snapshot.tmp");\n',
  '            // WRONG: written straight onto the old snapshot\n'
  + '            Path fresh = dir.resolve("snapshot");\n');
w = once(w, `            Files.move(fresh, dir.resolve("snapshot"),
                    StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
`, '');
w = once(w, 'import java.nio.file.StandardCopyOption;\n', '');
put('wrong/InPlaceJournal.java', w);

// ---------------------------------------------------------------- one way in per step

// Each step's cache is a class of its own package, so a run that puts two steps side by
// side reaches each through the same small interface (steps/Kv.java).
const open = (s, from, save) => `package lab.u23.steps.${s};

import java.nio.file.Path;
import java.util.TreeMap;
import lab.u23.steps.Kv;
import lab.u23.steps.Lab;
import models.Clock;
import repository.Codec;
${from}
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
${save}
            public void close() {
                cache.close();
            }
        });
    }
}
`;
for (const s of ['s4', 's5', 's6', 's7']) put(`steps/${s}/Open.java`, open(s, '', ''));
put('steps/s8/Open.java', open('s8',
  'import services.Cache;\nimport services.CacheBuilder;\nimport services.CommandLoop;\n'
  + 'import services.Session;\n', `
            public void save() {
                cache.save();
            }
`));

console.log('made the step copies');
