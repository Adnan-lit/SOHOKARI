package com.adnan.sohokari_backend.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalEnvFileTest {

    @Test
    void usesEachValueAsWritten() {
        Map<String, Object> settings = LocalEnvFile.parse(".env", List.of(
                "# a comment",
                "",
                "MONGODB_URI=mongodb://127.0.0.1:27017/sohokari?retryWrites=true&w=majority",
                "ADMIN_BOOTSTRAP_PASSWORD=গোপন\\পাস#১২৩",
                "FIREBASE_CREDENTIALS_JSON={\"private_key\":\"-----BEGIN KEY-----\\nAB\\n-----END KEY-----\\n\"}",
                "  OPENROUTER_API_KEY =  sk-or-v1-abc  \r",
                "JWT_SECRET="));

        assertThat(settings).containsExactlyInAnyOrderEntriesOf(Map.of(
                "MONGODB_URI", "mongodb://127.0.0.1:27017/sohokari?retryWrites=true&w=majority",
                "ADMIN_BOOTSTRAP_PASSWORD", "গোপন\\পাস#১২৩",
                "FIREBASE_CREDENTIALS_JSON", "{\"private_key\":\"-----BEGIN KEY-----\\nAB\\n-----END KEY-----\\n\"}",
                "OPENROUTER_API_KEY", "sk-or-v1-abc",
                "JWT_SECRET", ""));
    }

    @Test
    void refusesLinesThatDotenvToolsReadDifferently() {
        assertThatThrownBy(() -> LocalEnvFile.parse("/app/.env", List.of(
                "export JWT_SECRET=abc",
                "MONGODB_URI=\"mongodb://127.0.0.1/sohokari\"",
                "OPENROUTER_API_KEY='sk-or-v1-abc'",
                "APP_FIREBASE_ENABLED=false # no key yet",
                "# fine",
                "JWT_SECRET")))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageStartingWith("Can't use /app/.env.")
                .hasMessageContaining("line 1: remove \"export\"")
                .hasMessageContaining("line 2: remove the quotes around the value")
                .hasMessageContaining("line 3: remove the quotes around the value")
                .hasMessageContaining("line 4: put the comment on a line of its own")
                .hasMessageContaining("line 6: expected KEY=value")
                .hasMessageNotContaining("line 5");
    }

    @Test
    void readsTheFileAsUtf8(@TempDir Path dir) throws IOException {
        Path file = dir.resolve(".env");
        Files.writeString(file, "ADMIN_BOOTSTRAP_PASSWORD=সহকারী১২৩\n", StandardCharsets.UTF_8);

        assertThat(LocalEnvFile.read(file)).containsExactlyEntriesOf(Map.of("ADMIN_BOOTSTRAP_PASSWORD", "সহকারী১২৩"));
    }

    @Test
    void noFileMeansNoSettings(@TempDir Path dir) throws IOException {
        assertThat(LocalEnvFile.read(dir.resolve(".env"))).isEmpty();
    }
}
