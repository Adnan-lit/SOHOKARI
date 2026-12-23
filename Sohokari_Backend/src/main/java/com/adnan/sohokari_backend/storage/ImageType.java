package com.adnan.sohokari_backend.storage;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;

/** The images the app accepts, recognised by their first bytes rather than by their names. */
public enum ImageType {
    JPEG("jpg", "image/jpeg"),
    PNG("png", "image/png"),
    WEBP("webp", "image/webp");

    private static final byte[] JPEG_START = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG_START = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
    private static final byte[] RIFF = "RIFF".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] WEBP_MARK = "WEBP".getBytes(StandardCharsets.US_ASCII);

    private final String extension;
    private final String mediaType;

    ImageType(String extension, String mediaType) {
        this.extension = extension;
        this.mediaType = mediaType;
    }

    public String extension() {
        return extension;
    }

    public String mediaType() {
        return mediaType;
    }

    public static Optional<ImageType> detect(byte[] bytes) {
        if (startsWith(bytes, 0, JPEG_START)) return Optional.of(JPEG);
        if (startsWith(bytes, 0, PNG_START)) return Optional.of(PNG);
        // WebP is a RIFF file: "RIFF", the file size in 4 bytes, then "WEBP"
        if (startsWith(bytes, 0, RIFF) && startsWith(bytes, 8, WEBP_MARK)) return Optional.of(WEBP);
        return Optional.empty();
    }

    /** The type of a stored file, from the extension of its key ({@code <uuid>.<ext>}). */
    public static Optional<ImageType> ofKey(String key) {
        if (key == null) return Optional.empty();
        String extension = key.substring(key.lastIndexOf('.') + 1);
        return Arrays.stream(values()).filter(type -> type.extension.equals(extension)).findFirst();
    }

    private static boolean startsWith(byte[] bytes, int offset, byte[] prefix) {
        return bytes.length >= offset + prefix.length
                && Arrays.equals(bytes, offset, offset + prefix.length, prefix, 0, prefix.length);
    }
}
