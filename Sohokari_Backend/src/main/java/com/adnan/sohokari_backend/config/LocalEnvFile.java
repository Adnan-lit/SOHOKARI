package com.adnan.sohokari_backend.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Reads the .env file that local runs (./mvnw spring-boot:run) take their settings from.
 * Each value is used exactly as written, the way Docker Compose and Render pass it.
 * Lines that dotenv tools read differently (quotes, "export", a comment after the value)
 * are refused rather than guessed at.
 */
public final class LocalEnvFile {

    private static final Pattern COMMENT_AFTER_VALUE = Pattern.compile("\\s#");

    private LocalEnvFile() {
    }

    /** The settings in {@code file}, or none if there is no such file. */
    public static Map<String, Object> read(Path file) throws IOException {
        if (!Files.isRegularFile(file)) {
            return Map.of();
        }
        return parse(file.toAbsolutePath().toString(), Files.readAllLines(file, StandardCharsets.UTF_8));
    }

    static Map<String, Object> parse(String name, List<String> lines) {
        Map<String, Object> settings = new LinkedHashMap<>();
        List<String> problems = new ArrayList<>();
        for (int number = 1; number <= lines.size(); number++) {
            String line = lines.get(number - 1).strip();
            if (line.isEmpty() || line.startsWith("#")) {
                continue;
            }
            String problem = problem(line);
            if (problem != null) {
                problems.add("  line " + number + ": " + problem);
                continue;
            }
            int equals = line.indexOf('=');
            settings.put(line.substring(0, equals).strip(), line.substring(equals + 1).strip());
        }
        if (!problems.isEmpty()) {
            throw new IllegalStateException("Can't use " + name
                    + ". Write one KEY=value per line, with the value bare:\n" + String.join("\n", problems));
        }
        return settings;
    }

    private static String problem(String line) {
        if (line.startsWith("export ")) {
            return "remove \"export\"";
        }
        int equals = line.indexOf('=');
        if (equals <= 0) {
            return "expected KEY=value";
        }
        String value = line.substring(equals + 1).strip();
        if (value.startsWith("\"") || value.startsWith("'")) {
            return "remove the quotes around the value";
        }
        if (COMMENT_AFTER_VALUE.matcher(value).find()) {
            return "put the comment on a line of its own";
        }
        return null;
    }
}
