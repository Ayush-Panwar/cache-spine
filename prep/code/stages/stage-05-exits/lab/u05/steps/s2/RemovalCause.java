package lab.u05.steps.s2;

/** Why an entry left. */
public enum RemovalCause {
    EVICTED,       // the rule chose it to make room
    EXPIRED,       // its deadline passed
}
