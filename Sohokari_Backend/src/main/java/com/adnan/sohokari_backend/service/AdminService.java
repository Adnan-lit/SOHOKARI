package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.exception.BadRequestException;

import com.adnan.sohokari_backend.dto.response.ProviderProfileResponse;
import com.adnan.sohokari_backend.model.Notification;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import com.adnan.sohokari_backend.util.SanitizeUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;
    private final ProviderService providerService;
    private final FcmService fcmService;

    public List<ProviderProfileResponse> getPendingVerifications() {
        List<Provider> pendingProviders = providerRepository.findByVerificationStatus(VerificationStatus.PENDING_REVIEW);
        return pendingProviders.stream().map(provider -> {
            User user = userRepository.findById(provider.getUserId())
                    .orElseThrow(() -> new BadRequestException("User not found"));
            return providerService.mapToFullProfile(user, provider);
        }).collect(Collectors.toList());
    }

    /** Approves or rejects a provider's documents and tells them; a rejection may carry a reason they see. */
    public ProviderProfileResponse verifyProvider(String providerId, boolean approve, String reason) {
        Provider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new BadRequestException("Provider not found"));

        String note = approve ? null : SanitizeUtil.sanitize(reason, 300);
        if (note != null && note.isBlank()) {
            note = null;
        }

        if (approve) {
            provider.setVerificationStatus(VerificationStatus.APPROVED);
            provider.setNidVerified(true);
            if (provider.getTradeLicenseImage() != null) {
                provider.setTradeLicenseVerified(true);
            }
        } else {
            provider.setVerificationStatus(VerificationStatus.REJECTED);
            provider.setNidVerified(false);
            provider.setTradeLicenseVerified(false);
        }

        provider.setVerificationNote(note);
        providerRepository.save(provider);

        if (approve) {
            fcmService.sendNotification(provider.getUserId(), "You're verified ✅",
                    "Customers now see a Verified badge on your profile.",
                    Notification.NotificationType.VERIFICATION_APPROVED, provider.getId());
        } else {
            fcmService.sendNotification(provider.getUserId(), "Verification not approved",
                    note != null ? note : "Please check your documents and send them again.",
                    Notification.NotificationType.VERIFICATION_REJECTED, provider.getId());
        }

        User user = userRepository.findById(provider.getUserId())
                .orElseThrow(() -> new BadRequestException("User not found"));
        return providerService.mapToFullProfile(user, provider);
    }
}
