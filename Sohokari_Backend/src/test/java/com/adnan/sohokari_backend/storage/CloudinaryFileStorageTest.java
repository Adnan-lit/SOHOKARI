package com.adnan.sohokari_backend.storage;

import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.service.FileService;
import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SuppressWarnings({"unchecked", "rawtypes"})
class CloudinaryFileStorageTest {

    static final byte[] BYTES = {(byte) 0xff, (byte) 0xd8, (byte) 0xff, 1, 2, 3};

    final Cloudinary cloudinary = mock(Cloudinary.class);
    final Uploader uploader = mock(Uploader.class);
    final CloudinaryFileStorage storage = new CloudinaryFileStorage(cloudinary);

    @BeforeEach
    void setUp() {
        when(cloudinary.uploader()).thenReturn(uploader);
    }

    @Test
    void savesPublicFilesInTheSohokariFolder() throws Exception {
        String link = "https://res.cloudinary.com/demo/image/upload/v1/sohokari/files/k.jpg";
        when(uploader.upload(any(), anyMap())).thenReturn(Map.of("secure_url", link));

        assertThat(storage.savePublic(BYTES, "k.jpg")).isEqualTo(link);

        ArgumentCaptor<Map> options = ArgumentCaptor.forClass(Map.class);
        verify(uploader).upload(eq(BYTES), options.capture());
        assertThat(options.getValue()).isEqualTo(Map.of(
                "public_id", "sohokari/files/k", "asset_folder", "sohokari/files",
                "resource_type", "image", "return_error", true));
    }

    @Test
    void unreadableImageGetsTheUploadRules() throws Exception {
        when(uploader.upload(any(), anyMap()))
                .thenReturn(Map.of("error", Map.of("message", "Invalid image file", "http_code", 400)));

        assertThatThrownBy(() -> storage.savePublic(BYTES, "k.jpg"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_RULES);
    }

    @Test
    void otherCloudinaryErrorsAreStorageFailures() throws Exception {
        when(uploader.upload(any(), anyMap()))
                .thenReturn(Map.of("error", Map.of("message", "Invalid Signature", "http_code", 401)))
                .thenThrow(new IOException("connection reset"));

        assertThatThrownBy(() -> storage.savePublic(BYTES, "k.jpg")).isInstanceOf(StorageException.class);
        assertThatThrownBy(() -> storage.savePublic(BYTES, "k.jpg")).isInstanceOf(StorageException.class);
    }

    @Test
    void makingPrivateRenamesIntoDocuments() throws Exception {
        when(uploader.rename(anyString(), anyString(), anyMap())).thenReturn(Map.of("public_id", "renamed"));

        String key = storage.makePrivate("k.jpg");

        assertThat(key).matches("^[0-9a-f-]{36}\\.jpg$");
        ArgumentCaptor<Map> options = ArgumentCaptor.forClass(Map.class);
        verify(uploader).rename(eq("sohokari/files/k"),
                eq("sohokari/documents/" + key.substring(0, key.length() - ".jpg".length())), options.capture());
        // "authenticated", not "private": Cloudinary serves resized copies of private files without a signature
        assertThat(options.getValue()).isEqualTo(Map.of(
                "type", "upload", "to_type", "authenticated", "invalidate", true,
                "resource_type", "image", "return_error", true));

        when(uploader.rename(anyString(), anyString(), anyMap()))
                .thenReturn(Map.of("error", Map.of("message", "Resource not found", "http_code", 404)));
        assertThatThrownBy(() -> storage.makePrivate("k.jpg")).isInstanceOf(StorageException.class);
    }

    @Test
    void temporaryLinkIsASignedExpiringDownload() {
        CloudinaryFileStorage real = new CloudinaryFileStorage(new Cloudinary("cloudinary://123:s3cr3tvalue@demo"));

        String link = real.temporaryLink("p.jpg", Instant.ofEpochSecond(1_800_000_000));

        assertThat(link).startsWith("https://api.cloudinary.com/v1_1/demo/image/download?");
        Map<String, String> query = queryOf(link);
        assertThat(query)
                .containsEntry("public_id", "sohokari/documents/p")
                .containsEntry("format", "jpg")
                .containsEntry("type", "authenticated")
                .containsEntry("expires_at", "1800000000");
        assertThat(query.get("signature")).isNotBlank();
        assertThat(link).doesNotContain("s3cr3tvalue");
    }

    private static Map<String, String> queryOf(String link) {
        return Arrays.stream(link.substring(link.indexOf('?') + 1).split("&"))
                .map(pair -> pair.split("=", 2))
                .collect(Collectors.toMap(pair -> decode(pair[0]), pair -> pair.length > 1 ? decode(pair[1]) : ""));
    }

    private static String decode(String text) {
        return URLDecoder.decode(text, StandardCharsets.UTF_8);
    }
}
