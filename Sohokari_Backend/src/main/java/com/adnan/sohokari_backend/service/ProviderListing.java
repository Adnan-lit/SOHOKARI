package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.VerificationStatus;
import org.springframework.data.mongodb.core.query.Criteria;

/**
 * Who customers can find and book: every provider except those whose verification was rejected.
 * Unverified and pending providers stay listed, and so do older documents with no status at all.
 */
public final class ProviderListing {

    private ProviderListing() {
    }

    public static boolean isListed(Provider provider) {
        return provider.getVerificationStatus() != VerificationStatus.REJECTED;
    }

    /** The same rule as a query filter. $ne also matches documents without the field. */
    public static Criteria listed() {
        return Criteria.where("verificationStatus").ne(VerificationStatus.REJECTED);
    }
}
