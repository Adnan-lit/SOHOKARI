package com.adnan.sohokari_backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@Document(collection = "users")
public class User {

    @Id
    private String id;

    private String name;

    @Indexed(unique = true)
    private String email;

    @JsonIgnore
    private String password;

    private String phone;

    private Role role;

    private String profilePhoto;

    private boolean isActive = true;

    private boolean isEmailVerified = false;

    // FCM token for push notifications
    @JsonIgnore
    private String fcmToken;

    // Expo push token for notifications
    @JsonIgnore
    private String expoPushToken;

    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt = LocalDateTime.now();

    // Location Tracking
    private Double latitude;
    private Double longitude;
    private LocalDateTime locationUpdatedAt;
}