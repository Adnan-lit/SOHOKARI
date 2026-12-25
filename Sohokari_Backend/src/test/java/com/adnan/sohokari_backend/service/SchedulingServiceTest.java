package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.SchedulingSuggestionResponse;
import com.adnan.sohokari_backend.dto.response.SchedulingSuggestionResponse.TimeSlot;
import com.adnan.sohokari_backend.model.Booking;
import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.repository.BookingRepository;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

// The server runs in UTC (Render), but bookings are made in Dhaka time (UTC+6), and booking creation
// refuses a time before Dhaka's now. Suggested slots must follow Dhaka's date and time, or they get refused.
@ExtendWith(MockitoExtension.class)
class SchedulingServiceTest {

    @Mock BookingRepository bookings;
    @Mock ProviderRepository providers;
    @Mock Clock clock;
    @InjectMocks SchedulingService service;

    @BeforeEach
    void setUp() {
        when(providers.findById("p1")).thenReturn(Optional.of(new Provider()));
    }

    private void providerHasBookings(Booking... list) {
        when(bookings.findByProviderIdOrderByCreatedAtDesc(eq("p1"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(list)));
    }

    private static Booking booking(LocalDate date, LocalTime time) {
        Booking b = new Booking();
        b.setStatus(BookingStatus.ACCEPTED);
        b.setScheduledDate(date);
        b.setScheduledTime(time);
        return b;
    }

    @Test
    void todaysSuggestionsStartAfterTheCurrentTimeInDhaka() {
        when(clock.instant()).thenReturn(Instant.parse("2027-03-10T06:30:00Z")); // 12:30 in Dhaka
        providerHasBookings();

        SchedulingSuggestionResponse res = service.suggest("p1");

        LocalDate today = LocalDate.of(2027, 3, 10);
        assertThat(res.getSuggestedSlots())
                .extracting(TimeSlot::getDate, TimeSlot::getTime)
                .containsExactly(
                        tuple(today, LocalTime.of(14, 0)),
                        tuple(today, LocalTime.of(16, 0)),
                        tuple(today, LocalTime.of(18, 0)));
    }

    @Test
    void lateEveningInUtcIsAlreadyTheNextDayInDhaka() {
        when(clock.instant()).thenReturn(Instant.parse("2027-03-10T19:00:00Z")); // 01:00 on 11 March in Dhaka
        LocalDate dhakaToday = LocalDate.of(2027, 3, 11);
        providerHasBookings(
                booking(LocalDate.of(2027, 3, 10), LocalTime.of(20, 0)), // yesterday in Dhaka
                booking(dhakaToday, LocalTime.of(10, 0)));

        SchedulingSuggestionResponse res = service.suggest("p1");

        assertThat(res.getSuggestedSlots())
                .extracting(TimeSlot::getDate, TimeSlot::getTime)
                .containsExactly(
                        tuple(dhakaToday, LocalTime.of(8, 0)),
                        tuple(dhakaToday, LocalTime.of(12, 0)),
                        tuple(dhakaToday, LocalTime.of(14, 0)));
        assertThat(res.getBusySlots())
                .extracting(TimeSlot::getDate, TimeSlot::getTime)
                .containsExactly(tuple(dhakaToday, LocalTime.of(10, 0)));
    }
}
