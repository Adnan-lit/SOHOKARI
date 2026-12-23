package com.adnan.sohokari_backend.storage;

/** The file store failed. The user is asked to try again later; the cause goes to the log. */
public class StorageException extends RuntimeException {

    public StorageException(String message, Throwable cause) {
        super(message, cause);
    }
}
