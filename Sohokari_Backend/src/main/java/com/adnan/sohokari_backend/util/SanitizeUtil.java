package com.adnan.sohokari_backend.util;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Utility class for sanitizing user inputs.
 * Strips HTML tags, normalizes whitespace, and limits length.
 */
public final class SanitizeUtil {

    private SanitizeUtil() {}

    private static final Pattern SCRIPT_START = Pattern.compile("<script", Pattern.CASE_INSENSITIVE);
    private static final Pattern SCRIPT_END = Pattern.compile("</script>", Pattern.CASE_INSENSITIVE);
    private static final Pattern MULTI_SPACE = Pattern.compile("\\s{2,}");

    /**
     * Strips HTML/script tags and normalizes whitespace.
     */
    public static String sanitize(String input) {
        if (input == null) return null;
        String cleaned = HtmlSanitizer.sanitize(withoutScripts(input));
        cleaned = MULTI_SPACE.matcher(cleaned).replaceAll(" ");
        return cleaned.trim();
    }

    /** Drops each script together with its content, in one pass for the reason given in HtmlSanitizer. */
    private static String withoutScripts(String input) {
        Matcher start = SCRIPT_START.matcher(input);
        Matcher end = SCRIPT_END.matcher(input);
        StringBuilder text = new StringBuilder(input.length());
        int from = 0;
        while (start.find(from)) {
            int tagClose = input.indexOf('>', start.end());
            if (tagClose < 0 || !end.find(tagClose + 1)) break;
            text.append(input, from, start.start());
            from = end.end();
        }
        return text.append(input, from, input.length()).toString();
    }

    /**
     * Sanitize and limit to maxLength characters.
     */
    public static String sanitize(String input, int maxLength) {
        String cleaned = sanitize(input);
        if (cleaned != null && cleaned.length() > maxLength) {
            return cleaned.substring(0, maxLength);
        }
        return cleaned;
    }
}
