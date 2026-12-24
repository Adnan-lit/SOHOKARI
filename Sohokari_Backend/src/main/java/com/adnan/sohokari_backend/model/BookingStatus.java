package com.adnan.sohokari_backend.model;

import java.util.Set;

public enum BookingStatus {
    REQUESTED,
    ACCEPTED,
    IN_PROGRESS,
    COMPLETED,
    REVIEWED,
    REJECTED,
    CANCELLED;

    /** The work is done: COMPLETED, or COMPLETED and then reviewed by the customer. */
    public static final Set<BookingStatus> COMPLETED_LIKE = Set.of(COMPLETED, REVIEWED);

    public boolean isCompletedLike() {
        return COMPLETED_LIKE.contains(this);
    }
}
