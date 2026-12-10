//@file 3
package models;

/**
 * Where the cache reads the time. Injected, so a demo and a test can move it by
 * hand.
 */
public interface Clock {
    long now();

    Clock SYSTEM = System::currentTimeMillis;
}
