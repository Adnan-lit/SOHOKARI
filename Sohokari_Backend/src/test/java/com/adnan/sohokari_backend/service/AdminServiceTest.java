package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.model.Notification;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.model.VerificationStatus;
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
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock ProviderService providerService;
    @Mock FcmService fcm;
    @InjectMocks AdminService service;

    private final Provider provider = new Provider();

    @BeforeEach
    void setUp() {
        provider.setId("p1");
        provider.setUserId("pu1");
        provider.setVerificationStatus(VerificationStatus.PENDING_REVIEW);
        provider.setVerificationNote("Photo is blurry");
        User user = new User();
        user.setId("pu1");
        when(providers.findById("p1")).thenReturn(Optional.of(provider));
        when(users.findById("pu1")).thenReturn(Optional.of(user));
    }

    private Provider saved() {
        ArgumentCaptor<Provider> captor = ArgumentCaptor.forClass(Provider.class);
        verify(providers).save(captor.capture());
        return captor.getValue();
    }

    @Test
    void approvingNotifiesTheProviderAndClearsTheNote() {
        service.verifyProvider("p1", true, null);

        assertThat(saved().getVerificationStatus()).isEqualTo(VerificationStatus.APPROVED);
        assertThat(saved().getVerificationNote()).isNull();
        verify(fcm).sendNotification(eq("pu1"), anyString(), anyString(),
                eq(Notification.NotificationType.VERIFICATION_APPROVED), eq("p1"));
    }

    @Test
    void rejectingKeepsTheReasonAndNotifies() {
        service.verifyProvider("p1", false, "  NID photo is cut off  ");

        assertThat(saved().getVerificationStatus()).isEqualTo(VerificationStatus.REJECTED);
        assertThat(saved().getVerificationNote()).isEqualTo("NID photo is cut off");
        verify(fcm).sendNotification(eq("pu1"), anyString(), eq("NID photo is cut off"),
                eq(Notification.NotificationType.VERIFICATION_REJECTED), eq("p1"));
    }

    @Test
    void blankReasonMeansNoReason() {
        service.verifyProvider("p1", false, "   ");

        assertThat(saved().getVerificationNote()).isNull();
        verify(fcm).sendNotification(eq("pu1"), anyString(), eq("Please check your documents and send them again."),
                eq(Notification.NotificationType.VERIFICATION_REJECTED), eq("p1"));
    }
}
