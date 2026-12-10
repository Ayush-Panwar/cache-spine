//@file 5
package models;

/** Why an entry, or an old value, left. */
public enum RemovalCause {
    EVICTED,       // the rule chose it to make room
    EXPIRED,       // its deadline passed
    REMOVED,       // a caller removed it
    // a put gave the key a new value: the old value left, the entry stayed
    REPLACED,
    CLEARED,       // clear() emptied the cache
    INVALIDATED,   // dropped from the cache only; the store still has it      //@8
    DEPENDENCY,    // something it was computed from changed or left           //@9
}
