package com.adnan.sohokari_backend.storage;

import org.junit.jupiter.api.Test;

import java.util.HexFormat;

import static java.nio.charset.StandardCharsets.ISO_8859_1;
import static org.assertj.core.api.Assertions.assertThat;

class ImageTypeTest {

    @Test
    void detectsJpegPngAndWebpByTheirFirstBytes() {
        assertThat(ImageType.detect(hex("ffd8ffe000"))).contains(ImageType.JPEG);
        assertThat(ImageType.detect(hex("89504e470d0a1a0a00"))).contains(ImageType.PNG);
        assertThat(ImageType.detect("RIFF\0\0\0\0WEBPVP8 ".getBytes(ISO_8859_1))).contains(ImageType.WEBP);
    }

    @Test
    void refusesEverythingElse() {
        assertThat(ImageType.detect(new byte[0])).isEmpty();
        for (String start : new String[] {"GIF89a", "%PDF-1.7", "<html>", "RIFF\0\0\0\0WAVE"}) {
            assertThat(ImageType.detect(start.getBytes(ISO_8859_1))).as(start).isEmpty();
        }
    }

    @Test
    void findsTheTypeOfAKey() {
        assertThat(ImageType.ofKey("a.png")).contains(ImageType.PNG);
        assertThat(ImageType.ofKey("a.exe")).isEmpty();
    }

    private static byte[] hex(String digits) {
        return HexFormat.of().parseHex(digits);
    }
}
