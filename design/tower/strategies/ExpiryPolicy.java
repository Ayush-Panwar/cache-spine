//@file 3
package strategies;

/**
 * When an entry with a time to live stops being live. Each method returns the new
 * deadline.
 * An entry with no time to live never reaches this: it never expires.
 */
public interface ExpiryPolicy {
    long afterCreate(long now, long ttl);

    long afterUpdate(long now, long ttl, long current);

    long afterRead(long now, long ttl, long current);
}
