package com.adnan.sohokari_backend.dto.request;

import lombok.Data;

/** Optional body of an admin's reject: the reason the provider is shown. */
@Data
public class VerificationDecisionRequest {
    private String reason;
}
