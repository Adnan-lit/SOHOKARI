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
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileService {

    // The size limit itself is spring.servlet.multipart.max-file-size in application.properties
    public static final String UPLOAD_RULES = "Only JPEG, PNG or WebP images up to 4 MB can be uploaded.";
    public static final String STORAGE_DOWN = "Files can't be saved right now. Try again in a few minutes.";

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
