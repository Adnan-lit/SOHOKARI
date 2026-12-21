package com.adnan.sohokari_backend.config;

import com.adnan.sohokari_backend.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageBuilder;

import java.security.Principal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

/** Chat signs in on the STOMP CONNECT frame, which the HTTP filter never sees. */
@ExtendWith(MockitoExtension.class)
class WebSocketAuthTest {

    private final JwtUtil jwt = new JwtUtil("test-secret-test-secret-test-secret-0123", 60_000, 600_000);

    @Mock ChannelRegistration registration;
    @Mock MessageChannel channel;

    @Test
    void accessTokenSignsIn() {
        Principal user = connectWith(jwt.generateToken("c@example.com", "CUSTOMER"));

        assertThat(user).isNotNull();
        assertThat(user.getName()).isEqualTo("c@example.com");
    }

    @Test
    void refreshTokenDoesNotSignIn() {
        assertThat(connectWith(jwt.generateRefreshToken("c@example.com"))).isNull();
    }

    private Principal connectWith(String token) {
        StompHeaderAccessor connect = StompHeaderAccessor.create(StompCommand.CONNECT);
        connect.addNativeHeader("Authorization", "Bearer " + token);
        connect.setLeaveMutable(true);
        Message<byte[]> message = MessageBuilder.createMessage(new byte[0], connect.getMessageHeaders());

        new WebSocketConfig(jwt).configureClientInboundChannel(registration);
        ArgumentCaptor<ChannelInterceptor> interceptor = ArgumentCaptor.forClass(ChannelInterceptor.class);
        verify(registration).interceptors(interceptor.capture());
        interceptor.getValue().preSend(message, channel);
        return connect.getUser();
    }
}
