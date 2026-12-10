package lab.u22.steps;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import models.Write;
import models.WriteLayer;

/** Prints a write-set the way the runs of this lab show it. Nothing else. */
public final class Show {
    private Show() {
    }

    /**
     * The writes, then the version the set expects each key to have when it is
     * applied: {x=1} expects x at write 2. A delete is shown as "x gone".
     */
    public static String of(WriteLayer<String, String> set) {
        List<String> writes = new ArrayList<>();
        for (Map.Entry<String, Write<String>> e : set.writes().entrySet()) {
            Write<String> write = e.getValue();
            writes.add(write.isDelete() ? e.getKey() + " gone"
                    : e.getKey() + "=" + write.value
                            + (write.expiresAt == Write.NEVER ? ""
                                    : " until tick " + write.expiresAt));
        }
        List<String> seen = new ArrayList<>();
        for (Map.Entry<String, Long> e : set.seen().entrySet()) {
            seen.add(e.getKey() + (e.getValue() == 0 ? " absent"
                    : " at write " + e.getValue()));
        }
        return "{" + String.join(", ", writes) + "}"
                + (seen.isEmpty() ? "" : " expects " + String.join(", ", seen));
    }
}
