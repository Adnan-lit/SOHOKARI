package com.adnan.sohokari_backend.config;

import com.adnan.sohokari_backend.model.Role;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.UserRepository;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class AdminBootstrapTest {

    private static final String EMAIL = "owner@example.com";
    private static final String PASSWORD = "Str0ngPass1";
    private static final Validator VALIDATOR = Validation.buildDefaultValidatorFactory().getValidator();

    @Mock UserRepository users;
    @Mock PasswordEncoder encoder;

    @Test
    void createsAdminWhenNoneExists() throws Exception {
        when(users.existsByRole(Role.ADMIN)).thenReturn(false);
        when(users.existsByEmail(EMAIL)).thenReturn(false);
        when(encoder.encode(PASSWORD)).thenReturn("hashed");

        bootstrap(EMAIL, PASSWORD).run(null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertThat(saved.getValue().getName()).isEqualTo("Admin");
        assertThat(saved.getValue().getEmail()).isEqualTo(EMAIL);
        assertThat(saved.getValue().getPassword()).isEqualTo("hashed");
        assertThat(saved.getValue().getRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void skipsWhenAnAdminExists() throws Exception {
        when(users.existsByRole(Role.ADMIN)).thenReturn(true);

        bootstrap(EMAIL, PASSWORD).run(null);

        verify(users, never()).save(any());
    }

    @Test
    void skipsWhenTheEmailIsAlreadyRegistered() throws Exception {
        when(users.existsByRole(Role.ADMIN)).thenReturn(false);
        when(users.existsByEmail(EMAIL)).thenReturn(true);

        bootstrap(EMAIL, PASSWORD).run(null);

        verify(users, never()).save(any());
    }

    @Test
    void skipsWhenNotConfigured() throws Exception {
        bootstrap("", PASSWORD).run(null);
        bootstrap(EMAIL, "").run(null);

        verifyNoInteractions(users);
    }

    @Test
    void savesTheEmailWithoutSurroundingSpaces() throws Exception {
        when(encoder.encode(PASSWORD)).thenReturn("hashed");

        bootstrap(" owner@example.com ", PASSWORD).run(null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo("owner@example.com");
    }

    /** Otherwise the only admin could never sign in, and a corrected email would be skipped. */
    @Test
    void failsOnAnEmailThatLoginRejects() {
        assertThatThrownBy(() -> bootstrap("owner.example.com", PASSWORD).run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_BOOTSTRAP_EMAIL");

        verifyNoInteractions(users);
    }

    @Test
    void saysSoWhenAnExistingAdminMeansTheSettingsAreIgnored(CapturedOutput output) throws Exception {
        when(users.existsByRole(Role.ADMIN)).thenReturn(true);

        bootstrap(EMAIL, PASSWORD).run(null);

        assertThat(output).contains("ADMIN_BOOTSTRAP_EMAIL");
    }

    @Test
    void failsOnAPasswordWithStraySpaces() {
        assertThatThrownBy(() -> bootstrap(EMAIL, PASSWORD + " ").run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_BOOTSTRAP_PASSWORD");

        verifyNoInteractions(users);
    }

    @Test
    void failsOnShortPassword() {
        assertThatThrownBy(() -> bootstrap(EMAIL, "short").run(null))
                .isInstanceOf(IllegalStateException.class);

        verifyNoInteractions(users);
    }

    private AdminBootstrap bootstrap(String email, String password) {
        return new AdminBootstrap(users, encoder, VALIDATOR, email, password);
    }
}
