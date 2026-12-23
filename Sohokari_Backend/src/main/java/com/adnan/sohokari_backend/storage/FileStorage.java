package com.adnan.sohokari_backend.storage;

import java.time.Instant;

/** Where uploaded files are kept: Cloudinary in production, this computer's disk otherwise. */
public interface FileStorage {

    /** Saves a checked file where anyone can open it, and returns its link. */
    String savePublic(byte[] bytes, String key);

    /**
     * Moves a file saved by {@link #savePublic} out of public reach, under a new key with the same
     * extension, so its old link stops working. Returns the new key.
     */
    String makePrivate(String key);

    /** A link to a private file that stops working at {@code expiresAt}. */
    String temporaryLink(String privateKey, Instant expiresAt);
}
