package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.dto.response.ApiResponse;
import com.adnan.sohokari_backend.service.FileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/files")
@RequiredArgsConstructor
public class FileController {

    private final FileService fileService;

    // A missing "file" part counts as an empty file, so it gets the upload rules too
    @PostMapping("/upload")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadFile(
            @RequestParam(value = "file", required = false) MultipartFile file, Principal principal) {
        String url = fileService.upload(file, principal.getName());
        return ResponseEntity.ok(ApiResponse.ok("File uploaded successfully", Map.of("url", url)));
    }
}
