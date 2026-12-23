package com.adnan.sohokari_backend.storage;

import com.adnan.sohokari_backend.exception.ResourceNotFoundException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.util.MultiValueMap;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static java.time.temporal.ChronoUnit.MINUTES;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalFileStorageTest {

    static final String SECRET = "test-secret-test-secret-test-secret-0123";
    static final Instant NOW = Instant.parse("2026-12-23T10:00:00Z");
    static final byte[] BYTES = {(byte) 0xff, (byte) 0xd8, (byte) 0xff, 1, 2, 3};

    @TempDir Path root;
    LocalFileStorage storage;

    @BeforeEach
    void bindARequest() {
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(new MockHttpServletRequest()));
        storage = new LocalFileStorage(root, SECRET, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @AfterEach
    void unbindTheRequest() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void savesPublicFilesUnderUploads() throws Exception {
        assertThat(storage.savePublic(BYTES, "k.jpg")).isEqualTo("http://localhost/uploads/k.jpg");
        assertThat(Files.readAllBytes(root.resolve("uploads/k.jpg"))).isEqualTo(BYTES);
    }

    @Test
    void makingAFilePrivateMovesItOutOfUploads() throws Exception {
        storage.savePublic(BYTES, "k.jpg");

        String key = storage.makePrivate("k.jpg");

        assertThat(key).matches("^[0-9a-f-]{36}\\.jpg$");
        assertThat(root.resolve("uploads/k.jpg")).doesNotExist();
        assertThat(Files.readAllBytes(root.resolve("uploads-private").resolve(key))).isEqualTo(BYTES);
    }

    @Test
    void temporaryLinkOpensThePrivateFile() throws Exception {
        String key = privateCopy();

        String link = storage.temporaryLink(key, NOW.plus(10, MINUTES));

        assertThat(link).startsWith("http://localhost/api/v1/files/private/" + key + "?expires=");
        MultiValueMap<String, String> query = queryOf(link);
        assertThat(Files.readAllBytes(storage.privateFile(key, expires(query), signature(query)))).isEqualTo(BYTES);
    }

    @Test
    void expiredLinkIsRefused() {
        String key = privateCopy();
        MultiValueMap<String, String> query = queryOf(storage.temporaryLink(key, NOW.plus(10, MINUTES)));
        LocalFileStorage later = new LocalFileStorage(root, SECRET, Clock.fixed(NOW.plus(11, MINUTES), ZoneOffset.UTC));

        assertThatThrownBy(() -> later.privateFile(key, expires(query), signature(query)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void changedSignatureExpiryOrKeyIsRefused() {
        String key = privateCopy();
        MultiValueMap<String, String> query = queryOf(storage.temporaryLink(key, NOW.plus(10, MINUTES)));
        String signature = signature(query);
        String changed = (signature.charAt(0) == 'A' ? "B" : "A") + signature.substring(1);
        String otherKey = UUID.randomUUID() + ".jpg";

        assertThatThrownBy(() -> storage.privateFile(key, expires(query), changed))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> storage.privateFile(key, expires(query) + 1, signature))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> storage.privateFile(otherKey, expires(query), signature))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void pathTricksAreRefused() {
        storage.savePublic(BYTES, "k.jpg");
        String trick = "../uploads/k.jpg";
        MultiValueMap<String, String> query = queryOf(storage.temporaryLink(trick, NOW.plus(10, MINUTES)));

        assertThatThrownBy(() -> storage.privateFile(trick, expires(query), signature(query)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void missingFileIsNotFound() {
        String key = UUID.randomUUID() + ".jpg";
        MultiValueMap<String, String> query = queryOf(storage.temporaryLink(key, NOW.plus(10, MINUTES)));

        assertThatThrownBy(() -> storage.privateFile(key, expires(query), signature(query)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private String privateCopy() {
        storage.savePublic(BYTES, "k.jpg");
        return storage.makePrivate("k.jpg");
    }

    private static MultiValueMap<String, String> queryOf(String link) {
        return UriComponentsBuilder.fromUriString(link).build().getQueryParams();
    }

    private static long expires(MultiValueMap<String, String> query) {
        return Long.parseLong(query.getFirst("expires"));
    }

    private static String signature(MultiValueMap<String, String> query) {
        return query.getFirst("signature");
    }
}
