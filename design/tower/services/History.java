//@file 15
package services;

import java.util.ArrayDeque;
import java.util.Deque;
import models.Command;

/**
 * What was done, newest on top, and what was undone. A new change empties the
 * undone pile.
 */
public final class History {
    private final Deque<Command> done = new ArrayDeque<>();
    private final Deque<Command> undone = new ArrayDeque<>();

    public void did(Command command) {
        done.push(command);
        undone.clear();
    }

    /**
     * False if there is nothing to undo. If the undo is refused, the command stays
     * where it was.
     */
    public boolean undo() {
        if (done.isEmpty()) return false;
        done.peek().undo();
        undone.push(done.pop());
        return true;
    }

    public boolean redo() {
        if (undone.isEmpty()) return false;
        undone.peek().execute();
        done.push(undone.pop());
        return true;
    }
}
