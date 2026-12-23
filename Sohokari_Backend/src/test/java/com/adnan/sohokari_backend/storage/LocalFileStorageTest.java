package com.adnan.sohokari_backend.storage;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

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
}
