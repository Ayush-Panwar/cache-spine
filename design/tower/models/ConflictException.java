//@file 14
package models;

/**
 * A write-set was refused whole: a key it read or wrote was changed by someone else
 * first.
 */
public final class ConflictException extends RuntimeException {
    public ConflictException(Object key) {
        super("conflict on " + key + ": it changed after this transaction first "
                + "saw it");
    }
}
