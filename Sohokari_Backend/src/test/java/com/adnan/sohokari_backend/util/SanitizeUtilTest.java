package com.adnan.sohokari_backend.util;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

class SanitizeUtilTest {

    @Test
    void removesScriptsWithTheirContent() {
        assertThat(SanitizeUtil.sanitize("hi <SCRIPT src=x>alert(1)</script> there <script>b()</SCRIPT>"))
                .isEqualTo("hi there");
    }

    @Test
    void stripsOtherTagsAndCollapsesSpaces() {
        assertThat(SanitizeUtil.sanitize("  see <b>you</b> \n\n at 5 ")).isEqualTo("see you at 5");
    }

    @Test
    void keepsTextAfterAScriptThatNeverCloses() {
        assertThat(SanitizeUtil.sanitize("<script>come at 5")).isEqualTo("come at 5");
    }

    /** Chat messages have no length limit, so one long message must not be able to hold up the server. */
    @ParameterizedTest
    @ValueSource(strings = {"<", "<script", "<script>"})
    void aHostileMessageIsHandledQuickly(String piece) {
        String hostile = piece.repeat(200_000 / piece.length());

        String result = assertTimeoutPreemptively(Duration.ofSeconds(2), () -> SanitizeUtil.sanitize(hostile, 500));

        assertThat(result).hasSizeLessThanOrEqualTo(500);
    }
}
