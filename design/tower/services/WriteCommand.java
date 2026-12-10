//@file 15
package services;

import models.Command;
import models.WriteLayer;

/**
 * A write-set as a command. Applying a write-set returns what it overwrote, as a
 * write-set; so
 * undo is "apply that one", and what undo overwrote is the set to apply again for
 * redo. One SET,
 * one DELETE and a whole transaction are all this one class.
 */
public final class WriteCommand<K, V> implements Command {
    private final Cache<K, V> cache;
    private WriteLayer<K, V> forward;
    private WriteLayer<K, V> backward;

    public WriteCommand(Cache<K, V> cache, WriteLayer<K, V> set) {
        this.cache = cache;
        this.forward = set;
    }

    public void execute() {
        backward = cache.applyAll(forward);
    }

    public void undo() {
        forward = cache.applyAll(backward);
    }
}
