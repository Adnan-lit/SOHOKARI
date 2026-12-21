package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.ProviderProfileResponse;
import com.adnan.sohokari_backend.exception.ResourceNotFoundException;
import com.adnan.sohokari_backend.model.PaymentMethod;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProviderServiceTest {

    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock MongoTemplate mongoTemplate;
    @InjectMocks ProviderService service;

    @Test
    void publicProfileHidesPrivateFields() {
        when(providers.findById("p1")).thenReturn(Optional.of(provider()));
        when(users.findById("u1")).thenReturn(Optional.of(user()));

        ProviderProfileResponse profile = service.getPublicProfile("p1");

        assertThat(profile.getEmail()).isNull();
        assertThat(profile.getPhone()).isNull();
        assertThat(profile.getNidImage()).isNull();
        assertThat(profile.getTradeLicenseImage()).isNull();
        assertThat(profile.getPaymentMobileNumber()).isNull();

        assertThat(profile.getName()).isEqualTo("Karim");
        assertThat(profile.getAcceptedPaymentMethods()).containsExactly(PaymentMethod.BKASH);
        assertThat(profile.getNidVerified()).isTrue();
    }

    @Test
    void unknownProviderIsNotFound() {
        when(providers.findById("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getPublicProfile("missing"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void providerWithoutAUserIsNotFound() {
        when(providers.findById("p1")).thenReturn(Optional.of(provider()));
        when(users.findById("u1")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getPublicProfile("p1"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void ownProfileKeepsPrivateFields() {
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider()));

        ProviderProfileResponse profile = service.getMyProfile("p@example.com");

        assertThat(profile.getEmail()).isEqualTo("p@example.com");
        assertThat(profile.getPaymentMobileNumber()).isEqualTo("01812345678");
    }

    private static User user() {
        User user = new User();
        user.setId("u1");
        user.setName("Karim");
        user.setEmail("p@example.com");
        user.setPhone("01712345678");
        return user;
    }

    private static Provider provider() {
        Provider provider = new Provider();
        provider.setId("p1");
        provider.setUserId("u1");
        provider.setNidImage("/uploads/nid.jpg");
        provider.setNidVerified(true);
        provider.setTradeLicenseImage("/uploads/license.jpg");
        provider.setAcceptedPaymentMethods(List.of(PaymentMethod.BKASH));
        provider.setPaymentMobileNumber("01812345678");
        return provider;
    }
}
