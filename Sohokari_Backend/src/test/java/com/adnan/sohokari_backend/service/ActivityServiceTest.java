package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.Role;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.BookingRepository;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.ReviewRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ActivityServiceTest {

    @Mock BookingRepository bookings;
    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock ReviewRepository reviews;
    @InjectMocks ActivityService service;

    private static User user(String id, Role role) {
        User u = new User();
        u.setId(id);
        u.setEmail(id + "@example.com");
        u.setRole(role);
        return u;
    }

    @Test
    void providerActivityCountsReviewedAsCompleted() {
        when(users.findByEmail("pu1@example.com")).thenReturn(Optional.of(user("pu1", Role.PROVIDER)));
        Provider provider = new Provider();
        provider.setId("p1");
        when(providers.findByUserId("pu1")).thenReturn(Optional.of(provider));
        when(bookings.countByProviderIdAndStatusIn("p1", BookingStatus.COMPLETED_LIKE)).thenReturn(3L);

        assertThat(service.getSummary("pu1@example.com").getCompletedBookings()).isEqualTo(3L);
    }

    @Test
    void customerActivityCountsReviewedAsCompleted() {
        when(users.findByEmail("c1@example.com")).thenReturn(Optional.of(user("c1", Role.CUSTOMER)));
        when(bookings.countByCustomerIdAndStatusIn("c1", BookingStatus.COMPLETED_LIKE)).thenReturn(2L);

        assertThat(service.getSummary("c1@example.com").getCompletedBookings()).isEqualTo(2L);
    }
}
