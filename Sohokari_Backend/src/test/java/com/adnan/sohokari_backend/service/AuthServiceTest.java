package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.response.AuthResponse;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.Role;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.ProviderRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import com.adnan.sohokari_backend.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private final JwtUtil jwt = new JwtUtil("test-secret-test-secret-test-secret-0123", 60_000, 600_000);

    @Mock UserRepository users;
    @Mock ProviderRepository providers;
    @Mock PasswordEncoder encoder;
    private AuthService service;

    @BeforeEach
    void customerExists() {
        User user = new User();
        user.setId("u1");
        user.setName("Rahim");
        user.setEmail("c@example.com");
        user.setRole(Role.CUSTOMER);
        // Stubbed for both tests, so only the token type decides the outcome
        lenient().when(users.findByEmail("c@example.com")).thenReturn(Optional.of(user));
        service = new AuthService(users, providers, encoder, jwt);
    }

    @Test
    void refreshRejectsAccessToken() {
        String access = jwt.generateToken("c@example.com", "CUSTOMER");

        assertThatThrownBy(() -> service.refreshToken(access))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void refreshAcceptsRefreshToken() {
        AuthResponse renewed = service.refreshToken(jwt.generateRefreshToken("c@example.com"));

        assertThat(jwt.isAccessToken(renewed.getAccessToken())).isTrue();
        assertThat(jwt.isRefreshToken(renewed.getRefreshToken())).isTrue();
    }
}
