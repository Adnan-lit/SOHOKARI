package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.FileUpload;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.FileUploadRepository;
import com.adnan.sohokari_backend.repository.UserRepository;
import com.adnan.sohokari_backend.storage.FileStorage;
import com.adnan.sohokari_backend.storage.ImageType;
import com.adnan.sohokari_backend.storage.StorageException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileService {

    // The size limit itself is spring.servlet.multipart.max-file-size in application.properties
    public static final String UPLOAD_RULES = "Only JPEG, PNG or WebP images up to 4 MB can be uploaded.";
    public static final String STORAGE_DOWN = "Files can't be saved right now. Try again in a few minutes.";
    public static final String UPLOAD_FIRST = "Upload the documents from this account first, then send them.";
    public static final Duration LINK_LIFETIME = Duration.ofMinutes(10);

    // How a provider's document fields mark a file in private storage: "private:<key>"
    private static final String PRIVATE = "private:";

    private final FileStorage storage;
    private final FileUploadRepository uploads;
    private final UserRepository users;
    private final Clock clock;

    /** Checks the file by its content, saves it where anyone can open it, and records who sent it. */
    public String upload(MultipartFile file, String ownerEmail) {
        byte[] bytes = contentOf(file);
        ImageType type = ImageType.detect(bytes).orElseThrow(() -> new BadRequestException(UPLOAD_RULES));
        User owner = users.findByEmail(ownerEmail)
                .orElseThrow(() -> new BadRequestException("User not found"));

        String key = UUID.randomUUID() + "." + type.extension();
        String url = storage.savePublic(bytes, key);

        FileUpload upload = new FileUpload();
        upload.setUrl(url);
        upload.setStorageKey(key);
        upload.setOwnerUserId(owner.getId());
        upload.setCreatedAt(clock.instant());
        uploads.save(upload);
        return url;
    }

    /**
     * Moves verification documents out of public reach. Every link must be a different file that this owner
     * uploaded, or nothing moves. Each move is saved at once, so a retry after a failure reuses what moved.
     * Returns "private:<key>" for each link, in the same order.
     */
    public List<String> makeDocumentsPrivate(String ownerUserId, String... urls) {
        if (new HashSet<>(Arrays.asList(urls)).size() != urls.length) {
            throw new BadRequestException(UPLOAD_FIRST);
        }
        List<FileUpload> records = new ArrayList<>();
        for (String url : urls) {
            if (url == null || url.isBlank()) {
                throw new BadRequestException(UPLOAD_FIRST);
            }
            records.add(uploads.findByUrl(url)
                    .filter(found -> ownerUserId.equals(found.getOwnerUserId()))
                    .orElseThrow(() -> new BadRequestException(UPLOAD_FIRST)));
        }
        List<String> references = new ArrayList<>();
        for (FileUpload record : records) {
            if (record.getPrivateKey() == null) {
                record.setPrivateKey(storage.makePrivate(record.getStorageKey()));
                uploads.save(record);
            }
            references.add(PRIVATE + record.getPrivateKey());
        }
        return references;
    }

    /** Whether the link is a file this user uploaded that is still public, so not one sent as a verification document. */
    public boolean isPublicUploadOf(String ownerUserId, String url) {
        if (url == null || url.isBlank()) {
            return false;
        }
        return uploads.findByUrl(url)
                .filter(found -> ownerUserId.equals(found.getOwnerUserId()))
                .filter(found -> found.getPrivateKey() == null)
                .isPresent();
    }

    /** What the apps get for a stored document: a link that expires for a private file, older values unchanged. */
    public String documentLink(String stored) {
        if (stored == null || stored.isBlank()) {
            return null;
        }
        if (!stored.startsWith(PRIVATE)) {
            return stored;
        }
        return storage.temporaryLink(stored.substring(PRIVATE.length()), clock.instant().plus(LINK_LIFETIME));
    }

    private static byte[] contentOf(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException(UPLOAD_RULES);
        }
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new StorageException("Could not read the uploaded file", e);
        }
    }
}
