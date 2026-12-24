package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.EarningsResponse;
import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Payment;
import com.adnan.sohokari_backend.model.PaymentStatus;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.BookingRepository;
import com.adnan.sohokari_backend.repository.PaymentRepository;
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
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EarningsServiceTest {

    @Mock UserRepository users;
    @Mock ProviderRepository providers;
    @Mock BookingRepository bookings;
    @Mock PaymentRepository payments;
    @Mock Clock clock;
    @InjectMocks EarningsService service;

    @BeforeEach
    void setUp() {
        User user = new User();
        user.setId("pu1");
        user.setEmail("pu1@example.com");
        Provider provider = new Provider();
        provider.setId("p1");
        provider.setUserId("pu1");
        provider.setHourlyRate(450.0);
        when(users.findByEmail("pu1@example.com")).thenReturn(Optional.of(user));
        when(providers.findByUserId("pu1")).thenReturn(Optional.of(provider));
        lenient().when(clock.instant()).thenReturn(Instant.parse("2026-12-24T06:00:00Z"));
    }

    private static Payment payment(double amount, PaymentStatus status, String confirmedAt) {
        Payment p = new Payment();
        p.setProviderId("p1");
        p.setAmount(amount);
        p.setPaymentStatus(status);
        p.setConfirmedAt(confirmedAt == null ? null : LocalDateTime.parse(confirmedAt));
        return p;
    }

    @Test
    void earningsCountOnlyConfirmedPayments() {
        when(payments.findByProviderIdOrderByCreatedAtDesc("p1")).thenReturn(List.of(
                payment(450, PaymentStatus.CONFIRMED, "2026-12-03T10:00:00"),
                payment(300, PaymentStatus.PENDING, null)));

        assertThat(service.summarize("pu1@example.com").getTotalEarnings()).isEqualTo(450.0);
    }

    @Test
    void thisMonthStartsOnTheFirst() {
        when(payments.findByProviderIdOrderByCreatedAtDesc("p1")).thenReturn(List.of(
                payment(200, PaymentStatus.CONFIRMED, "2026-11-30T10:00:00"),
                payment(450, PaymentStatus.CONFIRMED, "2026-12-03T10:00:00")));

        EarningsResponse res = service.summarize("pu1@example.com");

        assertThat(res.getTotalEarnings()).isEqualTo(650.0);
        assertThat(res.getRecentEarnings()).isEqualTo(450.0);
    }

    @Test
    void completedJobsIncludeReviewedOnes() {
        when(bookings.countByProviderIdAndStatusIn("p1", BookingStatus.COMPLETED_LIKE)).thenReturn(2L);

        EarningsResponse res = service.summarize("pu1@example.com");

        assertThat(res.getTotalCompleted()).isEqualTo(2);
        assertThat(res.getHourlyRate()).isEqualTo(450.0);
    }
}
