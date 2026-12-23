package com.adnan.sohokari_backend.storage;

import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DeadUploadLinkCleanupTest {

    static final String PATTERN = DeadUploadLinkCleanup.DEAD_LINK.pattern();
    static final String DEAD = "https://sohokari-backend.onrender.com/uploads/a.jpg";
    static final String LIVE = "https://res.cloudinary.com/demo/image/upload/v1/sohokari/files/c.jpg";

    @Mock UserRepository users;
    @Mock ProviderRepository providers;

    @Test
    void clearsDeadProfilePhotos() {
        User withHost = user(DEAD);
        User withoutHost = user("/uploads/b.jpg");
        User live = user(LIVE);
        when(users.findByProfilePhotoRegex(PATTERN)).thenReturn(List.of(withHost, withoutHost, live));

        DeadUploadLinkCleanup.Result result = cloudinaryMode().clear();

        assertThat(result.photos()).isEqualTo(2);
        assertThat(withHost.getProfilePhoto()).isNull();
        assertThat(withoutHost.getProfilePhoto()).isNull();
        assertThat(live.getProfilePhoto()).isEqualTo(LIVE);
        verify(users).save(withHost);
        verify(users).save(withoutHost);
        verify(users, never()).save(live);
    }

    @Test
    void dropsDeadPortfolioImagesAndKeepsLiveOnes() {
        Provider provider = provider(VerificationStatus.APPROVED);
        provider.setPortfolio(new ArrayList<>(List.of(DEAD, LIVE)));
        when(providers.findWithLinksMatching(PATTERN)).thenReturn(List.of(provider));

        DeadUploadLinkCleanup.Result result = cloudinaryMode().clear();

        assertThat(provider.getPortfolio()).containsExactly(LIVE);
        assertThat(result.portfolioImages()).isEqualTo(1);
        verify(providers).save(provider);
    }

    @Test
    void clearsDeadDocumentsAndSendsWaitingProvidersBackToUnverified() {
        Provider waiting = provider(VerificationStatus.PENDING_REVIEW);
        waiting.setNidImage(DEAD);
        waiting.setTradeLicenseImage("/uploads/licence.jpg");
        Provider moved = provider(VerificationStatus.PENDING_REVIEW);
        moved.setNidImage("private:p.jpg");
        moved.setTradeLicenseImage("private:q.png");
        when(providers.findWithLinksMatching(PATTERN)).thenReturn(List.of(waiting, moved));

        DeadUploadLinkCleanup.Result result = cloudinaryMode().clear();

        assertThat(waiting.getNidImage()).isNull();
        assertThat(waiting.getTradeLicenseImage()).isNull();
        assertThat(waiting.getVerificationStatus()).isEqualTo(VerificationStatus.UNVERIFIED);
        assertThat(result.documents()).isEqualTo(2);
        assertThat(result.sentBack()).isEqualTo(1);
        verify(providers).save(waiting);
        verify(providers, never()).save(moved);
    }

    @Test
    void verifiedProvidersStayVerified() {
        Provider verified = provider(VerificationStatus.APPROVED);
        verified.setNidImage(DEAD);
        verified.setTradeLicenseImage(DEAD);
        when(providers.findWithLinksMatching(PATTERN)).thenReturn(List.of(verified));

        DeadUploadLinkCleanup.Result result = cloudinaryMode().clear();

        assertThat(verified.getNidImage()).isNull();
        assertThat(verified.getTradeLicenseImage()).isNull();
        assertThat(verified.getVerificationStatus()).isEqualTo(VerificationStatus.APPROVED);
        assertThat(result.sentBack()).isZero();
    }

    @Test
    void secondRunChangesNothing() {
        User user = user(DEAD);
        Provider provider = provider(VerificationStatus.PENDING_REVIEW);
        provider.setNidImage(DEAD);
        provider.setPortfolio(new ArrayList<>(List.of(DEAD)));
        when(users.findByProfilePhotoRegex(PATTERN)).thenReturn(List.of(user));
        when(providers.findWithLinksMatching(PATTERN)).thenReturn(List.of(provider));
        DeadUploadLinkCleanup cleanup = cloudinaryMode();

        cleanup.clear();
        DeadUploadLinkCleanup.Result again = cleanup.clear();

        assertThat(again).isEqualTo(new DeadUploadLinkCleanup.Result(0, 0, 0, 0));
        verify(users, times(1)).save(user);
        verify(providers, times(1)).save(provider);
    }

    @Test
    void localModeLeavesEverythingAlone() {
        new DeadUploadLinkCleanup(mock(LocalFileStorage.class), users, providers).run(null);

        verifyNoInteractions(users, providers);
    }

    private DeadUploadLinkCleanup cloudinaryMode() {
        return new DeadUploadLinkCleanup(mock(CloudinaryFileStorage.class), users, providers);
    }

    private static User user(String photo) {
        User user = new User();
        user.setProfilePhoto(photo);
        return user;
    }

    private static Provider provider(VerificationStatus status) {
        Provider provider = new Provider();
        provider.setVerificationStatus(status);
        return provider;
    }
}
