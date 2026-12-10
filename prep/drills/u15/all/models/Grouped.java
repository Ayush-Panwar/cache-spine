package models;

/**
 * A key that belongs to a group. The cache keeps, per group, the keys of it that it
 * holds, so "every sub-key of this key" is one lookup and not a walk of the map.
 */
public interface Grouped {
    /** What this key is grouped under. It needs equals and hashCode. */
    Object group();
}
