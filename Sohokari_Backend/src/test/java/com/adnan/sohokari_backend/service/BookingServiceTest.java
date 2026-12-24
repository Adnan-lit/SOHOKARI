package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.request.CancelBookingRequest;
import com.adnan.sohokari_backend.dto.request.CreateBookingRequest;
import com.adnan.sohokari_backend.dto.response.BookingResponse;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.Booking;
import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Notification;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.ServiceCategory;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.BookingRepository;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock BookingRepository bookings;
    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock FcmService fcm;
    @Mock RecommendationService recommendations;
    @Mock AuditService audit;
    @Mock Clock clock;
    @InjectMocks BookingService service;

    private final User customer = user("c1", "c1@example.com", "Customer One");
    private final User providerUser = user("pu1", "pu1@example.com", "Provider One");
    private Booking booking;
    private Provider provider;

    private static User user(String id, String email, String name) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setName(name);
        return u;
    }

    @BeforeEach
    void setUp() {
        booking = new Booking();
        booking.setId("b1");
        booking.setCustomerId("c1");
        booking.setProviderId("p1");
        booking.setProviderUserId("pu1");
        booking.setStatus(BookingStatus.ACCEPTED);

        provider = new Provider();
        provider.setId("p1");
        provider.setUserId("pu1");
        provider.setIsAvailable(true);

        lenient().when(bookings.findById("b1")).thenReturn(Optional.of(booking));
        lenient().when(providers.findById("p1")).thenReturn(Optional.of(provider));
        for (User u : new User[] {customer, providerUser}) {
            lenient().when(users.findByEmail(u.getEmail())).thenReturn(Optional.of(u));
            lenient().when(users.findById(u.getId())).thenReturn(Optional.of(u));
        }
    }

    @Test
    void responseCarriesTheProviderUserId() {
        BookingResponse res = service.getBooking("c1@example.com", "b1");

        assertThat(res.getProviderUserId()).isEqualTo("pu1");
    }

    private void now(String instant) {
        when(clock.instant()).thenReturn(Instant.parse(instant));
    }

    private void bookedFor(String date, String time) {
        booking.setScheduledDate(LocalDate.parse(date));
        booking.setScheduledTime(LocalTime.parse(time));
    }

    @Test
    void startIsRefusedMoreThanAnHourEarly() {
        bookedFor("2026-12-27", "10:00");
        now("2026-12-27T02:30:00Z"); // 08:30 in Dhaka

        assertThatThrownBy(() -> service.startService("pu1@example.com", "b1"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("09:00 on 27 Dec");
        verify(bookings, never()).save(any());
    }

    @Test
    void startIsAllowedFromAnHourBefore() {
        bookedFor("2026-12-27", "10:00");
        now("2026-12-27T03:00:00Z"); // 09:00 in Dhaka

        assertThat(service.startService("pu1@example.com", "b1").getStatus()).isEqualTo(BookingStatus.IN_PROGRESS);
    }

    @Test
    void startWindowCrossesMidnight() {
        bookedFor("2026-12-27", "00:30");
        now("2026-12-26T17:30:00Z"); // 23:30 on the 26th in Dhaka

        assertThat(service.startService("pu1@example.com", "b1").getStatus()).isEqualTo(BookingStatus.IN_PROGRESS);
    }

    @Test
    void startNotifiesTheCustomer() {
        bookedFor("2026-12-27", "10:00");
        now("2026-12-27T04:00:00Z"); // 10:00 in Dhaka

        service.startService("pu1@example.com", "b1");

        verify(fcm).sendNotification(eq("c1"), anyString(), anyString(),
                eq(Notification.NotificationType.BOOKING_STARTED), eq("b1"));
    }

    @Test
    void pastCheckUsesDhakaTime() {
        now("2026-12-27T06:00:00Z"); // 12:00 in Dhaka
        CreateBookingRequest req = new CreateBookingRequest();
        req.setProviderId("p1");
        req.setServiceCategory(ServiceCategory.ELECTRICIAN);
        req.setScheduledDate(LocalDate.parse("2026-12-27"));
        req.setScheduledTime(LocalTime.parse("10:00"));
        req.setAddress("House 1, Road 2, Dhaka");

        assertThatThrownBy(() -> service.createBooking("c1@example.com", req))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Scheduled date/time must be in the future");
    }

    @Test
    void reviewedBookingCannotBeCancelled() {
        booking.setStatus(BookingStatus.REVIEWED);

        assertThatThrownBy(() -> service.cancelBooking("c1@example.com", "b1", new CancelBookingRequest()))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Cannot cancel a REVIEWED booking");
        verify(bookings, never()).save(any());
    }

    private static CreateBookingRequest bookingFor(String date, String time) {
        CreateBookingRequest req = new CreateBookingRequest();
        req.setProviderId("p1");
        req.setServiceCategory(ServiceCategory.ELECTRICIAN);
        req.setScheduledDate(LocalDate.parse(date));
        req.setScheduledTime(LocalTime.parse(time));
        req.setAddress("House 1, Road 2, Dhaka");
        return req;
    }

    @Test
    void rejectedProviderCannotBeBooked() {
        provider.setVerificationStatus(VerificationStatus.REJECTED);

        assertThatThrownBy(() -> service.createBooking("c1@example.com", bookingFor("2026-12-27", "10:00")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("This provider can't take bookings until their verification is approved");
        verify(bookings, never()).save(any());
    }

    @Test
    void providerWithNoStatusCanBeBooked() {
        provider.setVerificationStatus(null);
        now("2026-12-24T06:00:00Z");

        BookingResponse res = service.createBooking("c1@example.com", bookingFor("2026-12-27", "10:00"));

        assertThat(res.getStatus()).isEqualTo(BookingStatus.REQUESTED);
        verify(bookings).save(any());
    }
}
