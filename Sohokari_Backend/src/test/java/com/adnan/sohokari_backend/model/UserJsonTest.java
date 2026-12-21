package com.adnan.sohokari_backend.model;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

class UserJsonTest {

    @Test
    void secretsAreNeverSerialized() {
        User user = new User();
        user.setEmail("c@example.com");
        user.setPassword("the-password-hash");
        user.setFcmToken("the-fcm-token");
        user.setExpoPushToken("the-expo-token");

        String json = JsonMapper.builder().build().writeValueAsString(user);

        assertThat(json)
                .contains("c@example.com")
                .doesNotContain("the-password-hash", "the-fcm-token", "the-expo-token");
    }
}
