package com.adnan.sohokari_backend.config;

import com.adnan.sohokari_backend.dto.request.LoginRequest;
import com.adnan.sohokari_backend.model.Role;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.UserRepository;
import jakarta.validation.Validator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Creates the first admin from the environment. /auth/register/admin needs an
 * admin token, so a fresh database has no other way to get one.
 */
@Slf4j
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final int MIN_PASSWORD_LENGTH = 8;

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final Validator validator;
    private final String email;
    private final String password;

    public AdminBootstrap(UserRepository users,
                          PasswordEncoder encoder,
                          Validator validator,
                          @Value("${app.admin.bootstrap-email:}") String email,
                          @Value("${app.admin.bootstrap-password:}") String password) {
        this.users = users;
        this.encoder = encoder;
        this.validator = validator;
        this.email = email.trim();
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || password.isBlank()) {
            return;
        }
        rejectUnusableSettings();
        if (users.existsByRole(Role.ADMIN)) {
            log.info("An admin already exists, so ADMIN_BOOTSTRAP_EMAIL was ignored. You can remove both variables.");
            return;
        }
        if (users.existsByEmail(email)) {
            log.warn("No admin created: ADMIN_BOOTSTRAP_EMAIL already belongs to a non-admin user");
            return;
        }

        User admin = new User();
        admin.setName("Admin");
        admin.setEmail(email);
        admin.setPassword(encoder.encode(password));
        admin.setRole(Role.ADMIN);
        users.save(admin);
        log.info("Created the first admin from ADMIN_BOOTSTRAP_EMAIL");
    }

    /**
     * Stops startup instead of creating an admin who can't sign in: once that
     * account exists, corrected settings would be ignored.
     */
    private void rejectUnusableSettings() {
        if (password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                    "ADMIN_BOOTSTRAP_PASSWORD must be at least " + MIN_PASSWORD_LENGTH + " characters");
        }
        if (!password.equals(password.strip())) {
            throw new IllegalStateException("ADMIN_BOOTSTRAP_PASSWORD must not start or end with a space");
        }
        if (!validator.validateValue(LoginRequest.class, "email", email).isEmpty()) {
            throw new IllegalStateException("ADMIN_BOOTSTRAP_EMAIL is not a valid email address");
        }
    }
}
