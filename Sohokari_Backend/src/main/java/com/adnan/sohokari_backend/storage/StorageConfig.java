package com.adnan.sohokari_backend.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.Clock;

@Configuration
public class StorageConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }

    @Bean
    public FileStorage fileStorage(@Value("${app.cloudinary.url:}") String cloudinaryUrl,
                                   @Value("${app.jwt.secret}") String jwtSecret,
                                   Clock clock) {
        return new LocalFileStorage(Path.of(""), jwtSecret, clock);
    }
}
