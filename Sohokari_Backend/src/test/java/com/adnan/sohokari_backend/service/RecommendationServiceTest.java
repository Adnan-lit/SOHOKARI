package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.RecommendationResponse;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserPreferenceRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.geo.Distance;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;

import java.util.List;
import java.util.Optional;

import static com.adnan.sohokari_backend.service.LocationServiceTest.provider;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecommendationServiceTest {

    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock UserPreferenceRepository preferences;
    @InjectMocks RecommendationService service;

    @Test
    void recommendationsLeaveOutRejectedProviders() {
        User customer = new User();
        customer.setId("c1");
        customer.setEmail("c1@example.com");
        when(users.findByEmail("c1@example.com")).thenReturn(Optional.of(customer));
        when(providers.findByLocationNear(any(GeoJsonPoint.class), any(Distance.class))).thenReturn(List.of(
                provider("unverified", VerificationStatus.UNVERIFIED),
                provider("rejected", VerificationStatus.REJECTED),
                provider("old", null)));

        List<RecommendationResponse> found = service.recommend("c1@example.com", 23.8, 90.4, null, 10);

        assertThat(found).extracting(RecommendationResponse::getProviderId).containsExactlyInAnyOrder("unverified", "old");
    }

    @Test
    void recommendationsMarkOnlyApprovedProvidersVerified() {
        User customer = new User();
        customer.setId("c1");
        customer.setEmail("c1@example.com");
        when(users.findByEmail("c1@example.com")).thenReturn(Optional.of(customer));
        when(providers.findByLocationNear(any(GeoJsonPoint.class), any(Distance.class))).thenReturn(List.of(
                provider("approved", VerificationStatus.APPROVED),
                provider("pending", VerificationStatus.PENDING_REVIEW),
                provider("old", null)));

        List<RecommendationResponse> found = service.recommend("c1@example.com", 23.8, 90.4, null, 10);

        assertThat(found).extracting(RecommendationResponse::getProviderId, RecommendationResponse::getVerified)
                .containsExactlyInAnyOrder(
                        org.assertj.core.groups.Tuple.tuple("approved", true),
                        org.assertj.core.groups.Tuple.tuple("pending", false),
                        org.assertj.core.groups.Tuple.tuple("old", false));
    }
}
