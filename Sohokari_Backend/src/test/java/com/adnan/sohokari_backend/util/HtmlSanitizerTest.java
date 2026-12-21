package com.adnan.sohokari_backend.util;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

class HtmlSanitizerTest {

    @Test
    void stripsTagsAndTrims() {
        assertThat(HtmlSanitizer.sanitize("  <b class=\"x\">Karim</b> Uddin<> ")).isEqualTo("Karim Uddin");
    }

    @Test
    void keepsABracketThatNeverCloses() {
        assertThat(HtmlSanitizer.sanitize("a > b < c")).isEqualTo("a > b < c");
    }

    @Test
    void removingATagNeverLeavesANewOne() {
        assertThat(HtmlSanitizer.sanitize("<<b>script>alert(1)<</b>/script>")).doesNotContain("<");
    }

    @Test
    void nullStaysNull() {
        assertThat(HtmlSanitizer.sanitize(null)).isNull();
    }

    /** Anyone can sign up, so one long name must not be able to hold up the server. */
    @Test
    void aNameFullOfOpenBracketsIsHandledQuickly() {
        String hostile = "<".repeat(100_000);

        String result = assertTimeoutPreemptively(Duration.ofSeconds(2), () -> HtmlSanitizer.sanitize(hostile));

        assertThat(result).isEqualTo(hostile);
    }
}
