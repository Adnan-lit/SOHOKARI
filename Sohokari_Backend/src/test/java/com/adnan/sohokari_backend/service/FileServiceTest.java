package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.FileUpload;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.FileUploadRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import com.adnan.sohokari_backend.storage.FileStorage;
import com.adnan.sohokari_backend.storage.StorageException;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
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

    @Test
    void movesBothOwnUploadsAndReturnsPrivateReferences() {
        FileUpload a = own("a", "ka.jpg");
        FileUpload b = own("b", "kb.png");
        when(uploads.findByUrl("a")).thenReturn(Optional.of(a));
        when(uploads.findByUrl("b")).thenReturn(Optional.of(b));
        when(storage.makePrivate("ka.jpg")).thenReturn("pa.jpg");
        when(storage.makePrivate("kb.png")).thenReturn("pb.png");

        assertThat(service.makeDocumentsPrivate("u1", "a", "b")).containsExactly("private:pa.jpg", "private:pb.png");
        assertThat(a.getPrivateKey()).isEqualTo("pa.jpg");
        assertThat(b.getPrivateKey()).isEqualTo("pb.png");
        verify(uploads).save(a);
        verify(uploads).save(b);
    }

    @Test
    void refusesSomeoneElsesUploadBeforeMovingAnything() {
        when(uploads.findByUrl("a")).thenReturn(Optional.of(own("a", "ka.jpg")));
        when(uploads.findByUrl("b")).thenReturn(Optional.of(theirs("b", "kb.png")));

        assertThatThrownBy(() -> service.makeDocumentsPrivate("u1", "a", "b"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_FIRST);
        verify(storage, never()).makePrivate(any());
    }

    @Test
    void refusesUnknownOrMissingLinks() {
        when(uploads.findByUrl("a")).thenReturn(Optional.of(own("a", "ka.jpg")));
        when(uploads.findByUrl("nope")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.makeDocumentsPrivate("u1", "a", "nope"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_FIRST);
        assertThatThrownBy(() -> service.makeDocumentsPrivate("u1", "a", null))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_FIRST);
        // The NID is never optional: a blank one is refused like a missing one
        assertThatThrownBy(() -> service.makeDocumentsPrivate("u1", "  "))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_FIRST);
        verify(storage, never()).makePrivate(any());
    }

    @Test
    void refusesTheSameUploadForBothDocuments() {
        // Without the check, the second move would find the file already gone and answer "try again later"
        lenient().when(uploads.findByUrl("a"))
                .thenReturn(Optional.of(own("a", "ka.jpg")), Optional.of(own("a", "ka.jpg")));
        lenient().when(storage.makePrivate("ka.jpg"))
                .thenReturn("pa.jpg").thenThrow(new StorageException("already moved", null));

        assertThatThrownBy(() -> service.makeDocumentsPrivate("u1", "a", "a"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage(FileService.UPLOAD_FIRST);
        verify(storage, never()).makePrivate(any());
    }

    @Test
    void retryAfterAHalfFinishedSubmitMovesOnlyWhatIsLeft() {
        FileUpload a = own("a", "ka.jpg");
        a.setPrivateKey("pa.jpg");
        when(uploads.findByUrl("a")).thenReturn(Optional.of(a));
        when(uploads.findByUrl("b")).thenReturn(Optional.of(own("b", "kb.png")));
        when(storage.makePrivate("kb.png")).thenReturn("pb.png");

        assertThat(service.makeDocumentsPrivate("u1", "a", "b")).containsExactly("private:pa.jpg", "private:pb.png");
        verify(storage, never()).makePrivate("ka.jpg");
    }

    @Test
    void documentLinkMakesATenMinuteLinkForPrivateReferences() {
        when(storage.temporaryLink("pa.jpg", NOW.plus(FileService.LINK_LIFETIME))).thenReturn("https://link/pa");

        assertThat(service.documentLink("private:pa.jpg")).isEqualTo("https://link/pa");
    }

    @Test
    void ownPublicUploadIsAccepted() {
        when(uploads.findByUrl("a")).thenReturn(Optional.of(own("a", "ka.jpg")));

        assertThat(service.isPublicUploadOf("u1", "a")).isTrue();
    }

    @Test
    void someoneElsesOrUnknownLinkIsRefused() {
        when(uploads.findByUrl("b")).thenReturn(Optional.of(theirs("b", "kb.jpg")));
        when(uploads.findByUrl("https://elsewhere/x.jpg")).thenReturn(Optional.empty());

        assertThat(service.isPublicUploadOf("u1", "b")).isFalse();
        assertThat(service.isPublicUploadOf("u1", "https://elsewhere/x.jpg")).isFalse();
        assertThat(service.isPublicUploadOf("u1", null)).isFalse();
        assertThat(service.isPublicUploadOf("u1", " ")).isFalse();
    }

    @Test
    void verificationDocumentIsRefused() {
        FileUpload nid = own("a", "ka.jpg");
        nid.setPrivateKey("sohokari/documents/ka");
        when(uploads.findByUrl("a")).thenReturn(Optional.of(nid));

        assertThat(service.isPublicUploadOf("u1", "a")).isFalse();
    }

    @Test
    void documentLinkLeavesOldValuesAlone() {
        assertThat(service.documentLink("https://old/x.jpg")).isEqualTo("https://old/x.jpg");
        assertThat(service.documentLink(null)).isNull();
        verifyNoInteractions(storage);
    }

    private static FileUpload own(String url, String key) {
        return record(url, key, "u1");
    }

    private static FileUpload theirs(String url, String key) {
        return record(url, key, "u2");
    }

    private static FileUpload record(String url, String key, String owner) {
        FileUpload upload = new FileUpload();
        upload.setUrl(url);
        upload.setStorageKey(key);
        upload.setOwnerUserId(owner);
        return upload;
    }

    private static User user() {
        User user = new User();
        user.setId("u1");
        user.setEmail("c@example.com");
        return user;
    }
}
