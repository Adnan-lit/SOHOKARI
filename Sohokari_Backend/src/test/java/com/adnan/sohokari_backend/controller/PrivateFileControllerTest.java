package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.config.SecurityConfig;
import com.adnan.sohokari_backend.exception.ResourceNotFoundException;
import com.adnan.sohokari_backend.security.JwtUtil;
import com.adnan.sohokari_backend.storage.LocalFileStorage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HexFormat;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PrivateFileController.class)
@Import({SecurityConfig.class, JwtUtil.class})
class PrivateFileControllerTest {

    static final byte[] PNG = HexFormat.of().parseHex("89504e470d0a1a0a00000000");

    @Autowired MockMvc mvc;
    @MockitoBean LocalFileStorage storage;
    @TempDir Path folder;

    @Test
    void anyoneWithAValidLinkGetsTheFile() throws Exception {
        Path file = Files.write(folder.resolve("k.png"), PNG);
        when(storage.privateFile("k.png", 99, "sig")).thenReturn(file);

        mvc.perform(link())
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/png"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(content().bytes(PNG));
    }

    @Test
    void badLinkIs403() throws Exception {
        when(storage.privateFile("k.png", 99, "sig")).thenThrow(new AccessDeniedException("bad link"));

        mvc.perform(link()).andExpect(status().isForbidden());
    }

    @Test
    void missingFileIs404() throws Exception {
        when(storage.privateFile("k.png", 99, "sig")).thenThrow(new ResourceNotFoundException("File not found"));

        mvc.perform(link()).andExpect(status().isNotFound());
    }

    // No Authorization header: the signature is the permission
    private static RequestBuilder link() {
        return get("/api/v1/files/private/k.png").param("expires", "99").param("signature", "sig");
    }
}
