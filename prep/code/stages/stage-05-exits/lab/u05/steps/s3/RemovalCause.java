package lab.u05.steps.s3;

/** Why an entry left. */
public enum RemovalCause {
    EVICTED,       // the rule chose it to make room
    EXPIRED,       // its deadline passed
}
