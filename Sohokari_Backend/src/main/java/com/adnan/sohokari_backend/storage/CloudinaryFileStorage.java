package com.adnan.sohokari_backend.storage;

import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.service.FileService;
import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.extern.slf4j.Slf4j;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Keeps files on Cloudinary. Public files go to sohokari/files and load from Cloudinary's CDN. Private
 * documents are renamed into sohokari/documents with the "authenticated" delivery type, so only a signed
 * download link that expires opens them. Not "private": Cloudinary serves resized copies of private
 * files to anyone, unless the whole account turns on Strict Transformations.
 */
@Slf4j
public class CloudinaryFileStorage implements FileStorage {

    public static final String PUBLIC_FOLDER = "sohokari/files";
    public static final String PRIVATE_FOLDER = "sohokari/documents";

    private final Cloudinary cloudinary;

    public CloudinaryFileStorage(Cloudinary cloudinary) {
        this.cloudinary = cloudinary;
    }

    public String cloudName() {
        return cloudinary.config.cloudName;
    }

    @Override
    public String savePublic(byte[] bytes, String key) {
        Map<?, ?> result;
        try {
            result = cloudinary.uploader().upload(bytes, ObjectUtils.asMap(
                    "public_id", PUBLIC_FOLDER + "/" + baseName(key),
                    "asset_folder", PUBLIC_FOLDER,
                    "resource_type", "image",
                    "return_error", true));
        } catch (IOException | RuntimeException e) {
            throw new StorageException("Could not send " + key + " to Cloudinary", e);
        }
        Map<?, ?> error = errorIn(result);
        if (error != null && "400".equals(String.valueOf(error.get("http_code")))) {
            // Our checks passed but Cloudinary can't read it as an image
            log.warn("Cloudinary refused {}: {}", key, error.get("message"));
            throw new BadRequestException(FileService.UPLOAD_RULES);
        }
        if (error != null) {
            throw new StorageException("Cloudinary refused " + key + ": " + error.get("message"), null);
        }
        if (!(result.get("secure_url") instanceof String link)) {
            throw new StorageException("Cloudinary gave no link for " + key, null);
        }
        return link;
    }

    @Override
    public String makePrivate(String key) {
        String privateKey = UUID.randomUUID() + key.substring(key.lastIndexOf('.'));
        Map<?, ?> result;
        try {
            result = cloudinary.uploader().rename(
                    PUBLIC_FOLDER + "/" + baseName(key), PRIVATE_FOLDER + "/" + baseName(privateKey), ObjectUtils.asMap(
                            "type", "upload",
                            "to_type", "authenticated",
                            "invalidate", true,
                            "resource_type", "image",
                            "return_error", true));
        } catch (IOException | RuntimeException e) {
            throw new StorageException("Could not move " + key + " to private storage on Cloudinary", e);
        }
        Map<?, ?> error = errorIn(result);
        if (error != null) {
            throw new StorageException("Cloudinary didn't move " + key + " to private storage: " + error.get("message"), null);
        }
        return privateKey;
    }

    @Override
    public String temporaryLink(String privateKey, Instant expiresAt) {
        try {
            return cloudinary.privateDownload(PRIVATE_FOLDER + "/" + baseName(privateKey), extension(privateKey),
                    Map.of("type", "authenticated", "expires_at", expiresAt.getEpochSecond(), "resource_type", "image"));
        } catch (Exception e) {
            throw new StorageException("Could not make a link to " + privateKey, e);
        }
    }

    private static Map<?, ?> errorIn(Map<?, ?> result) {
        return result != null && result.get("error") instanceof Map<?, ?> error ? error : null;
    }

    private static String baseName(String key) {
        return key.substring(0, key.lastIndexOf('.'));
    }

    private static String extension(String key) {
        return key.substring(key.lastIndexOf('.') + 1);
    }
}
