package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.ProviderSummaryResponse;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.geo.Distance;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LocationServiceTest {

    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock ProviderService providerService;
    @InjectMocks LocationService service;

    @BeforeEach
    void setUp() {
        lenient().when(providerService.mapToSummary(any(), any(), any(), any())).thenAnswer(call -> {
            ProviderSummaryResponse res = new ProviderSummaryResponse();
            res.setProviderId(((Provider) call.getArgument(0)).getId());
            return res;
        });
    }

    static Provider provider(String id, VerificationStatus status) {
        Provider p = new Provider();
        p.setId(id);
        p.setUserId("user-" + id);
        p.setIsAvailable(true);
        p.setVerificationStatus(status);
        p.setLocation(new GeoJsonPoint(90.41, 23.81));
        return p;
    }

    private List<String> nearbyIds() {
        return service.findNearby(23.8, 90.4, 10.0, null).stream().map(ProviderSummaryResponse::getProviderId).toList();
    }

    @Test
    void nearbyLeavesOutRejectedProviders() {
        when(providers.findByLocationNear(any(GeoJsonPoint.class), any(Distance.class))).thenReturn(List.of(
                provider("unverified", VerificationStatus.UNVERIFIED),
                provider("rejected", VerificationStatus.REJECTED),
                provider("pending", VerificationStatus.PENDING_REVIEW),
                provider("approved", VerificationStatus.APPROVED)));

        assertThat(nearbyIds()).containsExactly("unverified", "pending", "approved");
    }

    @Test
    void providerWithNoStatusIsStillListed() {
        when(providers.findByLocationNear(any(GeoJsonPoint.class), any(Distance.class)))
                .thenReturn(List.of(provider("old", null)));

        assertThat(nearbyIds()).containsExactly("old");
    }
}
