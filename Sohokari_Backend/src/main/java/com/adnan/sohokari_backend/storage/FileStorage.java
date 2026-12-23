package com.adnan.sohokari_backend.storage;

/** Where uploaded files are kept: Cloudinary in production, this computer's disk otherwise. */
public interface FileStorage {

    /** Saves a checked file where anyone can open it, and returns its link. */
    String savePublic(byte[] bytes, String key);
}
