package com.adnan.sohokari_backend.security;

import io.jsonwebtoken.JwtBuilder;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtUtilTest {

    private static final String SECRET = "test-secret-test-secret-test-secret-0123";
    private static final String OTHER_SECRET = "another-secret-another-secret-another-01";

    private final JwtUtil jwt = new JwtUtil(SECRET, 60_000, 600_000);

    @Test
    void rejectsShortSecret() {
        assertThatThrownBy(() -> new JwtUtil("too-short", 60_000, 60_000))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32 bytes");
    }

    @Test
    void accessTokenIsOnlyAccess() {
        String token = jwt.generateToken("c@example.com", "CUSTOMER");

        assertThat(jwt.isAccessToken(token)).isTrue();
        assertThat(jwt.isRefreshToken(token)).isFalse();
        assertThat(jwt.getEmailFromToken(token)).isEqualTo("c@example.com");
        assertThat(jwt.getRoleFromToken(token)).isEqualTo("CUSTOMER");
    }

    @Test
    void refreshTokenIsOnlyRefresh() {
        String token = jwt.generateRefreshToken("c@example.com");

        assertThat(jwt.isRefreshToken(token)).isTrue();
        assertThat(jwt.isAccessToken(token)).isFalse();
    }

    @Test
    void legacyAccessTokenStillAccepted() {
        String token = untyped(SECRET).claim("role", "CUSTOMER").compact();

        assertThat(jwt.isAccessToken(token)).isTrue();
        assertThat(jwt.isRefreshToken(token)).isFalse();
    }

    @Test
    void legacyRefreshTokenStillAccepted() {
        String token = untyped(SECRET).compact();

        assertThat(jwt.isRefreshToken(token)).isTrue();
        assertThat(jwt.isAccessToken(token)).isFalse();
    }

    @Test
    void foreignSignatureRejected() {
        String access = untyped(OTHER_SECRET).claim("role", "ADMIN").compact();
        String refresh = untyped(OTHER_SECRET).compact();

        assertThat(jwt.isAccessToken(access)).isFalse();
        assertThat(jwt.isRefreshToken(refresh)).isFalse();
    }

    @Test
    void expiredTokenRejected() {
        JwtUtil expired = new JwtUtil(SECRET, -1_000, -1_000);

        assertThat(jwt.isAccessToken(expired.generateToken("c@example.com", "CUSTOMER"))).isFalse();
        assertThat(jwt.isRefreshToken(expired.generateRefreshToken("c@example.com"))).isFalse();
    }

    @Test
    void garbageRejected() {
        for (String token : new String[]{null, "", "not-a-token"}) {
            assertThat(jwt.isAccessToken(token)).isFalse();
            assertThat(jwt.isRefreshToken(token)).isFalse();
        }
    }

    /** A token as this backend issued them before the "typ" claim existed. */
    private static JwtBuilder untyped(String secret) {
        return Jwts.builder()
                .subject("c@example.com")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)));
    }
}
