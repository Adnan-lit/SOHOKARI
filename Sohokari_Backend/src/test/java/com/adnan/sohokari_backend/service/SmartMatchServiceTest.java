package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.request.SmartMatchRequest;
import com.adnan.sohokari_backend.dto.response.RecommendationResponse;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.ServiceCategory;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.List;

import static com.adnan.sohokari_backend.service.LocationServiceTest.provider;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SmartMatchServiceTest {

    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock RecommendationService recommendations;
    @InjectMocks SmartMatchService service;

    private static Provider electrician(String id, VerificationStatus status) {
        Provider p = provider(id, status);
        p.setServiceCategory(ServiceCategory.ELECTRICIAN);
        p.setSkills(List.of("wiring", "fan"));
        p.setBio("House wiring and fan repair");
        return p;
    }

    @Test
    void smartMatchLeavesOutRejectedProviders() {
        when(providers.findByServiceCategory(eq(ServiceCategory.ELECTRICIAN), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(
                electrician("unverified", VerificationStatus.UNVERIFIED),
                electrician("rejected", VerificationStatus.REJECTED))));
        SmartMatchRequest req = new SmartMatchRequest();
        req.setRequirementText("I need an electrician for wiring");

        List<RecommendationResponse> matched = service.match("c1@example.com", req).getMatchedProviders();

        assertThat(matched).extracting(RecommendationResponse::getProviderId).containsExactly("unverified");
    }

    @Test
    void smartMatchMarksOnlyApprovedProvidersVerified() {
        when(providers.findByServiceCategory(eq(ServiceCategory.ELECTRICIAN), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(
                electrician("approved", VerificationStatus.APPROVED),
                electrician("unverified", VerificationStatus.UNVERIFIED))));
        SmartMatchRequest req = new SmartMatchRequest();
        req.setRequirementText("I need an electrician for wiring");

        List<RecommendationResponse> matched = service.match("c1@example.com", req).getMatchedProviders();

        assertThat(matched).extracting(RecommendationResponse::getProviderId, RecommendationResponse::getVerified)
                .containsExactlyInAnyOrder(
                        org.assertj.core.groups.Tuple.tuple("approved", true),
                        org.assertj.core.groups.Tuple.tuple("unverified", false));
    }
}
