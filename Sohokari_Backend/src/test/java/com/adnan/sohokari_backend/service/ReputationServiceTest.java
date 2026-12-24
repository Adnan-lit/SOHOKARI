package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.ReputationResponse;
import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Provider;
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
class ReputationServiceTest {

    @Mock ProviderRepository providers;
    @Mock ReviewRepository reviews;
    @Mock BookingRepository bookings;
    @Mock UserRepository users;
    @InjectMocks ReputationService service;

    @Test
    void reputationCountsReviewedAsCompleted() {
        Provider provider = new Provider();
        provider.setId("p1");
        provider.setAverageRating(4.0);
        when(providers.findById("p1")).thenReturn(Optional.of(provider));
        when(bookings.countByProviderIdAndStatusIn("p1", BookingStatus.COMPLETED_LIKE)).thenReturn(4L);

        ReputationResponse res = service.getReputation("p1");

        assertThat(res.getTotalCompleted()).isEqualTo(4L);
        assertThat(res.getCompletionRate()).isEqualTo(100.0);
    }
}
