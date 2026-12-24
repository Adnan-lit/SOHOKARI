package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.dto.response.ApiResponse;
import com.adnan.sohokari_backend.dto.response.EarningsResponse;
import com.adnan.sohokari_backend.service.EarningsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

@RestController
@RequestMapping("/api/v1/providers")
@RequiredArgsConstructor
public class EarningsController {

    private final EarningsService earningsService;

    @GetMapping("/me/earnings")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<EarningsResponse>> getEarnings(Principal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Earnings summary", earningsService.summarize(principal.getName())));
    }
}
