package lab.u23.steps.s3;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lab.u23.steps.Lab;
import models.Write;
import repository.Codec;

/**
 * Step 3: the same file with keys and values packed. A value with a space, an empty
 * value, a value with a line break and a key with a space all come back.
 */
public class Run {
    public static void main(String[] args) {
        Path dir = Lab.dir("s3");
        Journal<String, String> first = new Journal<>(dir, Codec.STRING, Codec.STRING);
        first.replay();
        List<Map.Entry<String, Write<String>>> written = new ArrayList<>();
        String[][] sets = {{"a", "1"}, {"g", "two words"}, {"e", ""},
            {"n", "line one\nline two"}, {"a key", "S x y 5"}};
        for (String[] set : sets) {
            first.set(set[0], set[1], Write.NEVER);
            written.add(Map.entry(set[0], new Write<>(set[1], Write.NEVER)));
        }
        Lab.line("five sets: a plain one, a space, an empty value, a line break, and "
                + "a key and value made to look like a record");
        Lab.show(dir);
        Lab.line("  every record is one line of four fields, whatever the key and "
                + "the value hold");

        Journal<String, String> second = new Journal<>(dir, Codec.STRING, Codec.STRING);
        String back = Lab.fold(second.replay());
        Lab.line("a second process reads the file from the top");
        Lab.line("  " + back);
        boolean same = back.equals(Lab.fold(written));
        first.close();
        second.close();
        Lab.done();
        System.out.println(same
                ? "VERDICT: PASS  5 sets written, 5 read back, each key and value as "
                + "it was written"
                : "VERDICT: FAIL  what came back is not what was written");
    }
}
