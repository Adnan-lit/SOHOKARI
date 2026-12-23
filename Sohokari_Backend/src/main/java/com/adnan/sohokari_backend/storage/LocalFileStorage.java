package com.adnan.sohokari_backend.storage;

import com.adnan.sohokari_backend.exception.ResourceNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Keeps files on this computer, for local development and CI. Public files go to uploads/,
 * which WebConfig serves at /uploads/**. Private files go to uploads-private/, which nothing
 * serves directly: PrivateFileController hands them out against a signed link that expires.
 */
public class LocalFileStorage implements FileStorage {

    public static final String PRIVATE_PATH = "/api/v1/files/private/";

    private static final Pattern KEY =
            Pattern.compile("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)");

    private final Path publicFolder;
    private final Path privateFolder;
    private final byte[] signingKey;
    private final Clock clock;

    public LocalFileStorage(Path root, String signingSecret, Clock clock) {
        this.publicFolder = root.resolve("uploads");
        this.privateFolder = root.resolve("uploads-private");
        this.signingKey = signingSecret.getBytes(StandardCharsets.UTF_8);
        this.clock = clock;
    }

    @Override
    public String savePublic(byte[] bytes, String key) {
        try {
            Files.createDirectories(publicFolder);
            Files.write(publicFolder.resolve(key), bytes, StandardOpenOption.CREATE_NEW);
        } catch (IOException e) {
            throw new StorageException("Could not save " + key + " in " + publicFolder.toAbsolutePath(), e);
        }
        return ServletUriComponentsBuilder.fromCurrentContextPath().path("/uploads/").path(key).toUriString();
    }

    @Override
    public String makePrivate(String key) {
        String privateKey = UUID.randomUUID() + key.substring(key.lastIndexOf('.'));
        try {
            Files.createDirectories(privateFolder);
            Files.move(publicFolder.resolve(key), privateFolder.resolve(privateKey));
        } catch (IOException e) {
            throw new StorageException("Could not move " + key + " to " + privateFolder.toAbsolutePath(), e);
        }
        return privateKey;
    }

    @Override
    public String temporaryLink(String privateKey, Instant expiresAt) {
        long expires = expiresAt.getEpochSecond();
        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path(PRIVATE_PATH).path(privateKey)
                .queryParam("expires", expires)
                .queryParam("signature", signature(privateKey, expires))
                .toUriString();
    }

    /** The file a link from {@link #temporaryLink} points at. Malformed, changed or expired links are refused. */
    public Path privateFile(String key, long expires, String signature) {
        boolean signedByUs = MessageDigest.isEqual(
                signature(key, expires).getBytes(StandardCharsets.US_ASCII),
                String.valueOf(signature).getBytes(StandardCharsets.US_ASCII));
        if (!KEY.matcher(key).matches() || clock.instant().getEpochSecond() > expires || !signedByUs) {
            throw new AccessDeniedException("This link is invalid or has expired");
        }
        Path file = privateFolder.resolve(key);
        if (!Files.isRegularFile(file)) {
            throw new ResourceNotFoundException("File not found");
        }
        return file;
    }

    private String signature(String key, long expires) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            byte[] digest = mac.doFinal(("private-file:" + key + ":" + expires).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA256 is not available", e);
        }
    }
}
