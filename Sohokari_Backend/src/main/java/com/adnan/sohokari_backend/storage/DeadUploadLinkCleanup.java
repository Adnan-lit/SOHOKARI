package com.adnan.sohokari_backend.storage;

import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Before Cloudinary, uploads were saved on the server's disk, which Render wipes on every redeploy and sleep,
 * so every "/uploads/…" link saved so far points at nothing. With Cloudinary on, this clears them at startup:
 * profile photos and document links become empty and dead portfolio images are dropped. Providers waiting
 * for review whose documents are gone go back to UNVERIFIED, so they can submit again; approved providers
 * stay approved. Safe to repeat: once cleared, there is nothing left to match.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DeadUploadLinkCleanup implements ApplicationRunner {

    // "/uploads/…", with or without the server's address in front
    static final Pattern DEAD_LINK = Pattern.compile("^(https?://[^/]+)?/uploads/");

    record Result(int photos, int portfolioImages, int documents, int sentBack) {
        boolean changedAnything() {
            return photos + portfolioImages + documents + sentBack > 0;
        }
    }

    private final FileStorage storage;
    private final UserRepository users;
    private final ProviderRepository providers;

    @Override
    public void run(ApplicationArguments args) {
        if (storage instanceof LocalFileStorage) {
            return; // The files behind /uploads/ links are on this computer, and still there
        }
        Result result = clear();
        if (result.changedAnything()) {
            log.info("Cleared dead upload links: profile photos {}, portfolio images {}, documents {}; "
                            + "providers sent back to UNVERIFIED {}",
                    result.photos(), result.portfolioImages(), result.documents(), result.sentBack());
        }
    }

    Result clear() {
        int photos = 0;
        for (User user : users.findByProfilePhotoRegex(DEAD_LINK.pattern())) {
            if (isDead(user.getProfilePhoto())) {
                user.setProfilePhoto(null);
                users.save(user);
                photos++;
            }
        }
        int portfolioImages = 0;
        int documents = 0;
        int sentBack = 0;
        for (Provider provider : providers.findWithLinksMatching(DEAD_LINK.pattern())) {
            int dropped = dropDeadPortfolioImages(provider);
            int cleared = 0;
            if (isDead(provider.getNidImage())) {
                provider.setNidImage(null);
                cleared++;
            }
            if (isDead(provider.getTradeLicenseImage())) {
                provider.setTradeLicenseImage(null);
                cleared++;
            }
            if (cleared > 0 && provider.getVerificationStatus() == VerificationStatus.PENDING_REVIEW) {
                provider.setVerificationStatus(VerificationStatus.UNVERIFIED);
                sentBack++;
            }
            if (dropped + cleared > 0) {
                providers.save(provider);
                portfolioImages += dropped;
                documents += cleared;
            }
        }
        return new Result(photos, portfolioImages, documents, sentBack);
    }

    private static int dropDeadPortfolioImages(Provider provider) {
        List<String> portfolio = provider.getPortfolio();
        if (portfolio == null) {
            return 0;
        }
        List<String> live = new ArrayList<>(portfolio.stream().filter(link -> !isDead(link)).toList());
        if (live.size() < portfolio.size()) {
            provider.setPortfolio(live);
        }
        return portfolio.size() - live.size();
    }

    private static boolean isDead(String link) {
        return link != null && DEAD_LINK.matcher(link).find();
    }
}
