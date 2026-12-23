package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.FileUpload;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.FileUploadRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import com.adnan.sohokari_backend.storage.FileStorage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FileServiceTest {

    static final Instant NOW = Instant.parse("2026-12-23T10:00:00Z");
    static final byte[] JPEG = HexFormat.of().parseHex("ffd8ffe000000000");
    static final byte[] PNG = HexFormat.of().parseHex("89504e470d0a1a0a00000000");

    @Mock FileStorage storage;
    @Mock FileUploadRepository uploads;
    @Mock UserRepository users;
    FileService service;

    @BeforeEach
    void setUp() {
        service = new FileService(storage, uploads, users, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void savesAJpegUnderANewJpgName() {
        when(users.findByEmail("c@example.com")).thenReturn(Optional.of(user()));
        when(storage.savePublic(eq(JPEG), anyString())).thenReturn("https://files/x.jpg");

        String link = service.upload(new MockMultipartFile("file", "photo.jpg", "image/jpeg", JPEG), "c@example.com");

        assertThat(link).isEqualTo("https://files/x.jpg");
        ArgumentCaptor<String> key = ArgumentCaptor.forClass(String.class);
        verify(storage).savePublic(eq(JPEG), key.capture());
        assertThat(key.getValue()).matches("^[0-9a-f-]{36}\\.jpg$");
        ArgumentCaptor<FileUpload> saved = ArgumentCaptor.forClass(FileUpload.class);
        verify(uploads).save(saved.capture());
        assertThat(saved.getValue().getUrl()).isEqualTo("https://files/x.jpg");
        assertThat(saved.getValue().getStorageKey()).isEqualTo(key.getValue());
        assertThat(saved.getValue().getOwnerUserId()).isEqualTo("u1");
        assertThat(saved.getValue().getCreatedAt()).isEqualTo(NOW);
        assertThat(saved.getValue().getPrivateKey()).isNull();
    }

    @Test
    void namesTheFileByItsContent() {
        when(users.findByEmail("c@example.com")).thenReturn(Optional.of(user()));
        when(storage.savePublic(eq(PNG), anyString())).thenReturn("https://files/x.png");

        service.upload(new MockMultipartFile("file", "photo.jpg", "image/jpeg", PNG), "c@example.com");

        ArgumentCaptor<String> key = ArgumentCaptor.forClass(String.class);
        verify(storage).savePublic(eq(PNG), key.capture());
        assertThat(key.getValue()).endsWith(".png");
    }

    @Test
    void refusesATextFileNamedLikeAPhoto() {
        MockMultipartFile text = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "hello".getBytes());

        assertThatThrownBy(() -> service.upload(text, "c@example.com"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_RULES);
        verifyNoInteractions(storage, uploads);
    }

    @Test
    void refusesAnEmptyFile() {
        MockMultipartFile empty = new MockMultipartFile("file", "photo.jpg", "image/jpeg", new byte[0]);

        assertThatThrownBy(() -> service.upload(empty, "c@example.com"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_RULES);
        assertThatThrownBy(() -> service.upload(null, "c@example.com"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_RULES);
        verifyNoInteractions(storage, uploads);
    }

    private static User user() {
        User user = new User();
        user.setId("u1");
        user.setEmail("c@example.com");
        return user;
    }
}
