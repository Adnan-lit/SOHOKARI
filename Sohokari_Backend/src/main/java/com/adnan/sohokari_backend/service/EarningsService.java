package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.EarningsResponse;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.BookingStatus;
import com.adnan.sohokari_backend.model.Payment;
import com.adnan.sohokari_backend.model.PaymentStatus;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.BookingRepository;
import com.adnan.sohokari_backend.repository.PaymentRepository;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import com.adnan.sohokari_backend.util.DhakaTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EarningsService {

    private final UserRepository userRepository;
    private final ProviderRepository providerRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final Clock clock;

    /** Earnings are the payments the provider confirmed receiving; "recent" is this month, in Dhaka. */
    public EarningsResponse summarize(String providerEmail) {
        User user = userRepository.findByEmail(providerEmail)
                .orElseThrow(() -> new BadRequestException("User not found"));
        Provider provider = providerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new BadRequestException("Provider not found"));

        List<Payment> confirmed = paymentRepository.findByProviderIdOrderByCreatedAtDesc(provider.getId()).stream()
                .filter(p -> p.getPaymentStatus() == PaymentStatus.CONFIRMED && p.getAmount() != null)
                .toList();

        // confirmedAt is stored in the server's zone, so the Dhaka month start is moved into it.
        LocalDateTime monthStart = DhakaTime.now(clock).toLocalDate().withDayOfMonth(1).atStartOfDay()
                .atZone(DhakaTime.ZONE).withZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();

        EarningsResponse res = new EarningsResponse();
        res.setTotalEarnings(confirmed.stream().mapToDouble(Payment::getAmount).sum());
        res.setRecentEarnings(confirmed.stream()
                .filter(p -> p.getConfirmedAt() != null && !p.getConfirmedAt().isBefore(monthStart))
                .mapToDouble(Payment::getAmount).sum());
        res.setTotalCompleted((int) bookingRepository.countByProviderIdAndStatusIn(
                provider.getId(), BookingStatus.COMPLETED_LIKE));
        res.setHourlyRate(provider.getHourlyRate() != null ? provider.getHourlyRate() : 0.0);
        return res;
    }
}
