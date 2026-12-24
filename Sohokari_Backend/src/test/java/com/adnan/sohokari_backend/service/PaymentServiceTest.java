package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.request.CreatePaymentRequest;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.Booking;
import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Payment;
import com.adnan.sohokari_backend.model.PaymentMethod;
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
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock PaymentRepository payments;
    @Mock BookingRepository bookings;
    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock FcmService fcm;
    @InjectMocks PaymentService service;

    private final Booking booking = new Booking();

    @BeforeEach
    void setUp() {
        User customer = new User();
        customer.setId("c1");
        customer.setEmail("c1@example.com");
        customer.setName("Customer One");
        booking.setId("b1");
        booking.setCustomerId("c1");
        booking.setProviderId("p1");
        booking.setProviderUserId("pu1");
        Provider provider = new Provider();
        provider.setId("p1");
        provider.setUserId("pu1");

        lenient().when(users.findByEmail("c1@example.com")).thenReturn(Optional.of(customer));
        lenient().when(bookings.findById("b1")).thenReturn(Optional.of(booking));
        lenient().when(providers.findById("p1")).thenReturn(Optional.of(provider));
    }

    private static CreatePaymentRequest cash(double amount) {
        CreatePaymentRequest req = new CreatePaymentRequest();
        req.setBookingId("b1");
        req.setAmount(amount);
        req.setPaymentMethod(PaymentMethod.CASH);
        return req;
    }

    @Test
    void paymentCanBeCreatedForAReviewedBooking() {
        booking.setStatus(BookingStatus.REVIEWED);

        service.createPayment("c1@example.com", cash(450));

        ArgumentCaptor<Payment> saved = ArgumentCaptor.forClass(Payment.class);
        verify(payments).save(saved.capture());
        assertThat(saved.getValue().getPaymentStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(saved.getValue().getAmount()).isEqualTo(450.0);
    }

    @Test
    void paymentIsStillRefusedForAnAcceptedBooking() {
        booking.setStatus(BookingStatus.ACCEPTED);

        assertThatThrownBy(() -> service.createPayment("c1@example.com", cash(450)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Payment can only be created for completed bookings");
        verify(payments, never()).save(any());
    }
}
