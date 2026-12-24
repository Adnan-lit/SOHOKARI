package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.request.SendMessageRequest;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.Booking;
import com.adnan.sohokari_backend.model.ChatMessage;
import com.adnan.sohokari_backend.model.Notification;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.BookingRepository;
import com.adnan.sohokari_backend.repository.ChatMessageRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock ChatMessageRepository messages;
    @Mock BookingRepository bookings;
    @Mock UserRepository users;
    @Mock FcmService fcm;
    @Mock ExpoPushService expoPush;
    @Mock SimpMessagingTemplate messagingTemplate;
    @InjectMocks ChatService chat;

    private final User customer = user("c1", "c1@example.com", "Customer One");
    private final User provider = user("pu1", "pu1@example.com", "Provider One");
    private final User outsider = user("z", "z@example.com", "Someone Else");

    private static User user(String id, String email, String name) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setName(name);
        return u;
    }

    private static SendMessageRequest message(String bookingId, String receiverId) {
        SendMessageRequest req = new SendMessageRequest();
        req.setBookingId(bookingId);
        req.setReceiverId(receiverId);
        req.setContent("Hello, are you free tomorrow?");
        return req;
    }

    @BeforeEach
    void setUp() {
        Booking booking = new Booking();
        booking.setId("b1");
        booking.setCustomerId("c1");
        booking.setProviderUserId("pu1");
        lenient().when(bookings.findById("b1")).thenReturn(Optional.of(booking));
        for (User u : new User[] {customer, provider, outsider}) {
            lenient().when(users.findByEmail(u.getEmail())).thenReturn(Optional.of(u));
            lenient().when(users.findById(u.getId())).thenReturn(Optional.of(u));
        }
    }

    private ChatMessage saved() {
        ArgumentCaptor<ChatMessage> captor = ArgumentCaptor.forClass(ChatMessage.class);
        verify(messages).save(captor.capture());
        return captor.getValue();
    }

    @Test
    void customerMessageGoesToTheProviderWhateverReceiverIsSent() {
        chat.sendMessage("c1@example.com", message("b1", "c1"));

        assertThat(saved().getReceiverId()).isEqualTo("pu1");
    }

    @Test
    void providerMessageGoesToTheCustomer() {
        chat.sendMessage("pu1@example.com", message("b1", "someone"));

        assertThat(saved().getReceiverId()).isEqualTo("c1");
    }

    @Test
    void inquiryMessageGoesToTheOtherPerson() {
        chat.sendMessage("c1@example.com", message("inq_c1_pu1", null));

        assertThat(saved().getReceiverId()).isEqualTo("pu1");
    }

    @Test
    void outsiderIsStillRefused() {
        assertThatThrownBy(() -> chat.sendMessage("z@example.com", message("b1", "c1")))
                .isInstanceOf(BadRequestException.class);
        verify(messages, never()).save(any());
    }

    @Test
    void liveDeliveryGoesToTheDerivedReceiver() {
        chat.sendMessage("c1@example.com", message("b1", "c1"));

        verify(messagingTemplate).convertAndSendToUser(eq("pu1@example.com"), eq("/queue/messages"), any());
    }

    @Test
    void pushGoesToTheDerivedReceiver() {
        chat.sendMessage("c1@example.com", message("b1", "c1"));

        verify(fcm).sendNotification(eq("pu1"), anyString(), anyString(),
                eq(Notification.NotificationType.NEW_MESSAGE), eq("b1"));
    }
}
