package com.adnan.sohokari_backend.dto.request;
import com.adnan.sohokari_backend.model.ChatMessage;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class SendMessageRequest {

    @NotBlank(message = "Booking ID is required")
    private String bookingId;

    // Ignored: the server sends the message to the other person on the booking or inquiry.
    // Still accepted, because the mobile app and older website versions send it.
    private String receiverId;

    @NotBlank(message = "Message content is required")
    private String content;

    private ChatMessage.MessageType messageType = ChatMessage.MessageType.TEXT;
}