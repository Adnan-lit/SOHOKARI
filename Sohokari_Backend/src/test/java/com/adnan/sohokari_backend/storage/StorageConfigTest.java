package com.adnan.sohokari_backend.storage;

import org.junit.jupiter.api.Test;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.time.Clock;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;

class StorageConfigTest {

    static final String SECRET = "test-secret-test-secret-test-secret-0123";

    final StorageConfig config = new StorageConfig();
    final Clock clock = Clock.systemUTC();

    @Test
    void blankAddressKeepsFilesOnThisComputer() {
        assertThat(config.fileStorage("", SECRET, clock)).isInstanceOf(LocalFileStorage.class);
        assertThat(config.fileStorage("  ", SECRET, clock)).isInstanceOf(LocalFileStorage.class);
    }

    @Test
    void cloudinaryAddressUsesCloudinary() {
        FileStorage storage = config.fileStorage("cloudinary://123:abc@demo", SECRET, clock);

        assertThat(storage).isInstanceOf(CloudinaryFileStorage.class);
        assertThat(((CloudinaryFileStorage) storage).cloudName()).isEqualTo("demo");
    }

    @Test
    void refusesAddressesThatCantWork() {
        // The last one is a secret copied from the console while it was masked
        for (String address : List.of("CLOUDINARY_URL=cloudinary://123:abc@demo", "cloudinary://123:<your_api_secret>@demo",
                "cloudinary://123@demo", "https://api.cloudinary.com", "cloudinary://123:**********@demo")) {
            assertThatThrownBy(() -> config.fileStorage(address, SECRET, clock))
                    .as(address)
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage(StorageConfig.CLOUDINARY_URL_FORMAT);
        }
    }

    @Test
    void refusalNeverQuotesTheSecret() {
        // A space can't be in an address, and the library's own error for it quotes the whole address
        Throwable refusal = catchThrowable(() -> config.fileStorage("cloudinary://123:s3cr3t value@demo", SECRET, clock));

        assertThat(refusal).isInstanceOf(IllegalStateException.class).hasMessage(StorageConfig.CLOUDINARY_URL_FORMAT);
        StringWriter trace = new StringWriter();
        refusal.printStackTrace(new PrintWriter(trace));
        assertThat(trace.toString()).doesNotContain("s3cr3t");
    }
}
