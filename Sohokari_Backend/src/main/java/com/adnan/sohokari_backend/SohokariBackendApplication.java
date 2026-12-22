package com.adnan.sohokari_backend;

import com.adnan.sohokari_backend.config.LocalEnvFile;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.io.IOException;
import java.nio.file.Path;

@SpringBootApplication
@EnableAsync
@EnableScheduling
public class SohokariBackendApplication {

    public static void main(String[] args) throws IOException {
        SpringApplication app = new SpringApplication(SohokariBackendApplication.class);
        // Local settings; real environment variables win over them.
        app.setDefaultProperties(LocalEnvFile.read(Path.of(".env")));
        app.run(args);
    }

}
