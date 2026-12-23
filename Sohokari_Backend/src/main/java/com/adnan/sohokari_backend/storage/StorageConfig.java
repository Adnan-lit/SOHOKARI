package com.adnan.sohokari_backend.storage;

import com.cloudinary.Cloudinary;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.Clock;

@Slf4j
@Configuration
public class StorageConfig {

    public static final String CLOUDINARY_URL_FORMAT = "CLOUDINARY_URL must look like "
            + "cloudinary://<api_key>:<api_secret>@<cloud_name>, with the real API secret. "
            + "Paste only the part from cloudinary:// on.";

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }

    /** Cloudinary when CLOUDINARY_URL is set, this computer's disk otherwise. A value that can't work stops startup. */
    @Bean
    public FileStorage fileStorage(@Value("${app.cloudinary.url:}") String cloudinaryUrl,
                                   @Value("${app.jwt.secret}") String jwtSecret,
                                   Clock clock) {
        String address = cloudinaryUrl == null ? "" : cloudinaryUrl.trim();
        if (address.isEmpty()) {
            log.info("Uploads are saved on this computer, in uploads/ (CLOUDINARY_URL is not set)");
            return new LocalFileStorage(Path.of(""), jwtSecret, clock);
        }
        CloudinaryFileStorage storage = new CloudinaryFileStorage(cloudinary(address));
        log.info("Uploads go to Cloudinary, cloud {}, folder sohokari", storage.cloudName());
        return storage;
    }

    // The refusal never carries the SDK's own error: its message can quote the whole address, secret included
    private static Cloudinary cloudinary(String address) {
        if (!address.startsWith("cloudinary://") || address.contains("<") || address.contains(">")) {
            throw new IllegalStateException(CLOUDINARY_URL_FORMAT);
        }
        Cloudinary cloudinary;
        try {
            cloudinary = new Cloudinary(address);
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException(CLOUDINARY_URL_FORMAT);
        }
        // A real secret never has a "*": those come from copying it off the console while it was masked
        if (isBlank(cloudinary.config.cloudName) || isBlank(cloudinary.config.apiKey)
                || isBlank(cloudinary.config.apiSecret) || cloudinary.config.apiSecret.contains("*")) {
            throw new IllegalStateException(CLOUDINARY_URL_FORMAT);
        }
        return cloudinary;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
