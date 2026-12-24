package com.adnan.sohokari_backend.util;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Bookings are made in Dhaka wall-clock time, so checks against a booked time use Dhaka time,
 * whatever zone the server runs in (Render runs in UTC).
 */
public final class DhakaTime {

    public static final ZoneId ZONE = ZoneId.of("Asia/Dhaka");

    private DhakaTime() {
    }

    public static LocalDateTime now(Clock clock) {
        return LocalDateTime.ofInstant(clock.instant(), ZONE);
    }
}
