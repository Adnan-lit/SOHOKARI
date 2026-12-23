package com.adnan.sohokari_backend.storage;

import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Clock;

/**
 * Keeps files on this computer, for local development and CI. Public files go to uploads/,
 * which WebConfig serves at /uploads/**.
 */
public class LocalFileStorage implements FileStorage {

    private final Path publicFolder;
    private final String signingSecret;
    private final Clock clock;

    public LocalFileStorage(Path root, String signingSecret, Clock clock) {
        this.publicFolder = root.resolve("uploads");
        this.signingSecret = signingSecret;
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
}
