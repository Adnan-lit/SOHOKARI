package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.config.SecurityConfig;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.security.JwtUtil;
import com.adnan.sohokari_backend.service.FileService;
import com.adnan.sohokari_backend.storage.StorageException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(FileController.class)
@Import({SecurityConfig.class, JwtUtil.class})
class FileControllerTest {

    @Autowired MockMvc mvc;
    @Autowired JwtUtil jwt;
    @MockitoBean FileService fileService;

    @Test
    void uploadReturnsTheLink() throws Exception {
        when(fileService.upload(any(), eq("c@example.com"))).thenReturn("https://files/x.jpg");

        mvc.perform(upload())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("File uploaded successfully"))
                .andExpect(jsonPath("$.data.url").value("https://files/x.jpg"));
        verify(fileService).upload(any(), eq("c@example.com"));
    }

    @Test
    void refusedFileIs400WithTheRules() throws Exception {
        when(fileService.upload(any(), any())).thenThrow(new BadRequestException(FileService.UPLOAD_RULES));

        mvc.perform(upload())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(FileService.UPLOAD_RULES));
    }

    @Test
    void tooLargeIs400WithTheRules() throws Exception {
        when(fileService.upload(any(), any())).thenThrow(new MaxUploadSizeExceededException(4 * 1024 * 1024));

        mvc.perform(upload())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(FileService.UPLOAD_RULES));
    }

    @Test
    void storageFailureIs503() throws Exception {
        when(fileService.upload(any(), any())).thenThrow(new StorageException("disk full", null));

        mvc.perform(upload())
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value(FileService.STORAGE_DOWN));
    }

    private RequestBuilder upload() {
        byte[] jpeg = {(byte) 0xff, (byte) 0xd8, (byte) 0xff};
        return multipart("/api/v1/files/upload")
                .file(new MockMultipartFile("file", "photo.jpg", "image/jpeg", jpeg))
                .header("Authorization", "Bearer " + jwt.generateToken("c@example.com", "CUSTOMER"));
    }
}
