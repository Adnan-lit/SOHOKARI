package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.BookingResponse;
import com.adnan.sohokari_backend.model.Booking;
import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.BookingRepository;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock BookingRepository bookings;
    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock FcmService fcm;
    @Mock RecommendationService recommendations;
    @Mock AuditService audit;
    @InjectMocks BookingService service;

    private final User customer = user("c1", "c1@example.com", "Customer One");
    private final User providerUser = user("pu1", "pu1@example.com", "Provider One");
    private Booking booking;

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

        Provider provider = new Provider();
        provider.setId("p1");
        provider.setUserId("pu1");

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
}
