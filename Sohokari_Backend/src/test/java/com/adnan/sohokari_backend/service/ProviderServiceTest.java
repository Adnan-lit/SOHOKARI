package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.request.ProviderSearchRequest;
import com.adnan.sohokari_backend.dto.request.SubmitVerificationRequest;
import com.adnan.sohokari_backend.dto.request.UpdateProviderProfileRequest;
import com.adnan.sohokari_backend.dto.response.ProviderProfileResponse;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.exception.ResourceNotFoundException;
import com.adnan.sohokari_backend.model.PaymentMethod;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProviderServiceTest {

    @Mock ProviderRepository providers;
    @Mock UserRepository users;
    @Mock MongoTemplate mongoTemplate;
    @Mock FileService files;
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

        when(files.documentLink("/uploads/nid.jpg")).thenReturn("https://link/nid");
        when(files.documentLink("/uploads/license.jpg")).thenReturn("https://link/licence");

        ProviderProfileResponse profile = service.getMyProfile("p@example.com");

        assertThat(profile.getEmail()).isEqualTo("p@example.com");
        assertThat(profile.getPaymentMobileNumber()).isEqualTo("01812345678");
        assertThat(profile.getNidImage()).isEqualTo("https://link/nid");
        assertThat(profile.getTradeLicenseImage()).isEqualTo("https://link/licence");
    }

    @Test
    void ownerSeesTheVerificationNote() {
        Provider provider = provider();
        provider.setVerificationNote("NID photo is cut off");

        assertThat(service.mapToFullProfile(user(), provider).getVerificationNote()).isEqualTo("NID photo is cut off");
    }

    @Test
    void publicProfileHidesTheVerificationNote() {
        Provider provider = provider();
        provider.setVerificationNote("NID photo is cut off");
        when(providers.findById("p1")).thenReturn(Optional.of(provider));
        when(users.findById("u1")).thenReturn(Optional.of(user()));

        assertThat(service.getPublicProfile("p1").getVerificationNote()).isNull();
    }

    @Test
    void resubmittingClearsTheNote() {
        Provider provider = provider();
        provider.setVerificationNote("NID photo is cut off");
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider));
        when(files.makeDocumentsPrivate("u1", "a", "b")).thenReturn(List.of("private:pa.jpg", "private:pb.png"));

        service.submitVerification("p@example.com", verification("a", "b"));

        ArgumentCaptor<Provider> saved = ArgumentCaptor.forClass(Provider.class);
        verify(providers).save(saved.capture());
        assertThat(saved.getValue().getVerificationNote()).isNull();
    }

    @Test
    void submittingStoresPrivateReferencesAndWaitsForReview() {
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider()));
        when(files.makeDocumentsPrivate("u1", "a", "b")).thenReturn(List.of("private:pa.jpg", "private:pb.png"));

        service.submitVerification("p@example.com", verification("a", "b"));

        ArgumentCaptor<Provider> saved = ArgumentCaptor.forClass(Provider.class);
        verify(providers).save(saved.capture());
        assertThat(saved.getValue().getNidImage()).isEqualTo("private:pa.jpg");
        assertThat(saved.getValue().getTradeLicenseImage()).isEqualTo("private:pb.png");
        assertThat(saved.getValue().getVerificationStatus()).isEqualTo(VerificationStatus.PENDING_REVIEW);
    }

    @Test
    void aSkippedLicenceIsFineAndOnlyTheNidMoves() {
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(files.makeDocumentsPrivate("u1", "a")).thenReturn(List.of("private:pa.jpg"));

        // The mobile app labels the licence optional and sends "" when the provider skips it
        for (String skipped : Arrays.asList("", "  ", null)) {
            Provider provider = provider();
            when(providers.findByUserId("u1")).thenReturn(Optional.of(provider));

            service.submitVerification("p@example.com", verification("a", skipped));

            assertThat(provider.getNidImage()).as("licence %s", skipped).isEqualTo("private:pa.jpg");
            assertThat(provider.getTradeLicenseImage()).as("licence %s", skipped).isNull();
            assertThat(provider.getVerificationStatus()).isEqualTo(VerificationStatus.PENDING_REVIEW);
        }
    }

    @Test
    void refusedDocumentsLeaveTheProviderUnchanged() {
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider()));
        when(files.makeDocumentsPrivate("u1", "a", "theirs"))
                .thenThrow(new BadRequestException(FileService.UPLOAD_FIRST));

        assertThatThrownBy(() -> service.submitVerification("p@example.com", verification("a", "theirs")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_FIRST);
        verify(providers, never()).save(any());
    }

    @Test
    void searchSendsTheKeywordAsLiteralText() {
        ProviderSearchRequest req = new ProviderSearchRequest();
        req.setKeyword(" (urgent) ");

        service.searchProviders(req);

        ArgumentCaptor<Query> query = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).find(query.capture(), eq(Provider.class));
        List<Document> either = query.getValue().getQueryObject().getList("$or", Document.class);
        assertThat(either).hasSize(2);
        assertThat(either.get(0).get("bio", Pattern.class).matcher("Fix (Urgent) jobs").find()).isTrue();
        assertThat(either.get(1).get("skills", Pattern.class).matcher("urgent wiring").find()).isFalse();
    }

    @Test
    void searchLeavesOutRejectedProviders() {
        service.searchProviders(new ProviderSearchRequest());

        ArgumentCaptor<Query> query = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).find(query.capture(), eq(Provider.class));
        Document verification = query.getValue().getQueryObject().get("verificationStatus", Document.class);
        assertThat(verification.get("$ne")).isEqualTo(VerificationStatus.REJECTED);
    }

    @Test
    void summaryMarksOnlyApprovedProvidersVerified() {
        Provider provider = provider();
        for (VerificationStatus status : VerificationStatus.values()) {
            provider.setVerificationStatus(status);
            assertThat(service.mapToSummary(provider, "Karim", null, null).getVerified())
                    .as(status.name()).isEqualTo(status == VerificationStatus.APPROVED);
        }
        provider.setVerificationStatus(null);
        assertThat(service.mapToSummary(provider, "Karim", null, null).getVerified()).isFalse();
    }

    @Test
    void regexCharactersAreLiteral() {
        assertThat(ProviderService.keywordPattern("(").matcher("fix (urgent)").find()).isTrue();
    }

    @Test
    void dotIsNotAWildcard() {
        assertThat(ProviderService.keywordPattern("a.c").matcher("abc").find()).isFalse();
    }

    @Test
    void matchIgnoresCase() {
        assertThat(ProviderService.keywordPattern("ELEC").matcher("electric work").find()).isTrue();
    }

    @Test
    void bengaliKeywordMatches() {
        assertThat(ProviderService.keywordPattern("ইলেকট্রিশিয়ান").matcher("দক্ষ ইলেকট্রিশিয়ান").find()).isTrue();
    }

    @Test
    void blankKeywordAddsNoFilter() {
        assertThat(ProviderService.keywordPattern("   ")).isNull();
        assertThat(ProviderService.keywordPattern(null)).isNull();
    }

    @Test
    void portfolioIsCappedAtSix() {
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider()));

        assertThatThrownBy(() -> service.updateProfile("p@example.com",
                portfolio("u/1.jpg", "u/2.jpg", "u/3.jpg", "u/4.jpg", "u/5.jpg", "u/6.jpg", "u/7.jpg")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(ProviderService.PORTFOLIO_FULL);
        verify(providers, never()).save(any());
    }

    @Test
    void portfolioTakesOnlyThisAppsUploads() {
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider()));
        when(files.isPublicUploadOf("u1", "https://elsewhere.example/cat.jpg")).thenReturn(false);

        assertThatThrownBy(() -> service.updateProfile("p@example.com", portfolio("https://elsewhere.example/cat.jpg")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(ProviderService.PORTFOLIO_UPLOAD_FIRST);
        verify(providers, never()).save(any());
    }

    @Test
    void ownUploadsAreAddedOnceEach() {
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider()));
        when(files.isPublicUploadOf("u1", "https://cdn/a.jpg")).thenReturn(true);
        when(files.isPublicUploadOf("u1", "https://cdn/b.jpg")).thenReturn(true);

        ProviderProfileResponse saved = service.updateProfile("p@example.com",
                portfolio("https://cdn/a.jpg", "https://cdn/b.jpg", "https://cdn/a.jpg"));

        assertThat(saved.getPortfolio()).containsExactly("https://cdn/a.jpg", "https://cdn/b.jpg");
    }

    @Test
    void picturesSavedBeforeTheLimitStay() {
        // The mobile app sends the whole portfolio on every save, and older pictures have no upload record.
        Provider provider = provider();
        provider.setPortfolio(List.of("/uploads/1.jpg", "/uploads/2.jpg", "/uploads/3.jpg", "/uploads/4.jpg",
                "/uploads/5.jpg", "/uploads/6.jpg", "/uploads/7.jpg", "/uploads/8.jpg"));
        when(users.findByEmail("p@example.com")).thenReturn(Optional.of(user()));
        when(providers.findByUserId("u1")).thenReturn(Optional.of(provider));

        ProviderProfileResponse saved = service.updateProfile("p@example.com", portfolio("/uploads/1.jpg", "/uploads/2.jpg",
                "/uploads/3.jpg", "/uploads/4.jpg", "/uploads/5.jpg", "/uploads/6.jpg", "/uploads/7.jpg"));

        assertThat(saved.getPortfolio()).hasSize(7);
        verify(files, never()).isPublicUploadOf(any(), any());
    }

    private static UpdateProviderProfileRequest portfolio(String... links) {
        UpdateProviderProfileRequest req = new UpdateProviderProfileRequest();
        req.setPortfolio(Arrays.asList(links));
        return req;
    }

    private static User user() {
        User user = new User();
        user.setId("u1");
        user.setName("Karim");
        user.setEmail("p@example.com");
        user.setPhone("01712345678");
        return user;
    }

    private static SubmitVerificationRequest verification(String nid, String licence) {
        SubmitVerificationRequest req = new SubmitVerificationRequest();
        req.setNidImage(nid);
        req.setTradeLicenseImage(licence);
        return req;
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
