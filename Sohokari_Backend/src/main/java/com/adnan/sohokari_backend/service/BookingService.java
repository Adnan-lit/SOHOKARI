package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.exception.BadRequestException;

import com.adnan.sohokari_backend.dto.request.CancelBookingRequest;
import com.adnan.sohokari_backend.dto.request.CreateBookingRequest;
import com.adnan.sohokari_backend.dto.response.BookingResponse;
import com.adnan.sohokari_backend.model.*;
import com.adnan.sohokari_backend.repository.*;
import com.adnan.sohokari_backend.util.DhakaTime;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;
    private final FcmService fcmService;
    private final RecommendationService recommendationService;
    private final AuditService auditService;
    private final Clock clock;

    private static final DateTimeFormatter START_FROM = DateTimeFormatter.ofPattern("HH:mm 'on' d MMM", Locale.ENGLISH);

    // ── Create booking ────────────────────────────────────────────────────

    public BookingResponse createBooking(String customerEmail,
                                         CreateBookingRequest req) {

        // Get customer
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new BadRequestException("Customer not found"));

        // Get provider
        Provider provider = providerRepository.findById(req.getProviderId())
                .orElseThrow(() -> new BadRequestException("Provider not found"));

        // Check provider availability flag
        if (!Boolean.TRUE.equals(provider.getIsAvailable())) {
            throw new BadRequestException("Provider is currently not available");
        }
        if (!ProviderListing.isListed(provider)) {
            throw new BadRequestException("This provider can't take bookings until their verification is approved");
        }

        // Ensure scheduled date+time is not in the past
        LocalDateTime scheduledAt = LocalDateTime.of(
                req.getScheduledDate(), req.getScheduledTime());
        if (scheduledAt.isBefore(DhakaTime.now(clock))) {
            throw new BadRequestException("Scheduled date/time must be in the future");
        }

        // ── Double booking check ──────────────────────────────────────────
        bookingRepository.findConflictingBooking(
                req.getProviderId(),
                req.getScheduledDate(),
                req.getScheduledTime()
        ).ifPresent(b -> {
            throw new BadRequestException(
                    "Provider already has a booking at this date and time");
        });

        // Build booking
        Booking booking = new Booking();
        booking.setCustomerId(customer.getId());
        booking.setProviderId(provider.getId());
        booking.setProviderUserId(provider.getUserId());
        booking.setServiceCategory(req.getServiceCategory());
        booking.setScheduledDate(req.getScheduledDate());
        booking.setScheduledTime(req.getScheduledTime());
        booking.setNotes(req.getNotes());
        booking.setAddress(req.getAddress());
        booking.setIsUrgent(req.getIsUrgent() != null ? req.getIsUrgent() : false);
        booking.setStatus(BookingStatus.REQUESTED);

        bookingRepository.save(booking);

        recommendationService.recordBooking(
                customer.getId(),
                provider.getId(),
                req.getServiceCategory()
        );

        fcmService.sendNotification(
                provider.getUserId(),
                "New booking request",
                customer.getName() + " requested " + req.getServiceCategory().name(),
                Notification.NotificationType.BOOKING_REQUESTED,
                booking.getId()
        );

        return mapToResponse(booking, customer, provider);
    }

    // ── Provider actions ──────────────────────────────────────────────────

    public BookingResponse acceptBooking(String providerEmail, String bookingId) {
        Booking booking = getBookingForProvider(providerEmail, bookingId);
        User providerUser = userRepository.findByEmail(providerEmail).orElse(null);

        if (booking.getStatus() != BookingStatus.REQUESTED) {
            throw new BadRequestException("Only REQUESTED bookings can be accepted");
        }

        booking.setStatus(BookingStatus.ACCEPTED);
        booking.setRespondedAt(LocalDateTime.now());
        booking.setUpdatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        auditService.log("BOOKING_ACCEPTED",
                providerUser != null ? providerUser.getId() : null, providerEmail,
                "Booking", bookingId, "Provider accepted booking");

        Provider provider = providerRepository.findById(booking.getProviderId()).orElse(null);
        if (providerUser == null && provider != null) {
            providerUser = userRepository.findById(provider.getUserId()).orElse(null);
        }
        fcmService.sendNotification(
                booking.getCustomerId(),
                "Booking accepted! 🎉",
                (providerUser != null ? providerUser.getName() : "Provider")
                        + " accepted your booking",
                Notification.NotificationType.BOOKING_ACCEPTED,
                booking.getId()
        );

        return buildResponse(booking);
    }

    public BookingResponse rejectBooking(String providerEmail, String bookingId,
                                         String reason) {
        Booking booking = getBookingForProvider(providerEmail, bookingId);

        if (booking.getStatus() != BookingStatus.REQUESTED) {
            throw new BadRequestException("Only REQUESTED bookings can be rejected");
        }

        booking.setStatus(BookingStatus.REJECTED);
        booking.setRejectionReason(reason);
        booking.setRespondedAt(LocalDateTime.now());
        booking.setUpdatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        fcmService.sendNotification(
                booking.getCustomerId(),
                "Booking rejected",
                "Your booking was rejected" + (reason != null ? ": " + reason : ""),
                Notification.NotificationType.BOOKING_REJECTED,
                booking.getId()
        );

        return buildResponse(booking);
    }

    public BookingResponse startService(String providerEmail, String bookingId) {
        Booking booking = getBookingForProvider(providerEmail, bookingId);

        if (booking.getStatus() != BookingStatus.ACCEPTED) {
            throw new BadRequestException("Only ACCEPTED bookings can be started");
        }

        // A job can start from one hour before its booked time, in Dhaka time.
        if (booking.getScheduledDate() != null && booking.getScheduledTime() != null) {
            LocalDateTime earliest = LocalDateTime.of(booking.getScheduledDate(), booking.getScheduledTime())
                    .minusHours(1);
            if (DhakaTime.now(clock).isBefore(earliest)) {
                throw new BadRequestException("You can start this job from " + earliest.format(START_FROM)
                        + ", one hour before its booked time.");
            }
        }

        booking.setStatus(BookingStatus.IN_PROGRESS);
        booking.setStartedAt(LocalDateTime.now());
        booking.setUpdatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        BookingResponse res = buildResponse(booking);
        fcmService.sendNotification(
                booking.getCustomerId(),
                "Service started 🛠️",
                res.getProviderName() + " has started your service.",
                Notification.NotificationType.BOOKING_STARTED,
                booking.getId()
        );
        return res;
    }

    public BookingResponse completeService(String providerEmail, String bookingId) {
        Booking booking = getBookingForProvider(providerEmail, bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new BadRequestException("Only IN_PROGRESS bookings can be completed");
        }

        booking.setStatus(BookingStatus.COMPLETED);
        booking.setCompletedAt(LocalDateTime.now());
        booking.setUpdatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        auditService.log("SERVICE_COMPLETED",
                booking.getProviderUserId(), providerEmail,
                "Booking", bookingId, "Service completed");

        // Update provider stats
        Provider provider = providerRepository.findById(booking.getProviderId())
                .orElseThrow(() -> new BadRequestException("Provider not found"));
        provider.setTotalCompletedBookings(
                provider.getTotalCompletedBookings() + 1);
        providerRepository.save(provider);

        fcmService.sendNotification(
                booking.getCustomerId(),
                "Service completed ✅",
                "Please rate your experience",
                Notification.NotificationType.BOOKING_COMPLETED,
                booking.getId()
        );

        return buildResponse(booking);
    }

    // ── Customer cancel ───────────────────────────────────────────────────

    public BookingResponse cancelBooking(String customerEmail, String bookingId,
                                         CancelBookingRequest req) {
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new BadRequestException("Customer not found"));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BadRequestException("Booking not found"));

        if (!booking.getCustomerId().equals(customer.getId())) {
            throw new BadRequestException("Not authorized to cancel this booking");
        }

        if (booking.getStatus().isCompletedLike()
                || booking.getStatus() == BookingStatus.CANCELLED
                || booking.getStatus() == BookingStatus.REJECTED) {
            throw new BadRequestException("Cannot cancel a " + booking.getStatus() + " booking");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancellationReason(req != null ? req.getReason() : null);
        booking.setUpdatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        return buildResponse(booking);
    }

    // ── Get booking ───────────────────────────────────────────────────────

    public BookingResponse getBooking(String userEmail, String bookingId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BadRequestException("User not found"));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BadRequestException("Booking not found"));

        // Only customer or provider of this booking can view it
        boolean isCustomer = booking.getCustomerId().equals(user.getId());
        boolean isProvider = booking.getProviderUserId().equals(user.getId());

        if (!isCustomer && !isProvider) {
            throw new BadRequestException("Not authorized to view this booking");
        }

        return buildResponse(booking);
    }

    // ── History ───────────────────────────────────────────────────────────

    public Page<BookingResponse> getMyBookings(String userEmail,
                                               BookingStatus status,
                                               int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BadRequestException("User not found"));

        Pageable pageable = PageRequest.of(page, size);

        Page<Booking> bookings;

        if (user.getRole() == Role.CUSTOMER) {
            bookings = status != null
                    ? bookingRepository.findByCustomerIdAndStatusOrderByCreatedAtDesc(
                    user.getId(), status, pageable)
                    : bookingRepository.findByCustomerIdOrderByCreatedAtDesc(
                    user.getId(), pageable);
        } else {
            // PROVIDER — find by provider profile id
            Provider provider = providerRepository.findByUserId(user.getId())
                    .orElseThrow(() -> new BadRequestException("Provider profile not found"));

            bookings = status != null
                    ? bookingRepository.findByProviderIdAndStatusOrderByCreatedAtDesc(
                    provider.getId(), status, pageable)
                    : bookingRepository.findByProviderIdOrderByCreatedAtDesc(
                    provider.getId(), pageable);
        }

        return bookings.map(this::buildResponse);
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private Booking getBookingForProvider(String providerEmail, String bookingId) {
        User user = userRepository.findByEmail(providerEmail)
                .orElseThrow(() -> new BadRequestException("User not found"));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BadRequestException("Booking not found"));

        if (!booking.getProviderUserId().equals(user.getId())) {
            throw new BadRequestException("Not authorized to manage this booking");
        }
        return booking;
    }

    private BookingResponse buildResponse(Booking booking) {
        User customer = userRepository.findById(booking.getCustomerId()).orElse(null);
        Provider provider = providerRepository.findById(booking.getProviderId())
                .orElse(null);
        User providerUser = provider != null
                ? userRepository.findById(provider.getUserId()).orElse(null) : null;
        return mapToResponse(booking, customer, provider, providerUser);
    }

    private BookingResponse mapToResponse(Booking booking, User customer,
                                          Provider provider) {
        User providerUser = provider != null
                ? userRepository.findById(provider.getUserId()).orElse(null) : null;
        return mapToResponse(booking, customer, provider, providerUser);
    }

    private BookingResponse mapToResponse(Booking booking, User customer,
                                          Provider provider, User providerUser) {
        BookingResponse res = new BookingResponse();
        res.setBookingId(booking.getId());
        res.setCustomerId(booking.getCustomerId());
        res.setCustomerName(customer != null ? customer.getName() : "Unknown");
        res.setProviderId(booking.getProviderId());
        res.setProviderUserId(booking.getProviderUserId());
        res.setProviderName(providerUser != null ? providerUser.getName() : "Unknown");
        res.setProviderPhoto(providerUser != null ? providerUser.getProfilePhoto() : null);
        res.setServiceCategory(booking.getServiceCategory());
        res.setScheduledDate(booking.getScheduledDate());
        res.setScheduledTime(booking.getScheduledTime());
        res.setNotes(booking.getNotes());
        res.setAddress(booking.getAddress());
        res.setIsUrgent(booking.getIsUrgent());
        res.setStatus(booking.getStatus());
        res.setCancellationReason(booking.getCancellationReason());
        res.setRejectionReason(booking.getRejectionReason());
        res.setRequestedAt(booking.getRequestedAt());
        res.setRespondedAt(booking.getRespondedAt());
        res.setCompletedAt(booking.getCompletedAt());
        res.setCreatedAt(booking.getCreatedAt());
        return res;
    }
}