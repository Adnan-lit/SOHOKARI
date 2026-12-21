package com.adnan.sohokari_backend.util;

/**
 * Simple HTML/XSS sanitizer that strips HTML tags from user input.
 */
public final class HtmlSanitizer {

    private HtmlSanitizer() {}

    /**
     * Strip all HTML tags from the input string.
     * Returns null if input is null.
     */
    public static String sanitize(String input) {
        if (input == null) return null;

        // One pass, not replaceAll("<[^>]*>"): for every "<" that never closes, the regex
        // rescans the rest of the text, so a long run of them takes seconds.
        StringBuilder text = new StringBuilder(input.length());
        int from = 0;
        int open;
        while ((open = input.indexOf('<', from)) >= 0) {
            int close = input.indexOf('>', open);
            if (close < 0) break;
            text.append(input, from, open);
            from = close + 1;
        }
        return text.append(input, from, input.length()).toString().trim();
    }
}
